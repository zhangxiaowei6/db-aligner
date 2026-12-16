# 验证记录

本文件按日期保存当前 Tauri 客户端的实际验证。历史客户端、迁移候选和早期引擎批次见[历史验证归档](../archive/legacy-client/validation.md)，日期、失败和证明范围继续保留。发布准备过程也在归档中。

## 证据索引

| 需要核对               | 入口与边界                                                            |
| ---------------------- | --------------------------------------------------------------------- |
| 默认测试、真库与构建   | 下方带日期的实际命令；执行方法见[测试指南](../development/testing.md) |
| 浏览器与原生界面       | [设计 QA](design-qa.md)及各条目报告，预览结果不证明真实数据库行为     |
| 完整便携包资源与 smoke | 2026-10-17 完整本地打包条目                                           |
| 正式发布               | 下方 2026-10-18 的 0.1.1 发布事实；历史版本保留原日期                 |
| 文档重整               | 本次纯文档检查条目及[逐篇检查清单](documentation-review.md)           |

同名 JSON 与截图保存对应最近一次输出，可能已覆盖，不能当作所有历史运行的独立快照。历史环境和测试计数不作为推荐环境或当前通过结果。

## 2026-12-16 DBAligner 0.1.2 正式发布

本次在[导出表名搜索与已选表筛选](https://github.com/zhangxiaowei6/db-aligner/commit/86951f7fa37ffdd1bd28d1da4f63a85a0dcb49aa)的基础上同步版本和锁文件。发布源码为 [548ab2b](https://github.com/zhangxiaowei6/db-aligner/commit/548ab2b1f59445f12522b1b2f62f2ce65f43f1b9)，版本与附件以 [v0.1.2](https://github.com/zhangxiaowei6/db-aligner/releases/tag/v0.1.2) 为准。

### 本地检查与第一次远端验证

- 本机 Windows 11 x64，Node.js 24.9.0、npm 11.6.0、Temurin 21.0.13.1+2、Maven 3.9.11 和 Chrome 159.0.8154.58。
  在 0.1.2 清单下运行 `npm run release:check`、`npm run typecheck`、`npm run build`、`npm run format:check` 和 `npm run ci:test` 均通过，CI 策略测试 14 项。Vite 保留主脚本大小提示。
  `npm run qa:ui -w desktop` 记录 138 条浏览器检查，错误为 0。
- 首次[主分支检查](https://github.com/zhangxiaowei6/db-aligner/actions/runs/49735643306)和[手动完整检查](https://github.com/zhangxiaowei6/db-aligner/actions/runs/49735706103)使用 `b6979c3`，同一项导出页跨页勾选测试均超过 15 秒上限，未为该提交打标签。
  测试改用行标签及表头范围定位复选框，避免重复计算整列的可访问名称，并验证部分和全部选中的状态。中间一次局部测试命中组件用于测量的重复控件，限定表头后通过。没有调整超时时间或产品代码。
- 在修订后的测试上重新执行 `npm run typecheck` 和 `npm test`。前端 26 个文件共 263 项通过，包含导出页 13 项。Java 38 项通过，默认跳过 4 个集成入口。

### GitHub Actions

- 同一提交的[主分支检查](https://github.com/zhangxiaowei6/db-aligner/actions/runs/49737274086)和[手动完整检查](https://github.com/zhangxiaowei6/db-aligner/actions/runs/49738298088)均通过。两份检查证明的环境为 Windows x64、Node.js 24.24.0、npm 11.21.3、Java 21.0.13.1+2、Maven 3.9.11。前端 263 项通过，Java 默认 38 项通过、跳过 4 个集成入口。此前超时的跨页用例在两次远端验证中分别用时 5.223 秒和 5.225 秒。
- 完整检查另行构建无更新签名包，核对多数据库浏览器报告 8 条检查和 4 组数据库集成测试共 10 项，无失败、错误或跳过。MySQL 8.4.8 原生客户端报告 19 项，PostgreSQL 17.11 首次准备驱动和缓存复用各 23 项。MySQL 集成覆盖 5.7.44、8.0.45 和 8.4.8。
- [标签签名工作流](https://github.com/zhangxiaowei6/db-aligner/actions/runs/49740001579)使用 Node.js 24.23.0。因 Node.js 版本不同，工作流未复用主分支检查证明，重新运行默认测试并通过。前端 263 项通过，Java 38 项通过、默认跳过 4 个集成入口。
- 签名构建由本次标签生成新安装包及便携 ZIP。下载并复核 `release-validation` 报告，4 组数据库集成测试共 10 项全部通过，失败、错误、跳过均为 0。多数据库浏览器 8 条、MySQL 客户端 19 项、PostgreSQL 首次准备驱动与缓存复用各 23 项均通过。本次签名针对 Tauri 自动更新。

### 附件与公开验证

- 在本机下载草稿的 6 个附件，核对 GitHub 摘要、`SHA256SUMS.txt` 及由标签更新记录生成的发布说明。使用客户端内置公钥独立验证安装包 Ed25519 签名和签名注释，核对 `latest.json` 的版本、安装包地址及签名。安装包和便携主程序均未做 Windows Authenticode 代码签名。
- 便携 ZIP 包含 1,218 个条目、1,147 个文件，归档路径与 CRC 检查通过。核对 0.1.2 主程序和引擎、Java 21 运行时及 26 个依赖 JAR 的摘要、MariaDB 驱动及匹配源码、PostgreSQL 许可及驱动目录。未预置可选 PostgreSQL JDBC。
- 从下载的 ZIP 完整解压，使用独立资料目录执行 `npm run qa:desktop -w desktop`，13 项通过，错误为 0。另在 MySQL 8.4.8 隔离库的 52 张临时表上实测搜索和“已选表”。跨 3 页取消 48 张匹配表后，SQL 预览仍只包含 `shop_order` 和 `sys_users`，与操作前一致。测试库已清理。
- 经维护者明确确认，本次接受未执行干净 Windows 安装与递增正式版本间实际自动更新的限制。没有进行安装包覆盖升级。北京时间 2026-12-16 15:16:36 公开 Release 并设为 Latest，原有版本保留。
- 公开后匿名访问 6 个附件均返回 HTTP 200。安装包和 ZIP 的 HEAD 大小、GitHub SHA-256 与下载件一致，4 个小附件按 GET 内容校验 SHA-256。客户端使用的 [Latest 更新清单](https://github.com/zhangxiaowei6/db-aligner/releases/latest/download/latest.json) 和安装包地址也已单独核对。

| 附件                                    |     字节数 | SHA-256                                                            |
| --------------------------------------- | ---------: | ------------------------------------------------------------------ |
| `DBAligner-Setup-0.1.2-win-x64.exe`     | 61,302,196 | `f977e98881432b1773f30e07a99b6ce13f7bfd6f61b622b95832d59fc405217c` |
| `DBAligner-0.1.2-win-x64.zip`           | 67,664,856 | `52b489de7cdb63aac23b89760c5981551f707f8533bf511ef91de0e26f732422` |
| `DBAligner-Setup-0.1.2-win-x64.exe.sig` |        440 | `4b4977fc744d8a998fc4a43848ce2e32e03e091ed18c304ad9ddf39082fea3e6` |
| `latest.json`                           |        900 | `5110c081e21f8e4f2fd0a895a7b471fff363cffd0a82598344b0dc4630c18838` |
| `RELEASE_NOTES.md`                      |        739 | `77a185dea8995184a270ba2bb282bd0bc06494d6a2ccd9ff7d554b99cfe43db5` |
| `SHA256SUMS.txt`                        |        459 | `8e550f04edba5155c7ee33954dc3969dee0fee1044a89a23d2b2c701c702b236` |

## 2026-12-16 导出表结构筛选已选表

Windows 11 x64，Node.js 24.9.0、npm 11.6.0、Temurin 21.0.13.1+2、Maven 3.9.11、
Rust 1.100.1 MSVC、MSVC 19.44、Chrome 159.0.8154.58。基于本地表名搜索改动验证。

- `npm run typecheck`、`npm run build`、`npm run format:check` 通过，Vite 保留主脚本大小提示。
  `npm test` 前端 26 个文件共 263 项通过，其中导出页 13 项。Java 38 项通过，默认跳过 4 个集成入口。
- `npm run qa:ui -w desktop` 在独立输出目录生成 138 条浏览器检查记录，错误为 0。
  测试初版尝试点击隐藏单选框并等待已移除的复选框变为未选中，后改为点击可见标签并验证列表内容。
  浅色、深色及最小窗口见[设计 QA](design-qa.md#2026-12-16-导出表结构筛选已选表)。
- 另用 Playwright 和 5,000 张虚构表验证键盘切换、按表名在已选表中搜索、清空搜索及保存范围。
  跨页取消 4,997 张匹配表后保留另外 2 张已选表。重新进入后分次选中 21 张，取消第二页唯一一张，
  列表回到第一页并显示 20 张。两种主题均通过。
- 在独立构建目录执行 `npm run dist:unsigned`，沿用 0.1.1 版本号。Windows x64 安装包和
  完整便携 ZIP 通过 SHA-256 校验，打包使用的前端资源与浏览器验收版本一致。
  未进行正式更新签名、Windows 代码签名、干净系统安装或跨版本升级。
- 同一构建目录执行 `./scripts/mvn.ps1 test -Pci-integration`，启用
  `-Ddbaligner.mysql.versions=5.7.44,8.0.45,8.4.8`、`-Ddbaligner.postgresql.test=true`
  和 `-Ddbaligner.native.smoke=true`。10 项集成测试通过，无跳过。完整便携包通过
  MySQL 8.4.8 以及 PostgreSQL 17.11 首次安装驱动与复用缓存的客户端检查。
- 从便携 ZIP 解压并启动客户端，在 MySQL 8.4.8 隔离库的 52 张临时表中分次勾选，
  核对“已选表”下取消一张表后预览只含余下两张。跨三页批量取消 48 张匹配表后，
  再次预览的 SQL 与原先两张表的预览一致。原生验证到 SQL 预览，未操作系统保存对话框。

## 2026-12-15 导出表结构按表名搜索

Windows 11 x64，Node.js 24.9.0、npm 11.6.0、Temurin 21.0.13.1+2、Maven 3.9.11、
Rust 1.100.1 MSVC、MSVC 19.44、Windows SDK 10.0.26100.0、Chrome 159.0.8154.58。
在 `dcc72eb` 上修改前端，沿用 0.1.1 版本号。

- `npm run typecheck` 和 `npm run build` 通过。Vite 提示主脚本超过默认分块阈值。
  导出页专项测试最初发现部分选中图标会改变按钮的可访问名称，修正后 11 项全部通过。
- `npm test` 通过，前端 26 个文件共 261 项通过，Java 38 项通过，默认跳过 4 个集成入口。
  `npm run format:check` 通过。
- `npm run qa:ui -w desktop` 使用生产前端与隔离输出目录。首次运行导出项通过，
  随后在编辑同步模板的弹窗关闭步骤超时。完整重跑记录 136 条，浏览器错误为 0。
  见[导出页设计 QA](design-qa.md#2026-12-15-导出表结构按表名搜索)。
- 另用 Playwright 从连接管理进入 5,000 张虚构表的导出页。浅色和深色下从第 250 页
  开始搜索均回到第一页，切换关键词和清空时没有再次读取表清单。核对内存保存的
  SQL 只包含 3 张指定表，跨页选择及取消 4,997 张匹配表保留了另外两张表的选择。
- 独立构建目录内执行 `npm run dist:unsigned`。安装包与便携 ZIP 校验通过，
  前端资源的 SHA-256 与浏览器验收构建一致。未进行正式更新签名、Windows 代码签名、
  干净系统安装或跨版本升级。
- 在上述构建目录运行 `./scripts/mvn.ps1 test -Pci-integration`，启用
  `-Ddbaligner.mysql.versions=5.7.44,8.0.45,8.4.8`、`-Ddbaligner.postgresql.test=true`
  和 `-Ddbaligner.native.smoke=true`。四个隔离实例的 10 项集成测试全部通过，无跳过。
  便携包客户端检查覆盖 MySQL 8.4.8 和 PostgreSQL 17.11，包含驱动首次准备和重启复用。
- 使用独立资料目录运行从本次 ZIP 解压的客户端，在 MySQL 8.4.8 临时库的 52 张表中
  分次勾选。SQL 预览仅生成 `shop_order` 和 `sys_users` 两张表的建表语句。全选再取消
  另外 3 页共 48 张表后，两张表的预览保持一致。真库检查止于预览，文件内容由前述
  浏览器内存测试核对。测试库已清理，四个实例的本地端口均已释放。

## 2026-10-18：CI 分层、缓存与默认检查证明

本次修改将普通 `master`／PR 改为前端和 Java 默认检查并行，手动完整模式与版本流程
保留完整打包、浏览器、三版本 MySQL、PostgreSQL 及打包客户端验收。最终 `checks`
与 Release 草稿分别依赖全部必需检查；新增同 SHA、最新运行／重试和实际工具版本的
默认检查证明及补跑规则。版本工作流手动运行只生成 Artifact，不创建 Release。

实际环境为 Windows x64、项目 Node.js 24.9.0／npm 11.6.0、Temurin 21.0.12.1+1、
Maven 3.9.11、项目 Rust／Cargo 1.99.1、MSVC 19.44 和 Windows SDK 10.0.26100。
所有环境设置限本次进程，没有修改系统 PATH、注册数据库服务或变更应用版本。

| 本次实际检查                                   | 结果与证明范围                                                                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                            | 退出 0                                                                                                                                             |
| `npm run ci:test`                              | 14 项通过；覆盖必需任务失败／取消／跳过、证明来源／SHA／重试、工具不匹配、过期／损坏 Artifact、API 回退、等待超时及四个必需集成入口                |
| `npm test`                                     | 允许隔离文件操作的环境完整重跑退出 0；前端 26 文件、259 项通过，Java 默认 42 项，失败／错误 0、4 个真库入口按默认配置跳过                          |
| `npm run dist:unsigned`                        | 新共享入口完整执行并退出 0，保留默认 Java 测试；生成本次 NSIS 和完整便携 ZIP；前端仍有已有的大分块提示                                             |
| `npm run qa:ui -w desktop -- --multi-database` | 8 项通过、错误 0；覆盖浅／深色与两种宽度，报告和截图写忽略目录 `.tools/ci/local-ui`，属于虚构浏览器流程                                            |
| `scripts/ci/integration.ps1`                   | 退出 0；`ci-integration` 配置实际只选择四个现有集成类，MySQL 比较／同步／更新准入各跑三个版本，PostgreSQL 跑一次，共 10 项，失败／错误／跳过均为 0 |
| 本次便携包客户端                               | MySQL smoke 19 条检查通过；PostgreSQL 首次与缓存复用各 23 条通过，包含同进程双 JDBC 驱动；由本次真库测试生成下面三个报告                           |
| 工具与安装介质                                 | 官方 JDK／Maven 元数据解析、摘要与缓存恢复实测通过；四份数据库 ZIP 摘要与固定清单一致；未更改数据库版本                                            |
| CI 防误用与报告                                | CI 专用打包入口在本地正确拒绝；构建非零退出码传播通过；Vitest JSON 报告路径／字段及实际 PowerShell ZIP 的证明读取通过                              |
| 静态检查                                       | 官方发行版 actionlint 摘要校验后检查三份工作流通过；PowerShell 与 Maven XML 解析、修改文件 Prettier 和 `git diff --check` 通过                     |

三个本次客户端报告为 [MySQL](../native-client-smoke-result.json)、
[PostgreSQL 首次](../postgresql-native-client-smoke.json)和
[PostgreSQL 缓存复用](../postgresql-native-client-cached-smoke.json)。默认测试与集成日志
保存在忽略目录 `.tools/ci`，不会把测试凭据、SQL 档案、SQLite 或数据库目录提交。
真库仅使用项目 `.tools` 中绑定 `127.0.0.1` 的 5.7.44／8.0.45／8.4.8 与 PostgreSQL
17.11、随机 `ds_it_*` 数据库，结束后已停止全部本次项目隔离实例。

首次受限沙箱的 `npm test` 前端通过，Java 有 1 项 junction 失败和 3 项文件重命名
AccessDenied，整条命令退出 1；随后在允许这些隔离操作的环境完整重跑通过，保留两种
结果的边界。官方 Java API 的 semver 字段与实际四段版本编码不同，已改用 release_name
并重新验证本次安装版本一致，不能用旧缓存跳过版本复验。

本次本地已有依赖和编译缓存：完整打包各阶段约为 Java 7.3 秒、前端 15.7 秒、运行时
0 秒、许可 2.4 秒、暂存清理 0.8 秒、Rust／NSIS 102.6 秒、ZIP／摘要 17.2 秒；真库及
客户端测试阶段 155.9 秒。这些是本机实测，不能与 GitHub 冷构建直接比较。

维护者随后授权提交、推送与远端验收，源码提交为
`b82ad6f094152cb43131ac4ee316cc7ce3ee3d0a`。日常检查 7 分 28 秒通过，主分支完整
验收在 Rust／数据库介质冷缓存时 13 分 05 秒通过，恢复缓存后 10 分 53 秒通过。
签名工作流已实际复用这次主分支默认检查证明；全部运行链接、缓存边界、阶段计时和
签名验收结果见[本次 CI 远端实测](ci-optimization-2026-10-18.md)。未运行干净 Windows
安装、覆盖升级或两个递增正式版本的真实更新；本任务未改动现有标签或 Release。

## 2026-10-18：0.1.1 同版本替换正式发布

维护者已验收本次设置 GitHub 图标与 README 修改，并明确要求直接覆盖 0.1.1。
本次按该明确指令例外保留版本号，仓库默认的公开版本不可覆盖规则仍适用于其他发布。
同版本替换不会触发已安装 0.1.1 客户端的版本升级提示，需手动重新下载安装包。

替换前已备份原 Release 元数据、标签对象与提交指向，以及六个公开附件，保存在忽略目录
`.tools/release-0.1.1-refresh/previous`。独立验证原附件摘要、GitHub 摘要、更新元数据、
安装包 Ed25519 签名及原发布说明一致；原标签提交为 `026ff1633830efe9d67893b4cee8dd38aa71a10e`。

本次使用 Windows x64、项目 Node.js 24.9.0／npm 11.6.0 和 Java 21 工具链重新验证：

- `npm run typecheck`、`npm run build`、`npm run release:check`、`npm run format:check`
  和 `git diff --check` 通过；生产构建保留大分块体积提示。
- 更新区域浏览器验收 12 条通过，README 截图采集 1 条组合检查通过，两份报告错误均为 0；
  首轮更新区域验收受沙箱本机网络限制，允许访问 `127.0.0.1:4183` 后重跑通过。
- 本机 `npm test` 前端 26 个文件、259 项通过；引擎阶段有 1 项创建 junction 的测试受沙箱限制失败，
  整条命令退出 1，不记为整体通过。相关引擎测试在允许所需操作的环境独立复核通过，见下一项。
- 引擎默认测试独立复核 42 项，失败／错误 0，4 项集成测试按默认配置跳过；使用仓库临时目录，
  在允许 Windows junction 与临时档案重命名的执行环境运行。
- 文档检查覆盖 29 篇 Markdown、511 个本地引用及 1,518 个受版本管理／待提交文件，错误 0。

源码提交 `1c602b89ce4b18cabbccf4aceaba59e6e973c3d9` 已推送 `origin/master`。
Git HTTPS 推送连接反复重置后，改用 GitHub Git Database API 上传完全相同的 blob、tree 与 commit，
逐一核对 Git 对象 SHA，仅快进主分支。`v0.1.1` 注释标签按本次明确授权从原对象
`3fc4352da384c5d30307760ffc1c49de6ee1575b` 更新为 `b99498a28224f87ec5baeade9a99dea2a31512b7`，
指向上述本次源码提交。

- [主分支 CI 39096635759](https://github.com/zhangxiaowei6/db-aligner/actions/runs/39096635759)
  全部成功，包含默认测试、类型检查、版本检查、生产构建、多数据库浏览器预览、完整无更新签名打包，
  以及 MySQL 5.7.44／8.0.45／8.4.8、PostgreSQL 17.x 真库和打包客户端验收。
- [签名发布工作流 39098147601](https://github.com/zhangxiaowei6/db-aligner/actions/runs/39098147601)
  的构建和验收全部成功：前端 26 个文件、259 项通过；真库与客户端 48 项，失败／错误／跳过均为 0。
  多数据库浏览器报告 8 条、错误 0；MySQL 客户端报告 19 条，PostgreSQL 首次驱动与缓存复用报告各 23 条，
  三份客户端报告均为 `passed: true`。
- 首次草稿上传被现有“禁止覆盖公开版本”保护阻止，未修改保护脚本。
  独立验证候选包后，按维护者明确覆盖指令将现有 Release 临时转为草稿，仅重跑附件上传作业；
  第 2 次工作流结果成功，六个附件的 GitHub 摘要与本地候选文件一致后重新公开并设为 Latest。
- [公开 Release](https://github.com/zhangxiaowei6/db-aligner/releases/tag/v0.1.1)
  保留原 Release ID `415981494`，重新公开时间为北京时间 `2026-10-18 13:20:29`。
  候选 Artifact 首次下载超时，续传第 2 轮完成后再验证和替换，未跳过校验。
- 独立校验安装包 Ed25519 更新签名、客户端公钥、签名可信注释、`latest.json` 和发布说明；
  ZIP 共 1,218 条目、1,147 个文件，CRC、路径、引擎版本、Java 依赖摘要、运行时、MariaDB 驱动及匹配源码、
  PostgreSQL 许可均符合要求，`engine/lib` 未预置 PostgreSQL JDBC。
- 发布后匿名复核六个附件均为 HTTP 200：安装包／ZIP 核对 HEAD 大小及 GitHub SHA-256，
  签名、更新 JSON、说明和摘要清单核对 GET 实际内容。
  客户端使用的 `releases/latest/download/latest.json` 也返回新候选文件，SHA-256 一致。

替换后的附件如下；签名、元数据、说明和摘要清单与安装包成套更新：

| 附件                                    |     字节数 | SHA-256                                                            |
| --------------------------------------- | ---------: | ------------------------------------------------------------------ |
| `DBAligner-Setup-0.1.1-win-x64.exe`     | 61,182,290 | `f3a8b31f03b82b57d3305c54b7496b238126b04f662ed33a2ac88f89f6979a9f` |
| `DBAligner-0.1.1-win-x64.zip`           | 67,548,774 | `cf39883a603ec9fbc0cdf251ed414be38eb4ad72d8b0db91039b2a46c980e6e5` |
| `DBAligner-Setup-0.1.1-win-x64.exe.sig` |        440 | `2721942f887b211b5150695f15eed0b11b182d46ff4ef23a29428807bc5bd649` |
| `latest.json`                           |        900 | `e672b1381018e6e5d84d809de715113613abc5ea3311465c3941ac40a6030cce` |
| `RELEASE_NOTES.md`                      |      2,061 | `96006682805d546ceba6f3a7696fa316fc7a8f9b716e12ac8af868c11c4ba924` |
| `SHA256SUMS.txt`                        |        459 | `6019a69ac21dba191a5482e5c2b2769ec591b0a39392218b943d5aabd4706435` |

本次没有独立执行干净 Windows 安装或两个递增正式版本的自动更新验收，不从维护者验收声明推导额外测试结果。
Tauri 更新签名验证通过，Windows Authenticode 检查为 `NotSigned`，两者不混淆。
旧版附件与原始发布事实保留在本地备份和下方历史条目中，不代表当前公开附件。
等待构建期间另有 CI／构建脚本及报告的并行工作区修改，本次发布候选和最终证据提交不包含该批修改。

## 2026-10-18：设置仓库入口与 README 功能介绍

本次将设置 GitHub 完整网址改为更新操作行末尾的图标入口，README 调整为功能和使用场景介绍，
新增四张浅色功能截图。未修改同步引擎、协议、依赖或版本号。

环境：Windows x64、项目内 Node.js 24.9.0／npm 11.6.0、Temurin 21.0.12.1、
Maven 3.9.11、Chrome 155.0.8059.84。首轮默认 shell 使用 Node.js 22.22.2／npm 10.9.7，
随后切换项目内工具链重跑类型检查、生产构建、默认测试及浏览器验收。

- `npm run typecheck`、`npm run build` 通过；构建保留大于 500 kB 的分块体积提示。
- `npm test` 的前端部分：项目 Node.js 24 下 26 个文件、259 项全部通过；包含检查／下载期间及
  自动更新不可用时仓库入口保持可用的断言。引擎阶段受下述沙箱权限限制，整体命令退出 1，
  不记作整条命令通过；引擎独立复核结果见下。
- `npm run qa:ui -w desktop -- --updates`：四组主题／窗口共 12 条检查通过，错误 0。
  覆盖仓库图标地址、无完整网址、悬停／聚焦提示、Tab／Enter、窗口边界、模拟下载和取消安装。
  链接激活在测试中拦截，不实际访问 GitHub。见[更新验收报告](../updates-ui-qa.json)。
- `npm run qa:ui -w desktop -- --readme-preview`：使用正常虚构预览资料采集四张浅色功能图，
  1 条组合检查通过、错误 0，已逐张复核。见[README 截图报告](../readme-preview-ui-qa.json)
  和[设计 QA](design-qa.md#2026-10-18设置-github-图标与-readme-功能预览)。
- 引擎复核：在允许临时目录重命名和 Windows junction 的执行环境中，设置当前进程
  `JAVA_TOOL_OPTIONS=-Djava.io.tmpdir=H:/project/my-project/db-aligner/.tools/test-temp`，
  运行 `powershell -ExecutionPolicy Bypass -File scripts/mvn.ps1 test`，42 项中 38 项通过，
  失败／错误 0，4 项集成测试按默认配置跳过。日志为 `.tools/readme-settings-engine-tests.log`，不提交工具资料。
- README、验证记录及设计 QA 的本地链接与图片路径检查通过；所有本次修改的文本文件
  Prettier 检查及 `git diff --check` 通过。

执行限制与重试：首轮浏览器验收因沙箱阻止 Chrome 访问本机预览服务而失败，允许访问
`127.0.0.1:4183` 后重跑通过。README 首次采集因定位到隐藏的单选输入而超时，改为点击实际
可见标签后通过。沙箱内默认引擎测试出现 1 项 junction 断言失败和 3 项临时档案重命名权限错误；
单独传 Maven 临时目录属性后仍受影响，改为 JVM 启动前指定仓库临时目录并在允许上述操作的
环境中复核通过，未修改或跳过相关单元测试。

浏览器结果只证明虚构界面的交互与截图，未执行真库同步、原生系统浏览器打开、完整打包或发布。
报告与截图由脚本生成，固定路径可能被后续运行覆盖，不能作为各轮独立快照。

## 2026-10-18：0.1.1 GitHub 正式发布

本次产品、文档、打包修复和版本准备已提交并正常推送 `origin/master`，多数据库验收脚本修正提交
`026ff1633830efe9d67893b4cee8dd38aa71a10e` 为最终发布候选，注释标签 `v0.1.1` 指向该提交。
原 `v0.1.0` 与其公开附件保留，未重写历史或替换已发布产物。

- [最终主分支 CI](https://github.com/zhangxiaowei6/db-aligner/actions/runs/39053695704)成功，包含默认测试、生产前端、多数据库预览、完整无签名构建、三版本 MySQL／PostgreSQL 隔离真库及打包客户端验收。
- [标签签名与草稿工作流](https://github.com/zhangxiaowei6/db-aligner/actions/runs/39055232090)成功，构建和草稿两个作业均通过。云端默认前端 259 项通过；真库与客户端 48 项、失败／错误／跳过均为 0。
- 独立下载六个草稿附件，逐一核对本地 SHA-256、GitHub 附件摘要与 `SHA256SUMS.txt`；更新元数据、`.sig`、版本及安装包地址一致，Release 正文和 `RELEASE_NOTES.md` 与标签对应的更新记录一致。
- 使用客户端内置公钥独立验证安装包的 Minisign／Ed25519 签名及可信注释签名通过。该检查区分于 Windows Authenticode；正式安装包的 Windows 代码签名状态为 `NotSigned`。
- 独立检查正式 ZIP 的 1,218 个条目、1,147 个文件，CRC、路径、引擎 `0.1.1` 版本、Java 依赖摘要、运行时、独立 MariaDB 驱动及匹配源码、许可材料均通过；未预置 PostgreSQL JDBC 到引擎依赖。
- 下载并检查本次 `release-validation`：多数据库预览 8 条、错误 0；MySQL 原生 19 条、PostgreSQL 首次及缓存复用各 23 条，均通过。工作流 Artifact 保留 14 天；正式 Release 附件独立保存。

| 正式 GitHub 附件                        | 大小（字节） | SHA-256                                                            |
| --------------------------------------- | -----------: | ------------------------------------------------------------------ |
| `DBAligner-Setup-0.1.1-win-x64.exe`     |   61,177,968 | `becbc4863516465ec19b778eed877ae5943bd0407fffe9320929c30824a7be51` |
| `DBAligner-0.1.1-win-x64.zip`           |   67,548,645 | `675eb1e4a21bfb1332eba1e7f967a9e70da06623867d8d46457e1b7a0b08d054` |
| `DBAligner-Setup-0.1.1-win-x64.exe.sig` |          440 | `7ac5696105d688691ebafa84313eb4fdbec542a84c214a31716ff9ffb7070358` |
| `latest.json`                           |          900 | `0c04d0e4615f19d22adf39058be15b68d6eb6d5b652c15948096de12f43bb23e` |
| `RELEASE_NOTES.md`                      |        1,563 | `4c78dbbe63a85de9ed419e80c87940ff942e902d663805516acfd49c6325842f` |
| `SHA256SUMS.txt`                        |          459 | `cb89ee00aefcf113fa055d532d8a12ca7396c55d716853c069369f881e771ae2` |

[DBAligner 0.1.1](https://github.com/zhangxiaowei6/db-aligner/releases/tag/v0.1.1)
按维护者本次“已验收、直接发布”的明确确认，于北京时间 **2026-10-18 02:19:42** 公开，
GitHub 标记为 Latest，草稿及预发布标记均为 false。公开后使用不带认证的独立 HTTP 客户端
检查 Latest：安装包和 ZIP 均返回 200 且大小一致，`latest.json` 与 `.sig` 的内容和已验证下载件一致。

本条没有独立执行干净 Windows 安装或两个递增正式版本间的实际自动更新，不将签名、公网下载、
本机或云端 smoke 扩大解释为这些人工场景的独立证明。下方本地无签名包与本次正式签名附件
分别记录，不能混用摘要。此前失败的首轮 CI 和对应修正保留在发布前回归条目。

## 2026-10-18：0.1.1 发布前完整回归

本轮将维护者已验收的当前修改准备为 `0.1.1`，同步根、桌面、Tauri、Cargo、引擎及锁文件版本。
环境为 Windows x64、Node.js 24.9.0／npm 11.6.0、Temurin 21.0.12.1、Maven 3.9.11、
Rust／Cargo 1.99.1、项目 MSVC x64 开发环境及 Chrome 155.0.8059.84。

| 实际命令或检查                                                                                                                               | 结果                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm run typecheck`、`npm run release:check`                                                                                                 | 均退出 0，版本与更新记录一致                                                          |
| 完整 `npm test`                                                                                                                              | 前端 26 文件、259 项通过；引擎 42 项、失败 0、错误 0、默认跳过 4                      |
| `cargo fmt --check`、`cargo check --locked`、`cargo test --locked`                                                                           | 均通过；宿主 16 项通过、真实引擎生命周期入口 1 项默认忽略                             |
| `npm run format:check`、文档及 skills 显式 Prettier、六个技能结构校验                                                                        | 均通过；29 份 Markdown 的 483 个相对链接、图片及锚点检查通过                          |
| `npm run build`、`npm run qa:ui -w desktop`                                                                                                  | 生产前端构建及完整浏览器 132 项检查通过，错误 0                                       |
| UI `--navigation`、`--interaction-revisions`、`--motion` 专项及 `qa:tree`                                                                    | 分别通过 2、12、2、4 组检查，错误 0；树覆盖浅深主题与 1,000／5,000 表，每组挂载 28 行 |
| 根目录 `npm run dist:unsigned`                                                                                                               | 退出 0，重新构建本次引擎、前端、宿主、运行时、许可及 NSIS／完整便携 ZIP               |
| `npm run qa:desktop -w desktop`                                                                                                              | 从本次便携 ZIP 解压运行，13 项通过、错误 0，使用独立临时资料和随包 Java               |
| `./scripts/mvn.ps1 test '-Ddbaligner.mysql.versions=5.7.44,8.0.45,8.4.8' '-Ddbaligner.postgresql.test=true' '-Ddbaligner.native.smoke=true'` | 48 项通过，失败／错误／跳过均为 0，完成于北京时间 00:50:52                            |

真库仅使用项目 `.tools` 内绑定 `127.0.0.1` 的 MySQL 5.7.44／8.0.45／8.4.8 和
PostgreSQL 17.11，以及随机 `ds_it_*` 数据库；OpenSSL 3.2.4 检查通过，结束后项目停止脚本
已关闭本次四个隔离实例。MySQL 原生客户端 smoke 在 8.4.8 分支运行；PostgreSQL 原生
覆盖首次驱动准备、缓存复用及同进程双驱动。新报告见[MySQL 原生](../native-client-smoke-result.json)、
[PostgreSQL 首次](../postgresql-native-client-smoke.json)、[缓存复用](../postgresql-native-client-cached-smoke.json)
及[便携包原生 UI](../package-native/native-client-ui-qa.json)。

独立打开 ZIP 核对 1,218 个条目，其中 1,147 个文件摘要与暂存副本一致；关键程序、引擎、
Java、驱动源码及许可核对通过，未发现本地资料、SQLite 或凭据路径，清单摘要全部匹配。
[打包资源报告](../package-qa.json)记录本次本地无签名产物：

| 产物                                | 大小（字节） | SHA-256                                                            |
| ----------------------------------- | -----------: | ------------------------------------------------------------------ |
| `DBAligner-Setup-0.1.1-win-x64.exe` |   61,186,211 | `67c5243c9fa4c2f65f3655b3bb6d93b2a939792b4705fcfbdbd5e94c50a8402c` |
| `DBAligner-0.1.1-win-x64.zip`       |   67,549,304 | `1778866c78171515300246b984c723f149e8986efaa22cbfd5ca0dab370d9179` |

中间失败如实保留：首次并行负载下两个前端用例超过原 15 秒限时，单独重跑后在原限时内通过，
随后完整默认测试重跑通过。沙箱内引擎测试因临时目录原子改名和 junction 创建权限失败，
获准在正常环境重跑后通过。交互专项两处中文按钮定位未兼容 Ant Design 的自动空格，修正
“编辑”“保存”的空白匹配后，保留原业务断言并完整重跑浅深主题通过。Vite 仍有大包体提示，
jsdom 仍有 CSS 解析告警；实际浏览器检查错误为 0。

维护者在本次对话明确确认已验收并授权直接公开发布。本条没有独立执行干净 Windows 安装或
两个递增正式版本间真实自动更新；远程签名构建、附件核验与公开结果另行记录，不将本地无签名
产物作为正式 Release 附件。

### GitHub 首轮失败与多数据库专项修正

候选提交 `08845c8` 的[首轮主分支 CI](https://github.com/zhangxiaowei6/db-aligner/actions/runs/39051727244)
通过默认测试、版本检查和生产前端构建，随后多数据库预览因旧的端口控件精确角色名称定位超时而失败，
未进入打包阶段，未创建发布标签。改为按关联标签定位端口和初始数据库，同时兼容取消按钮的自动空格。
本地同专项进一步暴露树展开的前一层查询／过渡尚未结束就操作下一层的竞争，改为使用稳定节点属性，
等待 `aria-busy=false`、`aria-expanded=true` 和过渡节点移除后继续。

`npm run qa:ui -w desktop -- --multi-database` 本地重跑退出 0，浅色／深色与 1488／1180
两种宽度共 8 条 MySQL／PostgreSQL 流程通过，错误 0，保留比较、确认、执行、记录和恢复断言。
对应[多数据库报告](../multi-database-ui-qa.json)与 `multi-db-*.png` 截图由本次脚本生成。
仅修改验收定位及等待条件，没有修改产品代码或放宽业务断言；后续 CI 与发布事实另行记录。

## 2026-10-18：便携 ZIP 许可证时间戳修复

修复 `scripts/release-files.ps1` 在 Windows PowerShell `Compress-Archive` 下处理早于
1980 年的依赖许可证时间戳失败的问题。压缩前仅调整便携包暂存副本的越界修改时间，
下限为 1980-01-01，上限为 2107-12-31 23:59:58；源文件和文件内容保持不变。
开发指南补充该行为和仅整理阶段失败时的无签名重试命令。

实际环境为 Windows x64、Node.js 22.22.2、npm 10.9.7、Windows PowerShell
5.1.26100.9711、项目 Temurin 21.0.12.1。`npm run release:files -- -Unsigned`
退出 0，复用本次用户已构建的 0.1.0 主程序、安装包与引擎，未重新执行完整构建。
中间验证因保存脚本时遗漏 UTF-8 BOM 出现解析错误，已恢复 BOM 和 CRLF；随后旧
便携目录中的 JAR 被运行程序占用，用户关闭程序后重试成功。

独立打开 ZIP 核对全部 1,218 个条目，其中 1,147 个文件的 SHA-256 均与暂存副本
一致；35 个源许可证仍保留早于 1980 年的修改时间，内容与暂存副本一致，暂存目录
越界时间戳为 0。未发现本地资料、SQLite、凭据或私钥路径，`SHA256SUMS.txt`
所列摘要全部匹配。

| 本次整理产物                        | 大小（字节） | SHA-256                                                            |
| ----------------------------------- | -----------: | ------------------------------------------------------------------ |
| `DBAligner-Setup-0.1.0-win-x64.exe` |   61,183,372 | `fff3ba2cd413539356077a418a0a1d5a4a6a02cae6a198ff893e9e4f64eeb668` |
| `DBAligner-0.1.0-win-x64.zip`       |   67,549,533 | `bfcb40bd038e8adfc92c1b5fbb32d1806bb99c4518e3851aebde1a6ac436620d` |

本次未执行真库、原生 smoke、干净 Windows 安装、升级或远程发布，不将发布资料
整理通过描述为完整构建或客户端验收通过。

`npm run typecheck` 退出 0；两个本次修改文档的显式 Prettier 检查和
`git diff --check -- scripts/release-files.ps1` 通过。
`npm test` 的前端阶段通过，存在 jsdom CSS 和伪元素计算样式告警；引擎阶段首次在
沙箱中因临时目录重命名及 Windows junction 权限失败，42 项中失败 1、错误 3、跳过
4，根命令退出 1。普通 Windows 权限下单独重跑 `npm run engine:test` 退出 0，
42 项中失败／错误均为 0、跳过 4；默认跳过的集成入口不作为真库或更新验收。

## 2026-10-17：全量文档、目录与任务规范整理

本轮仅修改文档与六个技能的元数据，以已有未提交内容为基础。全部原有 21 份项目 Markdown 和六份元数据逐篇检查，专题说明按用户、开发、技术参考、验证与历史归档分组，README 改为中文产品展示入口。

历史验证与设计批次原文移入归档，日期、命令、失败、哈希和未验收范围保留；当前协议与交互规则归并核对无遗漏。现行文档清除旧栈表述，补正无签名构建、两种数据库提交模型和密码保存的说明。没有修改功能实现或重新运行历史验收。

实际环境为 Windows x64、Node.js 22.22.2／npm 10.9.7、Python 3.13.7，临时 PyYAML 6.0.3 仅用于技能校验。29 份 Markdown 的标题、链接和锚点检查通过；文档及 skills 的显式 Prettier、六个技能的 quick_validate、元数据和差异空白检查通过。AGENTS 与六个 SKILL.md 合计字符数由 24,237 减至 11,623，减少 52.0%。

开始时记录的 1,430 个非文档文件哈希均未改变，另核对 47 份第三方 Markdown 原文，字节一致，包含代码、截图、报告、清单和许可原文。逐篇去向、命令及统计见[文档检查清单](documentation-review.md)。未运行业务测试、真库、UI、完整打包或干净安装，未刷新生成报告，未提交、推送或发布；历史远程状态未联网复验。

## 2026-10-17：页面路径、面包屑首次进入与表单必填标记

本次在已有未提交修改上完成前端导航与表单标记整理。实际环境为 Windows 11 x64、Node.js 22.22.2、npm 10.9.7、项目内 Java 21.0.12.1／Maven 3.9.11，UI 使用 Chrome 155.0.8059.84；这不是将当前环境替代 README 推荐的 Node.js 24／npm 11。

| 实际命令                                                                                      | 结果与证明范围                                                                                                   |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                                                           | 退出 0，前端类型检查通过。                                                                                       |
| `npm test`                                                                                    | 退出 0，前端 26 个文件、259 项全部通过；引擎 42 项、失败 0、错误 0、跳过 4。默认跳过的真库入口不作为数据库验收。 |
| `npm run format:check`、`git diff --check`                                                    | 退出 0，格式与本次修改的空白检查通过。                                                                           |
| `npm run build`                                                                               | 退出 0，生产前端构建通过；仍有大于 500 kB 的 chunk 提示。                                                        |
| `npm run qa:ui -w desktop`                                                                    | 退出 0，132 项检查、错误 0；报告为 [完整浏览器 UI](../react-ui-qa.json)。                                        |
| `npm run qa:ui -w desktop -- --navigation`                                                    | 退出 0，浅色／深色两组通过、错误 0；报告为 [面包屑与表单](../navigation-ui-qa.json)。                            |
| `npm run test -w desktop -- src/connection-validation.test.ts src/components/shared.test.tsx` | 退出 0，19 项通过；覆盖条件密码必填、默认值、复合字段的标签及 required 语义。                                    |
| `./scripts/mvn.ps1 test '-Ddbaligner.mysql.versions=5.7.44,8.0.45,8.4.8'`                     | 退出 0，48 项、失败 0、错误 0、跳过 1；跳过项为 PostgreSQL 真库入口。                                            |

MySQL 真库使用项目启动脚本分别在 33957／33980／33984 启动 `.tools/mysql-test` 下的 5.7.44、8.0.45、8.4.8 隔离实例，仅连接 `127.0.0.1` 并使用随机 `ds_it_*` 数据库。OpenSSL 3.2.4 检查通过；运行后由项目停止脚本清理本次拥有的三个实例。首次沙箱运行因本机套接字与临时档案重命名权限失败，清理阶段也受 CIM 权限限制；获准在沙箱外重跑后完成上述成功结果。

导航专项验证项目后的祖先与末级均可点击、记录列表和版本来源分支、回滚重新校验、列表及设置首次进入初始化、导入清空、过期请求不覆盖新页面、Enter／Space、减少动态效果、长项目名及最小窗口。面包屑为交互文本，实测 padding／margin 均为 0、文字高度 22px，悬浮前后宽高和颜色保持一致，悬浮有淡色背景；减少动态效果下背景 transition-duration 为 0s。专项另外断言没有自动提交 `sync.save` 或 `rollback.execute`。

必填项复核包含已有默认值、新建与编辑密码差异、PostgreSQL 初始数据库及 SSL CA、版本新建／追加、删除确认标识和导入行密码。宿主暂存密码、更新时保留的已存密码及跳过的重复连接不误标；需要新密码的已选行填入后仍保留星号。截图及视觉复核见 [设计 QA](design-qa.md#2026-10-17页面路径文字面包屑与必填标记)。

中间验证保留以下边界：早期前端运行遇到表格文字嵌套后的旧定位断言，按当前可访问角色复核通过；新增异步导入样例最初因默认跳过重复连接而未实际发起保存，改为“另存新连接”后通过。已有连接表单生命周期用例中途超过其原有 15 秒限制，限定弹窗查询范围并改为单次输入事件后，保持原断言和超时不变，单项约 5 秒通过。UI 专项调试修正了虚拟下拉隐藏节点的定位；完整 UI 中间一轮因 4183 连接拒绝中断，随后顺序独占端口重跑通过 132 项。`navigation-failure-light.png` 仅是中间失败样本，不作为最终成功截图。

浏览器验收只使用内存虚构资料；本次未做 Tauri 原生客户端、完整打包、干净 Windows 安装或 PostgreSQL 真库验收。Vitest 日志中的 jsdom CSS 解析告警与实际 Chrome UI 结果分开记录，不能将预览成功作为真实数据库执行证明。

## 2026-10-17：当前修改的 Windows 完整本地打包

在此前同日交互修正完成后，按维护者要求从根目录执行 `npm run dist:unsigned`，
退出 0。版本保持清单中的 `0.1.0`，包含当前工作区未提交的修改；没有远程发布。
环境沿用下条记录的 Node 24.9.0／npm 11.6.0、Temurin 21.0.12.1、Maven 3.9.11、
Rust 1.99.1、MSVC 19.44 和 Windows SDK 10.0.26100，并加载官方 MSVC 开发环境。

完整命令重新构建 Java 引擎、前端、Java 运行时、许可清单及 release 模式 Tauri
主程序，再由 NSIS 生成安装包，并整理完整便携 ZIP。Java 默认 40 项无失败／错误、
4 项集成入口按默认配置跳过。前端有已有体积提示；ZIP 压缩将部分许可文件早于 1980 年
的时间戳映射到 ZIP 支持的起始日期，未改变文件内容，命令最终成功。

| 本次产物                                    | 大小（字节） | SHA-256                                                            |
| ------------------------------------------- | -----------: | ------------------------------------------------------------------ |
| `release/DBAligner-Setup-0.1.0-win-x64.exe` |   61,174,866 | `4aefd252d5ca2999548b3eabd012d9593597d580e0fb2b2f646851e8da92be92` |
| `release/DBAligner-0.1.0-win-x64.zip`       |   67,540,208 | `48044a71b3826967807bdd0305aaacc30741492a38edef9bbe6b9369b654f5ca` |

独立打开 ZIP 核验 1,218 个条目，主程序、引擎、MariaDB 驱动、Java 可执行文件、
驱动源码及许可等关键文件的 SHA-256 与本次源产物一致，Java legal 文件存在，
未发现本地资料、数据库、凭据或私钥路径；`release/SHA256SUMS.txt` 全部匹配，
随附 Java `--version` 正常。机器可读结果见[打包资源核验](../package-qa.json)。

清除 `DB_ALIGNER_QA_APP` 后运行 `npm run qa:desktop -w desktop`，直接从本次 ZIP
解压运行，独立临时资料目录下 10 项通过、错误 0，见[成品便携包原生报告](../package-native/native-client-ui-qa.json)
与[设计 QA](design-qa.md)。

另运行 `./scripts/mvn.ps1 test '-Dtest=MySqlIntegrationTest,PostgresIntegrationTest'
'-Ddbaligner.mysql.versions=8.4.8' '-Ddbaligner.postgresql.test=true'
'-Ddbaligner.native.smoke=true'`，2 项通过、失败／错误／跳过均为 0，包含完整 ZIP
客户端的 MySQL 8.4.8 与 PostgreSQL 17.11 真库 smoke。子进程移除 `JAVA_HOME`、
限制 PATH，验证随包 Java、受限桥接、系统凭据保护、真实连接、比较、保存、执行、
导出与恢复，以及 PostgreSQL 驱动首次准备／缓存复用。仅使用项目绑定本机的隔离实例，
结束后使用停止脚本关闭。此前三版本 MySQL 引擎回归证据仍见下条，不能把本次 8.4.8
原生 smoke 扩大解释为三版本均做了成品客户端验收。

本次为本地无更新签名构建，未生成 `.exe.sig` 或 `latest.json`；没有执行干净
Windows 安装／卸载或真实自动更新，也未提交、推送或公开发布。

## 2026-10-17：统一交互、关联刷新与历史资料删除

环境为 Windows x64、项目目录内 Node.js 24.9.0／npm 11.6.0、Temurin
21.0.12.1／Maven 3.9.11、Rust／Cargo 1.99.1。按维护者要求补齐环境：Rust 安装于
`.tools/cargo` 与 `.tools/rustup`，现有 `tauri.ps1` 自动使用它；微软 Build Tools 2022
17.14.42 安装于 `C:/BuildTools`，包含 MSVC 19.44.35229 和 Windows SDK
10.0.26100。SDK 沿用机器原有登记目录 `G:/Windows Kits/10`。安装器退出 0，无需重启；
没有安装完整 Visual Studio IDE，也未修改系统 PATH 或全局 Rust 默认工具链。

| 实际检查                                                                                                                              | 本次结果与证明范围                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                                                                                                   | 退出 0                                                                                                                     |
| `npm test`                                                                                                                            | 前端 21 文件、227 项通过；引擎默认 40 项，失败／错误 0，四个集成入口按默认配置跳过                                         |
| `npm run format:check`                                                                                                                | 退出 0；另执行修改 Java 文件的 Google Java Format 1.28.0 与 Rust 格式检查                                                  |
| `npm run build`                                                                                                                       | 前端生产构建成功；存在大于 500 kB 的已有体积提示，不代表原生构建                                                           |
| `npm run engine:build`、`npm run runtime`                                                                                             | Java 引擎打包及精简运行时生成成功；原生验收前以 `./scripts/mvn.ps1 package -DskipTests` 再生成当前引擎，测试结果见其他条目 |
| `./scripts/mvn.ps1 test '-Ddbaligner.mysql.versions=5.7.44,8.0.45,8.4.8' '-Ddbaligner.postgresql.test=true'`                          | 46 项，失败／错误／跳过均为 0；使用 `.tools` 内绑定本机的隔离 MySQL 三版本与 PostgreSQL 17.11，完成后已停止这些实例        |
| `npm run qa:ui -w desktop`                                                                                                            | 132 项，控制台错误 0，见[完整浏览器验收](../react-ui-qa.json)                                                              |
| `npm run qa:ui -w desktop -- --interaction-revisions`                                                                                 | 12 项，控制台错误 0，见[新增交互专项](../interaction-revisions-ui-qa.json)；包含记录备注和版本说明的删除确认               |
| `npm run qa:ui -w desktop -- --tree-organization`                                                                                     | 8 项，控制台错误 0，见[连接组织验收](../tree-organization-qa.json)                                                         |
| `cargo check --manifest-path desktop/src-tauri/Cargo.toml --locked`                                                                   | 退出 0，使用新 Rust 和官方 MSVC 开发环境                                                                                   |
| `cargo test --manifest-path desktop/src-tauri/Cargo.toml --locked`                                                                    | 14 项通过、0 失败、1 项默认忽略                                                                                            |
| `cargo test --manifest-path desktop/src-tauri/Cargo.toml --locked real_java_engine_uses_one_line_json_and_graceful_exit -- --ignored` | 显式运行上述默认忽略的真实 Java 通信测试，1 项通过、0 失败                                                                 |
| `../node_modules/.bin/tauri.cmd build --debug --no-bundle --config src-tauri/tauri.unsigned.conf.json`（在 `desktop` 目录）           | 本次原生调试程序构建成功，无安装包                                                                                         |
| 指定本次 `target/debug/dbaligner.exe` 后运行 `npm run qa:desktop -w desktop`                                                          | 10 项通过、错误 0；独立临时资料目录，见[原生桌面验收](../native-client-ui-qa.json)                                         |

新增引擎测试覆盖标识不匹配、非空工作区／分组、失效资源提交、恢复父子证据保护、
版本删除保留记录及档案、共享计划保留、备注不改原始档案及新导出元数据、非法／共享
档案路径、Windows junction、SQLite 提交失败恢复、重启恢复暂存目录、文件占用后的
清理提示与重试。真库回归另外验证草稿不受旧数据库范围过滤，以及备注／删除资料不写入
目标数据库。前端新增测试覆盖公共动效、减少动态效果、失效引用协调、模板缺失表、
数据库发现失败回退、过期表请求与备注请求、删除失败保留弹窗和已有备注／说明展示。

浏览器验收使用生产前端与内存虚构资料，浅色／深色及最小窗口截图见
[设计 QA](design-qa.md)。调整了取消按钮选择器与减少动态效果的验收预期；首次并行
重负载下一个复杂 UI 单测超过 15 秒，将该测试限时调整为 30 秒后完整重跑。验收期间
曾因并行重建前端短暂出现资源 404，改为先完成构建再运行验收并重跑通过。

Rust 已执行 `cargo fmt --check`。环境补齐前，原 Cargo 1.83.0 因不支持依赖所需的
`edition2024` 退出 101，离线检查因缓存缺失失败。只安装新 Rust 后，实际编译又报
`link.exe` 缺失，确认需要 C++ Build Tools。安装 MSVC／SDK 并加载官方开发环境后，
上述检查与测试全部通过。原生验收覆盖本地页面、受限桥接、离线 MySQL 驱动、减少动态
效果下的弹窗输入／关闭、分组保存删除、备注与删除命令参数边界、版本完整标识校验及
记录数量保留、浅深主题与重启持久化。原生调试程序使用项目 JDK 与当前引擎；不能把它
称为完整便携包或安装版验收。没有构建完整安装包，没有执行干净 Windows 安装、发布或推送。

## 2026-10-17：统一交互、连接凭据与版本校验

本轮包含统一动效、连接保存必填复验、固定 GitHub 入口、模板默认筛选及记录／版本
表格交互。版本号按工作区去除首尾空格后校验唯一；预览与引擎既有写锁校验一致。
新增本地 SQLite 测试覆盖重复、编辑自身、跨工作区和并发创建，没有修改引擎执行逻辑。

环境为 Windows x64、Node.js 24.9.0／npm 11.6.0、项目 Java 21 工具链；树专项浏览器
为 Chromium 155.0.8059.84。命令从仓库根目录运行，结果如下：

- `npm run typecheck`、`npm run build` 通过，Vite 仍提示大于 500 kB 的包体。
- 完整 `npm test`：前端 26 个文件、257 项通过；引擎 42 项，零失败／错误、4 项默认
  跳过，完成于 2026-10-17 23:11:05 +08:00。最终提速后另跑树展开、页面过渡和溢出
  提示三个文件的 5 项测试，全部通过；最终构建也包含类型检查。
- Rust 格式、检查及调试构建通过；宿主测试 16 项通过、1 项真实引擎生命周期入口
  默认忽略。宿主依据真实加密凭据判断，页面 hasPassword 标记不能绕过必填要求。
- 全量 `npm run qa:ui -w desktop` 本轮 132 条检查通过、错误为零，独立报告为
  [motion-default-ui-qa.json](../motion-default-ui-qa.json)。该轮在最终 60 ms 调整前完成；
  从本轮原始输出保存独立报告，避免共享报告被其他验收覆盖，不称为最终参数的全量重跑。
- 最终构建后 `npm run qa:ui -w desktop -- --motion` 浅色／深色两组通过、错误为零，见
  [motion-interaction-ui-qa.json](../motion-interaction-ui-qa.json)。初次短动效验收暴露分组
  提示结束会打断虚拟树过渡，已稳定展开数组引用并重跑通过；同时在点击前观察短暂
  忙碌状态，保留实际过渡事件检查。
- 最终 `npm run qa:tree -w desktop` 浅色／深色各 1000／5000 张表四组通过，错误为零，
  每组仅挂载 28 行；规模、实测时间和键盘等检查见 [tree-qa.json](../tree-qa.json)。
  60 ms 指 CSS 过渡时长，不是包含查询和反馈的端到端耗时。
- 本次 Tauri 调试程序通过 CLI 构建本地资源后运行 `npm run qa:desktop -w desktop`，
  13 项检查通过、错误为零。覆盖固定仓库地址、端口与真实凭据复验、密码不回显、
  已存凭据保留、版本重复拒绝、主题和重启，见
  [motion-native/native-client-ui-qa.json](../motion-native/native-client-ui-qa.json)。

预览不连接数据库，本轮没有将默认跳过的真库入口称为真库回归通过。原生检查使用
隔离资料和本次调试程序；未做完整发布构建、干净安装、升级、远程发布或 Git 提交。

## 2026-10-16：Tauri 0.1.0 GitHub 正式发布

代码提交 `da7d6a3` 已推送到 `origin/master`，新建的 `v0.1.0` 标签指向该提交。
[主分支 CI](https://github.com/zhangxiaowei6/db-aligner/actions/runs/38804684124)
与[标签发布工作流](https://github.com/zhangxiaowei6/db-aligner/actions/runs/38804718478)
均成功。标签工作流通过 Node／Java 测试、完整签名构建、MySQL 与 PostgreSQL 浏览器交互、
MySQL 5.7.44／8.0.45／8.4.8 与 PostgreSQL 17 隔离真库及打包客户端验收，并生成六个
GitHub Release 附件。云端 `SHA256SUMS.txt` 与各附件的 GitHub SHA-256 摘要一致；下载的
`latest.json` 与 `.exe.sig` 签名文本一致，版本和 Latest 下载链接正确。

| GitHub 构建产物                     | 大小（字节） | SHA-256                                                            |
| ----------------------------------- | -----------: | ------------------------------------------------------------------ |
| `DBAligner-Setup-0.1.0-win-x64.exe` |   61,160,583 | `44996bf3efeb70c370adf2e997d6c4927acb5e9e1d6a521e642ba4a08492f3bf` |
| `DBAligner-0.1.0-win-x64.zip`       |   67,522,410 | `30640551a3855e19991dc35dab41e1255abdd346147f29d9fb081e1299623780` |

[DBAligner 0.1.0](https://github.com/zhangxiaowei6/db-aligner/releases/tag/v0.1.0)
于北京时间 2026-10-16 05:05:34 公开发布，当时被 GitHub 标记为 Latest。维护者确认本地已验收；本记录没有独立的干净 Windows 安装或两个 Tauri 版本间真实自动更新证据。

完整发布过程和此前系列清理事实见[历史发布原文](../archive/legacy-client/validation.md#2026-10-16tauri-010-github-正式发布)。
