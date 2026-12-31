# 桥通智能体（QTA）品牌重命名与运行时隔离规格

## 1. 背景与目标

本仓库由 `zai-org/ZCode` fork 而来（仓库 `SorataYang/qiaotong-agent`），需要完成本地品牌重命名与运行时隔离，使产品以 **桥通智能体**（英文简称 **QTA** / QiaoTong Agent）身份独立运行，同时保持与原版 ZCode 在同一台机器上的完全共存能力，并尽量降低后续同步上游 `upstream` 变更的合并成本。

## 2. 品牌与身份规则

| 维度 | 正式版（Production） | 预览版（Preview） |
| --- | --- | --- |
| 中文品牌名 | 桥通智能体 | 桥通智能体 Preview |
| 英文简称 | QTA | QTA Preview |
| Desktop `appId` | `com.qiaotong.qta` | `com.qiaotong.qta.preview` |
| Desktop `productName` | `QTA` | `QTA Preview` |
| Windows Dev AUMID | `com.qiaotong.qta.dev` | — |
| Linux 可执行/包名 | `qta` | `qta-preview` |
| 自定义协议头（Deep Link） | `qta://` | `qta://` |
| Linux Desktop Entry | `qta.desktop` / `x-scheme-handler/qta` | — |
| 默认数据目录 | `~/.qta/` 与 `<workspace>/.qta/` | 同左 |
| CLI 命令入口 | `qta` | — |

> 注：`productName` 使用 ASCII `QTA` 以确保 Windows NSIS、macOS `.app`/`.dmg` 与 Linux 产物文件名稳定无编码问题；所有中文界面（窗口标题、菜单、关于窗口、Web 登录页、i18n 文案）展示「桥通智能体」，英文界面展示 `QTA`。

## 3. 状态所有者与单路径约束

1. **桌面产品身份唯一所有者**：`packages/desktop/scripts/desktop-product-identity.mjs` 统一定义 `appId`、`productName`、`linuxExecutableName`、`linuxPackageName` 与 Windows AUMID，供 `electron-builder.config.js` 和主进程复用。
2. **协议头一致性**：`packages/desktop/electron-builder.config.js`、`packages/desktop/src/main/desktopDeepLinkUrl.ts`、`packages/desktop/src/main/desktopOAuthDeepLink.ts`、`packages/desktop/src/main/desktopLinuxDeepLinkRegistration.ts`、`packages/desktop/src/main/desktopFinderOpenFolderWorkflow.ts`、`packages/services/src/oauth/providers/*`、`packages/web/src/share/conversationSharePreviewClient.ts` 均使用 `qta` 协议头。
3. **数据目录一致性**：Desktop Main/Host、`@zcode/services`、`@zcode/shared`、`@zcode/zcode-server-cli` 以及 `apps/zcode-cli`（adapters / bootstrap / cli / core / debug）统一使用 `.qta` 作为默认数据根目录名，禁止 App 与 Agent 进程分叉读写不同目录。
4. **保留不改的底层契约**（保证插件生态兼容与上游可同步）：
   - 内部 workspace 包名 `@zcode/*`
   - 环境变量名 `ZCODE_*`（如 `ZCODE_DATA_BASE_DIR`、`ZCODE_ENV`、`ZCODE_BASE_URL`）
   - 插件包清单路径 `.zcode-plugin/plugin.json` 与官方市场 ID `zcode-plugins-official`
   - 内部 RPC/IPC 通道名、持久化 schema 字段名

## 4. 验收场景

1. **类型、Lint 与架构门禁**：`pnpm typecheck`、`pnpm lint`、`pnpm architecture:check --changed` 通过。
2. **品牌展示**：Desktop/Web HTML 标题、原生应用菜单、托盘提示、关于窗口、Web 登录页与中英文 i18n 文案均显示「桥通智能体」/「QTA」，不再出现用户可见的 `ZCode` 品牌字样（保留 URL、市场 ID、文件路径 `.zcode-plugin` 等技术标识）。
3. **运行时共存隔离**：
   - 应用数据、日志、凭据、SQLite 数据库、CLI 配置均落盘在 `~/.qta/` 下，不读写原版 `~/.zcode/`。
   - 桌面协议注册为 `qta://`，不劫持原版 `zcode://`。
   - `appId` 为 `com.qiaotong.qta`，与原版 `dev.zcode.app` 可并行安装。
