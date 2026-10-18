import assert from 'node:assert/strict';

/** README feature screenshots from the normal fictional preview, in the light theme only. */
export async function readmePreviewQA(browser, { report, observe, shot }) {
  const page = await browser.newPage({
    viewport: { width: 1488, height: 1056 },
    colorScheme: 'light',
  });
  observe(page);
  try {
    await page.goto('http://127.0.0.1:4183/?preview=1');
    await page.getByRole('heading', { level: 1, name: '差异预览', exact: true }).waitFor();
    await page.locator('[data-theme="light"]').waitFor();
    for (const name of ['仅保存记录', '执行并保存'])
      assert(await page.getByRole('button', { name, exact: true }).isVisible());
    await shot(page, 'readme-diff-light');

    await page.getByRole('button', { name: '上一步', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: '新建同步', exact: true }).waitFor();
    await page.locator('.scope-table-search').getByText('已选表', { exact: true }).click();
    await page.locator('.scope-table-search').scrollIntoViewIfNeeded();
    assert((await page.locator('.source-target-form').innerText()).includes('shop_c'));
    assert(await page.getByRole('radio', { name: '已选表', exact: true }).isChecked());
    await shot(page, 'readme-scope-light');

    await page.getByRole('menuitem', { name: /同步历史/ }).click();
    await page.getByRole('button', { name: 'PREVIEW-EXECUTED-007', exact: true }).click();
    await page.getByRole('heading', { name: '同步记录详情', exact: true }).waitFor();
    await page.getByRole('tab', { name: '回滚脚本', exact: true }).click();
    await page.locator('.record-sql-sections code').first().waitFor();
    assert(await page.getByRole('button', { name: '回滚预览', exact: true }).isVisible());
    await shot(page, 'readme-record-rollback-light');

    await page.getByRole('menuitem', { name: /同步历史/ }).click();
    await page.getByRole('tab', { name: '版本', exact: true }).click();
    await page.getByRole('button', { name: 'v1.2.0', exact: true }).click();
    await page.getByRole('heading', { name: '版本详情', exact: true }).waitFor();
    assert(await page.getByRole('button', { name: '导出版本脚本', exact: true }).isVisible());
    await shot(page, 'readme-version-light');
    report.browser.push({
      check: 'readme-selected-tables-multiple-targets-scripts-rollback-version-light',
      passed: true,
      screenshots: 4,
      scope: 'normal fictional browser preview; no real database, execution or rollback',
    });
  } finally {
    await page.close();
  }
}
