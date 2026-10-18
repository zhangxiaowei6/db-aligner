import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

export const root = path.resolve(import.meta.dirname, '../..');
const directory = path.join(root, '.tools/ci');
export const expectedChecks = {
  frontend: ['ci-tests', 'typecheck', 'frontend-test', 'frontend-build', 'release-check'],
  java: ['java-default-test'],
};

export function fingerprint(base = root) {
  const files = ['package.json', 'package-lock.json', 'desktop/package.json', 'engine/pom.xml'];
  function visit(folder) {
    for (const item of readdirSync(path.join(base, folder), { withFileTypes: true })) {
      const relative = `${folder}/${item.name}`;
      if (item.isDirectory()) visit(relative);
      else if (item.isFile()) files.push(relative);
    }
  }
  visit('.github');
  visit('scripts');
  const hash = createHash('sha256');
  for (const file of files.sort())
    hash
      .update(file)
      .update('\0')
      .update(readFileSync(path.join(base, file)))
      .update('\0');
  return hash.digest('hex');
}

export function identity(env = process.env) {
  return {
    repository: env.GITHUB_REPOSITORY,
    sha: env.GITHUB_SHA,
    runId: String(env.GITHUB_RUN_ID),
    attempt: String(env.GITHUB_RUN_ATTEMPT),
    os: env.RUNNER_OS,
  };
}

export function tools(lane) {
  const versions = {};
  if (lane !== 'java') {
    versions.node = process.version;
    versions.npm = execFileSync(
      process.platform === 'win32' ? 'cmd.exe' : 'npm',
      process.platform === 'win32' ? ['/d', '/s', '/c', 'npm.cmd --version'] : ['--version'],
      { encoding: 'utf8' },
    ).trim();
  }
  if (lane !== 'frontend') {
    versions.java = readFileSync(path.join(root, '.tools/jdk/release'), 'utf8').match(
      /^JAVA_RUNTIME_VERSION="([^"]+)"/m,
    )?.[1];
    versions.maven = readdirSync(path.join(root, '.tools/maven/lib'))
      .find((name) => /^maven-core-.+\.jar$/.test(name))
      ?.slice(11, -4);
    assert(versions.java && versions.maven, 'Missing project Java/Maven version');
  }
  return versions;
}

export function javaReports(folder) {
  const suites = [];
  for (const file of readdirSync(folder).filter((name) => /^TEST-.+\.xml$/.test(name))) {
    const xml = readFileSync(path.join(folder, file), 'utf8');
    const tag = xml.match(/<testsuite\s[^>]*>/)?.[0];
    assert(tag, `Missing Surefire suite: ${file}`);
    const attributes = Object.fromEntries(
      [...tag.matchAll(/([\w.-]+)="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
    const suite = { name: attributes.name };
    for (const key of ['tests', 'failures', 'errors', 'skipped']) {
      suite[key] = Number(attributes[key] ?? 0);
      assert(Number.isInteger(suite[key]) && suite[key] >= 0, 'Invalid Surefire counters');
    }
    suites.push(suite);
  }
  assert(suites.length, 'No Surefire reports');
  return suites;
}

export function validateIntegration(suites) {
  const names = [
    'MySqlIntegrationTest',
    'ComparisonIntegrationTest',
    'UpdateIntegrationTest',
    'PostgresIntegrationTest',
  ];
  assert.equal(suites.length, names.length, 'Unexpected integration test selection');
  for (const name of names) {
    const suite = suites.find((item) => item.name === `io.dbaligner.${name}`);
    assert(suite, `Missing ${name}`);
    assert.equal(
      suite.failures + suite.errors + suite.skipped,
      0,
      `${name}: failures or skipped scenarios`,
    );
    assert.equal(
      suite.tests,
      name === 'PostgresIntegrationTest' ? 1 : 3,
      `${name}: all required database versions must execute`,
    );
  }
}

export function validateLane(proof, lane, current, digest) {
  assert.equal(proof.schema, 1);
  for (const key of ['repository', 'sha', 'runId', 'attempt', 'os'])
    assert.equal(proof[key], current[key], `Proof ${key} mismatch`);
  assert.equal(proof.fingerprint, digest, 'Check implementation changed');
  assert.equal(proof.lane, lane);
  assert.deepEqual(proof.checks, expectedChecks[lane]);
  assert.equal(proof.result, 'success');
  assert(
    Number.isInteger(proof.tests.passed) && proof.tests.passed > 0 && proof.tests.failed === 0,
    'No successful tests',
  );
  assert(Number.isInteger(proof.tests.skipped) && proof.tests.skipped >= 0);
  const keys = lane === 'frontend' ? ['node', 'npm'] : ['java', 'maven'];
  assert.deepEqual(Object.keys(proof.tools).sort(), keys.sort(), 'Missing tool versions');
  for (const value of Object.values(proof.tools)) assert.equal(typeof value, 'string');
}

export function aggregate(frontend, java, current, digest) {
  validateLane(frontend, 'frontend', current, digest);
  validateLane(java, 'java', current, digest);
  return {
    schema: 1,
    ...current,
    fingerprint: digest,
    tools: { ...frontend.tools, ...java.tools },
    lanes: { frontend, java },
  };
}

export function validateProof(proof, run, current, digest, versions) {
  const source = { ...current, runId: String(run.id), attempt: String(run.run_attempt) };
  for (const key of ['repository', 'sha', 'runId', 'attempt', 'os'])
    assert.equal(proof[key], source[key]);
  assert.equal(proof.fingerprint, digest);
  validateLane(proof.lanes.frontend, 'frontend', source, digest);
  validateLane(proof.lanes.java, 'java', source, digest);
  assert.deepEqual(proof.tools, { ...proof.lanes.frontend.tools, ...proof.lanes.java.tools });
  assert.deepEqual(proof.tools, versions, 'Actual tool versions changed');
}

// Read exactly one small JSON member in memory; never extract an artifact to the checkout.
export function proofFromZip(zip) {
  assert(zip.length <= 2 * 1024 * 1024, 'Proof artifact is too large');
  let end = zip.length - 22;
  while (end >= Math.max(0, zip.length - 65557) && zip.readUInt32LE(end) !== 0x06054b50) end--;
  assert(end >= 0 && zip.readUInt32LE(end) === 0x06054b50, 'Invalid ZIP directory');
  assert.equal(zip.readUInt16LE(end + 10), 1, 'Proof artifact must contain exactly one file');
  const central = zip.readUInt32LE(end + 16);
  assert.equal(zip.readUInt32LE(central), 0x02014b50);
  const name = zip
    .subarray(central + 46, central + 46 + zip.readUInt16LE(central + 28))
    .toString('utf8');
  assert.equal(name, 'proof.json');
  assert.equal(zip.readUInt16LE(central + 8) & 1, 0, 'Encrypted ZIP is unsupported');
  const size = zip.readUInt32LE(central + 24);
  assert(size > 0 && size <= 128 * 1024);
  const local = zip.readUInt32LE(central + 42);
  assert.equal(zip.readUInt32LE(local), 0x04034b50);
  const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
  const compressed = zip.subarray(start, start + zip.readUInt32LE(central + 20));
  const method = zip.readUInt16LE(central + 10);
  assert(method === 0 || method === 8);
  const data =
    method === 0 ? compressed : inflateRawSync(compressed, { maxOutputLength: 128 * 1024 });
  assert.equal(data.length, size);
  return JSON.parse(data.toString('utf8'));
}

export class KnownCheckFailure extends Error {}

export async function resolveReuse(options) {
  try {
    return await reusableProof(options);
  } catch (error) {
    if (error instanceof KnownCheckFailure) throw error;
    return { reused: false, reason: error.message };
  }
}

export function assertRequiredResults(full, results) {
  const required = full ? ['defaults', 'full'] : ['frontend', 'java'];
  for (const job of required)
    assert.equal(results[job], 'success', `Required job ${job} did not succeed`);
}

export async function reusableProof({
  api,
  download,
  current,
  digest,
  versions,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = Date.now,
  waitMs = 300000,
}) {
  const deadline = now() + waitMs;
  for (;;) {
    const response = await api(
      `/repos/${current.repository}/actions/workflows/ci.yml/runs?event=push&branch=master&head_sha=${current.sha}&per_page=100`,
    );
    const runs = response.workflow_runs.filter(
      (run) =>
        run.event === 'push' &&
        run.head_branch === 'master' &&
        run.head_sha === current.sha &&
        run.head_repository?.full_name === current.repository &&
        run.path === '.github/workflows/ci.yml',
    );
    const run = runs.sort((a, b) => b.id - a.id)[0];
    if (!run) return { reused: false, reason: 'No matching master push' };
    if (run.status !== 'completed') {
      if (now() >= deadline) return { reused: false, reason: 'Master check wait timed out' };
      console.log(`Waiting for master checks: run ${run.id}, attempt ${run.run_attempt}`);
      await sleep(Math.min(30000, deadline - now()));
      continue;
    }
    if (
      ['failure', 'timed_out', 'action_required', 'startup_failure', 'stale'].includes(
        run.conclusion,
      )
    )
      throw new KnownCheckFailure(
        `Latest master checks failed: run ${run.id}, attempt ${run.run_attempt}`,
      );
    if (run.conclusion !== 'success')
      return { reused: false, reason: `Master checks: ${run.conclusion}` };
    const name = `ci-proof-${current.sha}-${run.id}-${run.run_attempt}`;
    const artifacts = await api(
      `/repos/${current.repository}/actions/runs/${run.id}/artifacts?per_page=100`,
    );
    const artifact = artifacts.artifacts.find(
      (item) =>
        item.name === name &&
        !item.expired &&
        item.workflow_run?.id === run.id &&
        item.workflow_run?.head_sha === current.sha,
    );
    if (!artifact) return { reused: false, reason: 'Proof missing or expired' };
    const zip = await download(`/repos/${current.repository}/actions/artifacts/${artifact.id}/zip`);
    if (artifact.digest)
      assert.equal(
        `sha256:${createHash('sha256').update(zip).digest('hex')}`,
        artifact.digest,
        'Artifact digest mismatch',
      );
    const proof = proofFromZip(zip);
    validateProof(proof, run, current, digest, versions);
    const refreshed = await api(`/repos/${current.repository}/actions/runs/${run.id}`);
    if (
      refreshed.status !== 'completed' ||
      refreshed.run_attempt !== run.run_attempt ||
      refreshed.conclusion !== 'success'
    ) {
      if (refreshed.conclusion === 'failure')
        throw new KnownCheckFailure('Master checks failed during proof verification');
      return { reused: false, reason: 'Master check attempt changed during proof verification' };
    }
    return {
      reused: true,
      source: {
        runId: run.id,
        attempt: run.run_attempt,
        url: `https://github.com/${current.repository}/actions/runs/${run.id}`,
      },
      proof,
    };
  }
}

function save(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

async function main() {
  const [command, lane] = process.argv.slice(2);
  const current = identity();
  if (command === 'gate') {
    assertRequiredResults(process.env.IS_FULL === 'true', {
      frontend: process.env.FRONTEND_RESULT,
      java: process.env.JAVA_RESULT,
      defaults: process.env.DEFAULT_RESULT,
      full: process.env.FULL_RESULT,
    });
    return;
  }
  if (command === 'integration') {
    validateIntegration(javaReports(path.join(root, 'engine/target/surefire-reports')));
    console.log(
      'All four integration suites executed for the required database versions; no failures or skips.',
    );
    return;
  }
  if (command === 'record') {
    assert(lane in expectedChecks);
    let tests;
    if (lane === 'frontend') {
      const report = JSON.parse(readFileSync(path.join(directory, 'frontend-tests.json'), 'utf8'));
      assert.equal(report.success, true);
      tests = {
        passed: report.numPassedTests,
        failed: report.numFailedTests,
        skipped: report.numPendingTests,
      };
    } else {
      const suites = javaReports(path.join(root, 'engine/target/surefire-reports'));
      tests = { passed: 0, failed: 0, skipped: 0 };
      for (const suite of suites) {
        tests.passed += suite.tests - suite.skipped - suite.failures - suite.errors;
        tests.failed += suite.failures + suite.errors;
        tests.skipped += suite.skipped;
      }
    }
    const proof = {
      schema: 1,
      ...current,
      lane,
      checks: expectedChecks[lane],
      result: 'success',
      fingerprint: fingerprint(),
      tools: tools(lane),
      tests,
    };
    validateLane(proof, lane, current, proof.fingerprint);
    save(path.join(directory, 'checks', `${lane}.json`), proof);
    console.log(`${lane}: ${tests.passed} passed, ${tests.skipped} skipped`);
  } else if (command === 'aggregate') {
    const proofs = ['frontend', 'java'].map((item) =>
      JSON.parse(readFileSync(path.join(directory, 'checks', `${item}.json`), 'utf8')),
    );
    const proof = aggregate(...proofs, current, fingerprint());
    save(path.join(directory, 'proof', 'proof.json'), proof);
  } else if (command === 'reuse') {
    let result;
    const request = async (endpoint) => {
      const response = await fetch(`https://api.github.com${endpoint}`, {
        headers: {
          Authorization: `Bearer ${process.env.GH_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error(`GitHub API ${response.status}`);
      return response;
    };
    try {
      result = await resolveReuse({
        current,
        digest: fingerprint(),
        versions: tools('all'),
        api: async (endpoint) => (await request(endpoint)).json(),
        download: async (endpoint) => {
          const response = await request(endpoint);
          const chunks = [];
          let bytes = 0;
          for await (const chunk of response.body) {
            bytes += chunk.length;
            if (bytes > 2 * 1024 * 1024) throw new Error('Oversized proof artifact');
            chunks.push(chunk);
          }
          return Buffer.concat(chunks);
        },
      });
    } catch (error) {
      save(path.join(directory, 'reuse.json'), {
        reused: false,
        blocked: true,
        reason: error.message,
      });
      throw error;
    }
    save(path.join(directory, 'reuse.json'), result);
    if (process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, `reused=${result.reused}\n`);
    const summary = result.reused
      ? `Default checks reused from [run ${result.source.runId}, attempt ${result.source.attempt}](${result.source.url}).`
      : `Default checks will execute in this run: ${result.reason}.`;
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY)
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  } else throw new Error(`Unknown evidence command: ${command}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
