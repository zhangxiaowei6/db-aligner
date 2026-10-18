import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import {
  aggregate,
  assertRequiredResults,
  expectedChecks,
  KnownCheckFailure,
  proofFromZip,
  reusableProof,
  resolveReuse,
  validateIntegration,
  validateProof,
} from './evidence.mjs';

const current = {
  repository: 'owner/repo',
  sha: 'a'.repeat(40),
  runId: '10',
  attempt: '2',
  os: 'Windows',
};
const digest = 'f'.repeat(64);
const versions = { node: 'v24.9.0', npm: '11.6.0', java: '21.0.12.1+1-LTS', maven: '3.9.11' };
function lane(name) {
  return {
    schema: 1,
    ...current,
    fingerprint: digest,
    lane: name,
    checks: expectedChecks[name],
    result: 'success',
    tests: { passed: 30, failed: 0, skipped: name === 'java' ? 4 : 0 },
    tools:
      name === 'frontend'
        ? { node: versions.node, npm: versions.npm }
        : { java: versions.java, maven: versions.maven },
  };
}
function proof() {
  return aggregate(lane('frontend'), lane('java'), current, digest);
}
function run(overrides = {}) {
  return {
    id: 10,
    run_attempt: 2,
    event: 'push',
    head_branch: 'master',
    head_sha: current.sha,
    head_repository: { full_name: current.repository },
    path: '.github/workflows/ci.yml',
    status: 'completed',
    conclusion: 'success',
    ...overrides,
  };
}
function zip(value, filename = 'proof.json') {
  const data = Buffer.from(JSON.stringify(value));
  const compressed = deflateRawSync(data);
  const name = Buffer.from(filename);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + name.length, 12);
  end.writeUInt32LE(30 + name.length + compressed.length, 16);
  return Buffer.concat([local, name, compressed, central, name, end]);
}
function options(overrides = {}) {
  const bytes = zip(proof());
  return {
    current,
    digest,
    versions,
    waitMs: 0,
    api: async (endpoint) =>
      endpoint.endsWith('/artifacts?per_page=100')
        ? {
            artifacts: [
              {
                id: 11,
                name: `ci-proof-${current.sha}-10-2`,
                expired: false,
                workflow_run: { id: 10, head_sha: current.sha },
                digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}`,
              },
            ],
          }
        : endpoint.endsWith('/actions/runs/10')
          ? run()
          : { workflow_runs: [run()] },
    download: async () => bytes,
    ...overrides,
  };
}

test('daily and full aggregation reject every required non-success result', () => {
  for (const full of [false, true]) {
    const required = full ? ['defaults', 'full'] : ['frontend', 'java'];
    const results = Object.fromEntries(required.map((name) => [name, 'success']));
    assert.doesNotThrow(() => assertRequiredResults(full, results));
    for (const name of required)
      for (const state of ['failure', 'cancelled', 'skipped', undefined]) {
        assert.throws(() => assertRequiredResults(full, { ...results, [name]: state }));
      }
  }
});
test('complete same-SHA and same-attempt proof can be reused', async () => {
  const result = await reusableProof(options());
  assert.equal(result.reused, true);
  assert.equal(result.source.attempt, 2);
});
test('incomplete, stale, failed and incompatible evidence cannot pass', () => {
  for (const mutate of [
    (p) => {
      p.sha = 'b'.repeat(40);
    },
    (p) => {
      p.attempt = '1';
    },
    (p) => {
      p.fingerprint = 'old';
    },
    (p) => {
      p.tools.java = 'old';
    },
    (p) => {
      p.lanes.java.tests.passed = 0;
    },
    (p) => {
      p.lanes.java.tests.failed = 1;
    },
    (p) => {
      p.lanes.frontend.checks = ['frontend-test'];
    },
    (p) => {
      delete p.lanes.java;
    },
  ]) {
    const p = proof();
    mutate(p);
    assert.throws(() => validateProof(p, run(), current, digest, versions));
  }
});
test('PR, other branches, repositories and SHAs are not accepted', async () => {
  for (const change of [
    { event: 'pull_request' },
    { head_branch: 'topic' },
    { head_sha: 'b'.repeat(40) },
    { head_repository: { full_name: 'fork/repo' } },
    { path: '.github/workflows/other.yml' },
  ]) {
    assert.equal(
      (await reusableProof(options({ api: async () => ({ workflow_runs: [run(change)] }) })))
        .reused,
      false,
    );
  }
});
test('latest failed master run blocks rather than accepting older success', async () => {
  await assert.rejects(
    reusableProof(
      options({
        api: async () => ({ workflow_runs: [run(), run({ id: 20, conclusion: 'failure' })] }),
      }),
    ),
    KnownCheckFailure,
  );
});
test('latest rerun failure blocks even if an older proof exists', async () => {
  await assert.rejects(
    reusableProof(
      options({
        api: async () => ({ workflow_runs: [run({ run_attempt: 3, conclusion: 'failure' })] }),
      }),
    ),
    KnownCheckFailure,
  );
});
test('cancelled run, missing or expired artifact require fresh checks', async () => {
  assert.equal(
    (
      await reusableProof(
        options({ api: async () => ({ workflow_runs: [run({ conclusion: 'cancelled' })] }) }),
      )
    ).reused,
    false,
  );
  for (const artifacts of [
    [],
    [{ name: `ci-proof-${current.sha}-10-1`, expired: false }],
    [{ name: `ci-proof-${current.sha}-10-2`, expired: true }],
  ]) {
    const original = options();
    const result = await reusableProof(
      options({
        api: async (endpoint) =>
          endpoint.includes('/artifacts?') ? { artifacts } : original.api(endpoint),
      }),
    );
    assert.equal(result.reused, false);
  }
});
test('in-progress checks wait in 30-second increments and then fall back', async () => {
  let time = 0;
  const waits = [];
  const result = await reusableProof(
    options({
      waitMs: 300000,
      now: () => time,
      sleep: async (ms) => {
        waits.push(ms);
        time += ms;
      },
      api: async () => ({ workflow_runs: [run({ status: 'in_progress', conclusion: null })] }),
    }),
  );
  assert.equal(result.reused, false);
  assert.equal(waits.length, 10);
  assert(waits.every((ms) => ms === 30000));
});
test('API failure cannot manufacture successful evidence', async () => {
  const result = await resolveReuse(
    options({
      api: async () => {
        throw new Error('503');
      },
    }),
  );
  assert.equal(result.reused, false);
  assert.match(result.reason, /503/);
});
test('fallback policy never bypasses a known master failure', async () => {
  await assert.rejects(
    resolveReuse(
      options({ api: async () => ({ workflow_runs: [run({ conclusion: 'failure' })] }) }),
    ),
    KnownCheckFailure,
  );
});
test('malformed or version-incompatible evidence triggers real checks', async () => {
  for (const mutated of [
    { ...proof(), tools: { ...versions, node: 'v24.1.0' } },
    { ...proof(), lanes: {} },
  ]) {
    const original = options();
    const result = await resolveReuse(
      options({
        api: async (endpoint) => {
          const response = await original.api(endpoint);
          if (response.artifacts) delete response.artifacts[0].digest;
          return response;
        },
        download: async () => zip(mutated),
      }),
    );
    assert.equal(result.reused, false);
  }
});
test('an attempt started during download invalidates prior success', async () => {
  const original = options();
  const result = await reusableProof(
    options({
      api: async (endpoint) =>
        endpoint.endsWith('/actions/runs/10')
          ? run({ run_attempt: 3, status: 'in_progress', conclusion: null })
          : original.api(endpoint),
    }),
  );
  assert.equal(result.reused, false);
});
test('artifact corruption and unexpected ZIP members are rejected without extraction', async () => {
  assert.throws(() => proofFromZip(zip(proof(), '../proof.json')));
  assert.throws(() => proofFromZip(Buffer.from('invalid')));
  assert.throws(() => proofFromZip(Buffer.alloc(2 * 1024 * 1024 + 1)));
  await assert.rejects(
    reusableProof(options({ download: async () => zip({ invalid: true }) })),
    /digest/,
  );
});
test('all four integration classes and all database versions must execute', () => {
  const suites = [
    'MySqlIntegrationTest',
    'ComparisonIntegrationTest',
    'UpdateIntegrationTest',
    'PostgresIntegrationTest',
  ].map((name) => ({
    name: `io.dbaligner.${name}`,
    tests: name.startsWith('Postgres') ? 1 : 3,
    failures: 0,
    errors: 0,
    skipped: 0,
  }));
  assert.doesNotThrow(() => validateIntegration(suites));
  assert.throws(() => validateIntegration(suites.slice(1)));
  assert.throws(() => validateIntegration([...suites, suites[0]]));
  for (const change of [{ tests: 0 }, { tests: 2 }, { failures: 1 }, { skipped: 1 }]) {
    assert.throws(() => validateIntegration([{ ...suites[0], ...change }, ...suites.slice(1)]));
  }
});
