import { useLayoutEffect, useRef, useState } from 'react';
import { AsyncButton as Button } from '../components/AsyncButton';
import {
  Alert,
  Checkbox,
  Form,
  Input,
  InputNumber,
  Radio,
  Segmented,
  Select,
  Space,
  Spin,
} from 'antd';
import { DownloadOutlined, FolderOpenOutlined, SearchOutlined } from '@ant-design/icons';
import { useAppearance } from '../appearance';
import { useController } from '../controller';
import { api } from '../api';
import { dbOptions, type ScopeTableFilter } from '../model';
import { DataTable, Field, Footer, Panel, SelectionToggle } from '../components/shared';
import { DatabaseOptionsStatus } from '../components/DatabaseOptionsStatus';
import SqlView from '../components/SqlView';
import type { ThemeMode } from '../types';
import { UpdateSection } from '../updates';

export function SettingsPage() {
  const c = useController();
  const { m } = c;
  const f = m.settingsForm;
  const { appearance, changeTheme } = useAppearance();
  return (
    <>
      <div className="settings-content">
        <section className="settings-section">
          <h2>同步执行</h2>
          <Form layout="vertical">
            <div className="settings-grid">
              <Field label="最大并行目标库" required>
                <InputNumber
                  value={f.concurrency}
                  placeholder="输入 1–16"
                  min={1}
                  max={16}
                  precision={0}
                  onChange={(value) => {
                    if (value !== null) c.patch('settingsForm', { concurrency: value });
                  }}
                />
              </Field>
              <Field label="单服务器并行" required>
                <InputNumber
                  value={f.perHost}
                  placeholder="输入 1–8"
                  min={1}
                  max={8}
                  precision={0}
                  onChange={(value) => {
                    if (value !== null) c.patch('settingsForm', { perHost: value });
                  }}
                />
              </Field>
              <Field label="数据批次大小" required>
                <Space>
                  <InputNumber
                    value={f.batchSize}
                    placeholder="输入 1–5000"
                    min={1}
                    max={5000}
                    precision={0}
                    onChange={(value) => {
                      if (value !== null) c.patch('settingsForm', { batchSize: value });
                    }}
                  />
                  <span>行</span>
                </Space>
              </Field>
            </div>
          </Form>
          <p className="hint">提高并发前可先在少量目标库验证。</p>
        </section>
        <section className="settings-section">
          <h2>记录与恢复资料</h2>
          <Form layout="vertical">
            <Field label="档案目录" required>
              <Space.Compact block>
                <Input
                  value={f.archivePath}
                  placeholder="输入或选择记录与恢复资料的保存目录"
                  onChange={(e) => c.patch('settingsForm', { archivePath: e.target.value })}
                />
                <Button icon={<FolderOpenOutlined />} onClick={() => c.selectDirectory()}>
                  选择目录
                </Button>
                <Button onClick={() => c.action(() => api('files.openArchives'))}>打开目录</Button>
              </Space.Compact>
            </Field>
            <Field label="保留策略">
              <Select
                value="forever"
                placeholder="选择保留策略"
                disabled
                options={[{ value: 'forever', label: '永久保留' }]}
                style={{ width: 220 }}
              />
            </Field>
            <Field label="本地配置与记录">
              <Space wrap>
                <Button aria-label="导出备份" onClick={() => c.backupLocal()}>
                  导出备份
                </Button>
                <Button onClick={() => c.restoreLocal()}>导入备份</Button>
              </Space>
            </Field>
            <Field label="管理归档资料">
              <Space wrap>
                <Button aria-label="管理已归档资料" onClick={() => c.set('cleanupDrawer', true)}>
                  管理已归档资料
                </Button>
                <span className="hint">清理后相应记录将无法回滚。</span>
              </Space>
            </Field>
          </Form>
          <p className="hint">
            已有记录继续使用原位置，新记录保存到所选目录。连接密码由系统加密管理，不包含在配置或备份导出中。
          </p>
        </section>
        <section className="settings-section">
          <h2>外观</h2>
          <Form layout="vertical">
            <Field label="主题" required>
              <Segmented<ThemeMode>
                aria-label="主题"
                value={appearance.themeMode}
                options={[
                  { value: 'light', label: '浅色' },
                  { value: 'dark', label: '深色' },
                  { value: 'system', label: '跟随系统' },
                ]}
                onChange={(mode) => void c.action(() => changeTheme(mode))}
              />
            </Field>
          </Form>
          <p className="hint">
            主题选择立即生效并自动保存。当前外观：
            {appearance.resolvedTheme === 'dark' ? '深色' : '浅色'}。
          </p>
        </section>
        <section className="settings-section">
          <h2>关于</h2>
          <p>DBAligner · 数据库结构与基础数据同步工具 · 开源许可 Apache-2.0</p>
          <UpdateSection />
          <p className="hint">
            数据库驱动、Java 运行时及其他依赖的许可见项目 THIRD_PARTY_NOTICES.md。
          </p>
        </section>
      </div>
      <Footer>
        <Button type="primary" onClick={() => c.saveSettings()}>
          保存设置
        </Button>
      </Footer>
    </>
  );
}
export function ExportPage() {
  const c = useController();
  const { m } = c;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ScopeTableFilter>('all');
  const [page, setPage] = useState(1);
  const tableList = useRef<HTMLDivElement>(null);
  const query = search.trim().toLowerCase();
  const literalUnderscore = query.includes('_');
  const selectedTables = m.exportTables.filter((t) => t.selected);
  const selectedOnly = filter === 'selected';
  const tables = selectedOnly ? selectedTables : m.exportTables;
  const filtered = query
    ? tables.filter(({ name }) =>
        (literalUnderscore ? name : name.replaceAll('_', '')).toLowerCase().includes(query),
      )
    : tables;
  const selectedNames = selectedTables.map((t) => t.name);
  const selectedCount = selectedNames.length;
  const selectedInResults = query ? filtered.filter((t) => t.selected).length : selectedCount;
  const hiddenSelected = selectedCount - selectedInResults;
  const allSelected = filtered.length > 0 && selectedInResults === filtered.length;
  const selectionAction = selectedOnly
    ? '取消选择筛选结果'
    : query
      ? allSelected
        ? '取消选择搜索结果'
        : '全选搜索结果'
      : undefined;
  const emptyText = selectedOnly
    ? selectedCount
      ? '未找到匹配的已选表'
      : '请先在“全部表”中勾选'
    : query
      ? '未找到匹配的表'
      : undefined;

  useLayoutEffect(() => {
    setSearch('');
    setFilter('all');
    setPage(1);
  }, [m.exportSource, m.exportTables.length]);
  useLayoutEffect(() => {
    if (tableList.current) tableList.current.scrollTop = 0;
  }, [query, filter, page, m.exportSource]);

  function toggleTables(checked: boolean) {
    const selected = new Set(selectedNames);
    for (const { name } of filtered) {
      if (checked) selected.add(name);
      else selected.delete(name);
    }
    c.selectExport([...selected]);
  }

  return (
    <>
      <div className="export-layout">
        <Panel title="导出范围" className="export-scope">
          <DatabaseOptionsStatus scope="export" />
          <Form layout="vertical">
            <Field label="来源数据库" required>
              <Select
                value={m.exportSource || undefined}
                placeholder="选择要导出的数据库或 schema"
                showSearch
                optionFilterProp="label"
                options={dbOptions(m)}
                onChange={(source) => void c.loadExport(source)}
              />
            </Field>
          </Form>
          <div className="export-table-filters bottom-gap">
            <Input
              aria-label="搜索表名"
              placeholder="搜索表名"
              prefix={<SearchOutlined aria-hidden />}
              suffix={
                <span className="hint" aria-live="polite">
                  {query && `匹配 ${filtered.length} 张`}
                </span>
              }
              allowClear
              disabled={!m.exportTables.length}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Radio.Group
              aria-label="表筛选"
              optionType="button"
              value={filter}
              disabled={!m.exportTables.length}
              options={[
                { label: '全部表', value: 'all' },
                { label: '已选表', value: 'selected' },
              ]}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="export-table-scroll" ref={tableList} tabIndex={0} aria-label="导出表列表">
            <DataTable
              rowKey="name"
              dataSource={filtered}
              locale={
                emptyText ? { emptyText: <span className="hint">{emptyText}</span> } : undefined
              }
              pagination={{
                current: page,
                onChange: setPage,
                defaultPageSize: 20,
                hideOnSinglePage: filtered.length <= 20,
                showSizeChanger: true,
              }}
              rowSelection={{
                selectedRowKeys: selectedNames,
                preserveSelectedRowKeys: true,
                columnTitle: (
                  <Checkbox
                    aria-label={
                      selectedOnly ? '选择全部筛选结果' : query ? '选择全部搜索结果' : '选择全部表'
                    }
                    checked={allSelected}
                    indeterminate={selectedInResults > 0 && !allSelected}
                    disabled={!filtered.length}
                    onChange={(e) => toggleTables(e.target.checked)}
                  />
                ),
                getCheckboxProps: (t) => ({ 'aria-label': `选择表 ${t.name}` }),
                onChange: (keys) => c.selectExport(keys as string[]),
              }}
              columns={[
                { title: '表名', dataIndex: 'name', ellipsis: true },
                { title: '备注', dataIndex: 'comment', ellipsis: true },
              ]}
            />
          </div>
          <div className="export-selection-bar">
            <SelectionToggle
              total={filtered.length}
              selected={selectedInResults}
              onToggle={toggleTables}
              title={selectionAction}
            >
              {selectionAction ?? '全选'}
            </SelectionToggle>
            <span className="hint" aria-live="polite">
              已选 {selectedCount} 张表
            </span>
          </div>
          {hiddenSelected > 0 && (
            <span className="hint">其中 {hiddenSelected} 张不在搜索结果中</span>
          )}
        </Panel>
        <section className="export-preview-column">
          <Panel title="导出选项">
            <Segmented
              value={m.includeDrop ? 'drop' : 'create'}
              options={[
                { value: 'create', label: '仅 CREATE TABLE' },
                { value: 'drop', label: '包含 DROP TABLE' },
              ]}
              onChange={(value) => c.setIncludeDrop(value === 'drop')}
            />
            <p className={m.includeDrop ? 'danger-text' : 'hint'}>
              默认不包含 DROP；开启后会在建表前生成 DROP TABLE IF EXISTS，执行会删除已有表及数据。
            </p>
            {m.includeDrop && (
              <Alert type="warning" showIcon title="文件含删除语句，执行前请核对目标数据库。" />
            )}
            <Form layout="vertical" className="top-gap">
              <div className="form-pair">
                <Field label="文件名">
                  <Input
                    value={m.exportFilename}
                    placeholder="请输入文件名，例如：schema.sql"
                    onChange={(e) => c.set('exportFilename', e.target.value)}
                  />
                </Field>
                <Field label="编码／范围">
                  <span>UTF-8 · 仅表结构</span>
                </Field>
              </div>
            </Form>
            <p className="hint">
              不含 DROP 时，目标已有同名表会导致 CREATE TABLE 报错，请先检查结构。
            </p>
          </Panel>
          <section className="export-preview" aria-label="SQL 预览" aria-busy={m.exportGenerating}>
            <div className="section-heading">
              <h2>SQL 预览</h2>
              <Space wrap>
                <span className="hint">
                  {m.exportPreview ? '已生成预览 · ' : ''}
                  {(m.exportPreview?.includeDrop ?? m.includeDrop) ? '包含 DROP' : '不含 DROP'} ·
                  不含表数据
                </span>
                <Button
                  aria-label="生成预览 SQL"
                  disabled={!m.exportSource || !selectedCount || m.loading || m.exportGenerating}
                  loading={m.exportGenerating}
                  onClick={() => c.updateExport()}
                >
                  {m.exportGenerating ? '正在生成…' : '生成预览 SQL'}
                </Button>
              </Space>
            </div>
            {m.exportGenerating && (
              <div className="export-generation-status" role="status">
                <Spin size="small" />
                <span>正在读取所选表结构并生成 SQL，请稍候…</span>
              </div>
            )}
            <SqlView
              sql={
                m.exportSql ||
                (m.exportGenerating
                  ? '-- 正在生成结构 SQL…'
                  : selectedCount
                    ? '-- 点击“生成预览 SQL”生成结构 SQL'
                    : '-- 请选择表后，点击“生成预览 SQL”')
              }
            />
          </section>
        </section>
      </div>
      <Footer>
        <span className="footer-summary">仅生成文件，不执行数据库操作。</span>
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          disabled={!m.exportSql}
          onClick={() => c.saveSql()}
        >
          导出 .sql
        </Button>
      </Footer>
    </>
  );
}
