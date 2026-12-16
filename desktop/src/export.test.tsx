// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppearanceProvider } from './appearance';
import { BusinessProvider, useController, type Controller } from './controller';
import { initialModel } from './model';
import { ExportPage } from './pages/SettingsExport';

const bridge = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('./api', () => ({
  preview: false,
  api: bridge.invoke,
  windowAction: vi.fn(),
  onEvent: () => () => {},
}));
let controller: Controller;
const rows = [
  { name: 'dict', comment: '字典' },
  { name: 'menu', comment: '菜单' },
];
const sql = 'CREATE TABLE `dict` (`id` int);';
function Probe() {
  controller = useController();
  return null;
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
async function ready() {
  render(
    <AppearanceProvider initial={{ themeMode: 'light', resolvedTheme: 'light' }}>
      <BusinessProvider>
        <Probe />
        <div id="page-footer" />
        <ExportPage />
      </BusinessProvider>
    </AppearanceProvider>,
  );
  await waitFor(() => expect(controller.m.loading).toBe(false));
  await waitFor(() => expect(controller.m.busy).toBe(0));
  await act(async () => {
    await controller.loadExport('source/a');
  });
}
beforeEach(() => {
  bridge.invoke.mockReset();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const original = window.getComputedStyle;
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => original(element));
  const state = initialModel().state;
  state.workspaces = [
    { id: 'default', name: '默认', description: '' },
    { id: 'second', name: '第二', description: '' },
  ];
  state.connections = [
    {
      id: 'source',
      name: '来源',
      host: '192.0.2.10',
      port: 3306,
      user: 'tester',
      group: '',
      databases: ['a', 'b'],
      workspaceIds: ['default'],
      ssl: false,
      ca: '',
      clientCert: '',
      hasPassword: false,
    },
  ];
  bridge.invoke.mockImplementation(async (method: string) => {
    if (method === 'state.load') return structuredClone(state);
    if (method === 'databases.list') return ['a', 'b'];
    if (method === 'tables.list') return rows;
    if (method === 'schema.export') return { sql };
    if (method === 'files.save') return true;
    throw new Error('Unexpected API: ' + method);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const requests = () => bridge.invoke.mock.calls.filter(([method]) => method === 'schema.export');
const generate = () => screen.getByRole('button', { name: /生成预览 SQL/ });
const save = () => screen.getByRole('button', { name: /导出 .sql/ });

describe('manual schema export', () => {
  it('saves the complete large script while displaying a bounded page', async () => {
    const largeSql = 'CREATE TABLE `fixture` (`id` INT);\r\n'.repeat(12_000);
    const original = bridge.invoke.getMockImplementation()!;
    bridge.invoke.mockImplementation((method, ...args) =>
      method === 'schema.export' ? Promise.resolve({ sql: largeSql }) : original(method, ...args),
    );
    await ready();
    act(() => controller.selectExport(['dict']));
    await act(async () => controller.updateExport());
    expect(document.querySelector('code')!.textContent!.length).toBeLessThanOrEqual(32_769);
    expect(controller.m.exportSql).toBe(largeSql);
    await act(async () => controller.saveSql());
    expect(bridge.invoke).toHaveBeenCalledWith('files.save', {
      name: controller.m.exportFilename,
      content: largeSql,
    });
  });
  it('selects all pages and preserves other pages when a row is unchecked', async () => {
    await ready();
    const manyRows = Array.from({ length: 32 }, (_, i) => ({
      name: `table_${i + 1}`,
      comment: '',
    }));
    bridge.invoke.mockResolvedValueOnce(manyRows);
    await act(async () => {
      await controller.loadExport('source/a');
    });
    await userEvent.click(screen.getByRole('button', { name: /全\s*选/ }));
    expect(controller.m.exportTables.filter((t) => t.selected)).toHaveLength(32);
    await userEvent.click(screen.getByTitle('2'));
    await userEvent.click(screen.getByLabelText('选择表 table_21'));
    expect(controller.m.exportTables.filter((t) => t.selected)).toHaveLength(31);
    expect(controller.m.exportTables.find((t) => t.name === 'table_21')?.selected).toBe(false);
    expect(controller.m.exportTables.slice(0, 20).every((t) => t.selected)).toBe(true);
    expect(requests()).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: /全\s*选/ }));
    await userEvent.click(generate());
    expect(requests()[0][1].tables).toEqual(manyRows.map((t) => t.name));
  }, 15000);

  it('searches names locally and keeps selections and generated SQL across searches', async () => {
    await ready();
    bridge.invoke.mockResolvedValueOnce([
      { name: 'sys_dict', comment: '' },
      { name: 'sys_menu', comment: 'sysdict' },
      { name: '门店订单', comment: '' },
    ]);
    await act(async () => controller.loadExport('source/a', 'sys_dict'));
    const input = screen.getByRole('textbox', { name: '搜索表名' });
    const search = (value: string) => fireEvent.change(input, { target: { value } });
    const loads = () => bridge.invoke.mock.calls.filter(([method]) => method === 'tables.list');
    const initialLoads = loads().length;

    search('  SYSDICT ');
    expect(screen.getByText('sys_dict')).toBeTruthy();
    expect(screen.queryByText('sys_menu')).toBeNull();
    search('订单');
    await userEvent.click(screen.getByLabelText('选择表 门店订单'));
    expect(screen.getByText('已选 2 张表')).toBeTruthy();
    expect(screen.getByText('其中 1 张不在搜索结果中')).toBeTruthy();
    expect(requests()).toHaveLength(0);
    await userEvent.click(generate());
    expect(requests()[0][1].tables).toEqual(['sys_dict', '门店订单']);

    search('no_match');
    expect(screen.getByText('未找到匹配的表')).toBeTruthy();
    expect(screen.getByText('其中 2 张不在搜索结果中')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: '全选搜索结果' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    search('');
    expect(screen.getByText('sys_menu')).toBeTruthy();
    expect(screen.queryByText(/不在搜索结果中/)).toBeNull();
    expect(controller.m.exportSql).toBe(sql);
    expect((save() as HTMLButtonElement).disabled).toBe(false);
    expect(loads()).toHaveLength(initialLoads);
    expect(requests()).toHaveLength(1);

    search('sys_dict');
    await userEvent.click(screen.getByLabelText('选择表 sys_dict'));
    expect(controller.m.exportSql).toBe('');
    expect(controller.m.exportTables.filter((t) => t.selected).map((t) => t.name)).toEqual([
      '门店订单',
    ]);
    await act(async () => controller.loadExport('source/b'));
    expect((input as HTMLInputElement).value).toBe('');
    expect(screen.getByText('menu')).toBeTruthy();
  });

  it('reviews the selected tables without changing the search, export range or SQL', async () => {
    await ready();
    const selected = screen.getByText('已选表');
    const input = screen.getByRole('textbox', { name: '搜索表名' }) as HTMLInputElement;
    expect(screen.getByText('dict')).toBeTruthy();
    await userEvent.click(selected);
    expect(screen.getByText('请先在“全部表”中勾选')).toBeTruthy();
    await userEvent.click(screen.getByText('全部表'));
    await userEvent.click(screen.getByLabelText('选择表 dict'));
    await userEvent.click(generate());
    const calls = bridge.invoke.mock.calls.length;

    fireEvent.change(input, { target: { value: 'menu' } });
    await userEvent.click(selected);
    expect(input.value).toBe('menu');
    expect(screen.getByText('未找到匹配的已选表')).toBeTruthy();
    expect(screen.getByText('其中 1 张不在搜索结果中')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: '取消选择筛选结果' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByText('dict')).toBeTruthy();
    expect(screen.queryByText('menu')).toBeNull();
    expect(controller.m.exportSql).toBe(sql);
    expect((save() as HTMLButtonElement).disabled).toBe(false);
    expect(bridge.invoke.mock.calls).toHaveLength(calls);

    await userEvent.click(screen.getByLabelText('选择表 dict'));
    expect(screen.queryByText('dict')).toBeNull();
    expect(screen.getByText('请先在“全部表”中勾选')).toBeTruthy();
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    expect((generate() as HTMLButtonElement).disabled).toBe(true);
    await act(async () => controller.loadExport('source/b'));
    expect(screen.getByText('dict')).toBeTruthy();
    expect(screen.getByText('menu')).toBeTruthy();
  });

  it('resets pagination and removes only matching selected tables across all pages', async () => {
    await ready();
    const logs = Array.from({ length: 21 }, (_, i) => ({ name: `log_${i}`, comment: '' }));
    bridge.invoke.mockResolvedValueOnce([...logs, { name: 'log_skip', comment: '' }, ...rows]);
    await act(async () => controller.loadExport('source/a'));
    act(() => controller.selectExport([...logs.map((t) => t.name), 'dict']));
    await userEvent.click(screen.getByTitle('2'));
    await userEvent.click(screen.getByText('已选表'));
    expect(screen.getByText('log_0')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: '搜索表名' }), {
      target: { value: 'log' },
    });
    expect(screen.getByText('匹配 21 张')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: '取消选择筛选结果' }));
    expect(screen.getByText('已选 1 张表')).toBeTruthy();
    expect(screen.getByText('未找到匹配的已选表')).toBeTruthy();
    await userEvent.click(generate());
    expect(requests()[0][1].tables).toEqual(['dict']);
    await userEvent.click(screen.getByText('全部表'));
    expect(screen.getByText('匹配 22 张')).toBeTruthy();
    expect(screen.queryByText('dict')).toBeNull();
  });

  it('returns to page one and toggles all matching pages without changing hidden selections', async () => {
    await ready();
    const matches = Array.from({ length: 32 }, (_, i) => ({ name: `log_${i}`, comment: '' }));
    bridge.invoke.mockResolvedValueOnce([{ name: 'login', comment: '' }, ...matches]);
    await act(async () => controller.loadExport('source/a', 'login'));
    await userEvent.click(screen.getByTitle('2'));
    expect(screen.queryByText('log_0')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: '搜索表名' }), {
      target: { value: 'LOG_' },
    });
    expect(screen.getByText('log_0')).toBeTruthy();
    expect(screen.getByText('匹配 32 张')).toBeTruthy();
    const selectMatches = screen.getByLabelText<HTMLInputElement>('选择全部搜索结果', {
      selector: 'thead input',
    });
    fireEvent.click(screen.getByLabelText('选择表 log_0'));
    expect(selectMatches.indeterminate).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '全选搜索结果' }));
    expect(controller.m.exportTables.every((t) => t.selected)).toBe(true);
    expect(selectMatches.checked).toBe(true);
    fireEvent.click(selectMatches);
    expect(screen.getByText('已选 1 张表')).toBeTruthy();
    await userEvent.click(generate());
    expect(requests()[0][1].tables).toEqual(['login']);
  });

  it('only generates on demand, including single-table entry and bulk selection', async () => {
    await ready();
    expect((generate() as HTMLButtonElement).disabled).toBe(true);
    await act(async () => {
      await controller.beginExport({
        key: 'dict',
        title: 'dict',
        type: 'table',
        table: 'dict',
        ref: { connectionId: 'source', database: 'a' },
      });
    });
    expect(controller.m.exportTables.filter((t) => t.selected).map((t) => t.name)).toEqual([
      'dict',
    ]);
    await userEvent.click(screen.getByRole('button', { name: /全\s*选/ }));
    expect(controller.m.exportTables.every((t) => t.selected)).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: /全\s*选/ }));
    expect(controller.m.exportTables.every((t) => !t.selected)).toBe(true);
    await userEvent.click(screen.getAllByRole('checkbox')[1]);
    await userEvent.click(screen.getByText('包含 DROP TABLE'));
    expect(requests()).toHaveLength(0);
    await userEvent.click(generate());
    await waitFor(() => expect(controller.m.exportSql).toBe(sql));
    expect(requests()).toEqual([
      [
        'schema.export',
        {
          source: { connectionId: 'source', database: 'a' },
          tables: ['dict'],
          includeDrop: true,
        },
      ],
    ]);
    expect((save() as HTMLButtonElement).disabled).toBe(false);
    fireEvent.change(screen.getByRole('textbox', { name: '文件名' }), {
      target: { value: 'custom.sql' },
    });
    expect(controller.m.exportSql).toBe(sql);
    await userEvent.click(save());
    expect(bridge.invoke).toHaveBeenCalledWith('files.save', { name: 'custom.sql', content: sql });
    await userEvent.click(screen.getByText('仅 CREATE TABLE'));
    expect(controller.m.exportSql).toBe('');
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(generate());
    await userEvent.click(screen.getByRole('button', { name: /全\s*选/ }));
    expect(controller.m.exportSql).toBe('');
    expect(requests()).toHaveLength(2);
  }, 30000);

  it.each(['selection', 'drop', 'source', 'workspace'] as const)(
    'discards an in-flight SQL response after changing %s',
    async (change) => {
      await ready();
      act(() => controller.selectExport(['dict']));
      const pending = deferred<{ sql: string }>();
      const original = bridge.invoke.getMockImplementation()!;
      bridge.invoke.mockImplementation((method, ...args) =>
        method === 'schema.export' ? pending.promise : original(method, ...args),
      );
      let operation!: Promise<void>;
      act(() => {
        operation = controller.updateExport();
        void controller.updateExport();
      });
      expect(requests()).toHaveLength(1);
      expect(controller.m.exportGenerating).toBe(true);
      expect((generate() as HTMLButtonElement).disabled).toBe(true);
      expect(generate().textContent).toContain('正在生成');
      expect(screen.getByRole('status').textContent).toContain('正在读取所选表结构并生成 SQL');
      expect(screen.getByRole('region', { name: 'SQL 预览' }).getAttribute('aria-busy')).toBe(
        'true',
      );
      if (change === 'selection')
        act(() => {
          controller.selectExport(['menu']);
          controller.selectExport(['dict']);
        });
      if (change === 'drop')
        act(() => {
          controller.setIncludeDrop(true);
          controller.setIncludeDrop(false);
        });
      if (change === 'source')
        await act(async () => {
          await controller.loadExport('source/b');
        });
      if (change === 'workspace') act(() => controller.switchWorkspace('second'));
      await act(async () => {
        pending.resolve({ sql });
        await operation;
      });
      expect(controller.m.exportSql).toBe('');
      expect(controller.m.exportGenerating).toBe(false);
      expect(screen.queryByRole('status')).toBeNull();
      expect((save() as HTMLButtonElement).disabled).toBe(true);
    },
  );

  it('clears old tables and SQL immediately and ignores an older source load', async () => {
    await ready();
    act(() => controller.selectExport(['dict']));
    await act(async () => {
      await controller.updateExport();
    });
    const pending = deferred<typeof rows>();
    const original = bridge.invoke.getMockImplementation()!;
    bridge.invoke.mockImplementation((method, params) =>
      method === 'tables.list' && params.ref.database === 'b'
        ? pending.promise
        : original(method, params),
    );
    let operation!: Promise<void>;
    act(() => {
      operation = controller.loadExport('source/b');
    });
    expect(controller.m.exportTables).toEqual([]);
    expect(controller.m.exportSql).toBe('');
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    await act(async () => {
      await controller.loadExport('source/a');
    });
    await act(async () => {
      pending.resolve([{ name: 'wrong', comment: '' }]);
      await operation;
    });
    expect(controller.m.exportTables.map((t) => t.name)).toEqual(['dict', 'menu']);
  });

  it('clears a previous preview before regeneration and allows retry after failure', async () => {
    await ready();
    act(() => controller.selectExport(['dict']));
    await userEvent.click(generate());
    const pending = deferred<{ sql: string }>();
    bridge.invoke.mockReturnValueOnce(pending.promise);
    let operation!: Promise<void>;
    act(() => {
      operation = controller.updateExport();
    });
    expect(controller.m.exportSql).toBe('');
    await act(async () => {
      pending.resolve({ sql });
      await operation;
    });
    bridge.invoke.mockRejectedValueOnce(new Error('无法读取表结构'));
    await userEvent.click(generate());
    expect(await screen.findByText('无法读取表结构')).toBeTruthy();
    expect(controller.m.exportSql).toBe('');
    expect(controller.m.exportGenerating).toBe(false);
    await userEvent.click(generate());
    await waitFor(() => expect(controller.m.exportSql).toBe(sql));
  });
});
