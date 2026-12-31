# 桥通智能体（QTA）品牌抽象层与运行时隔离规格

## 1. 背景与目标

本仓库基于上游 `zai-org/ZCode` v4.2.0 演进（`SorataYang/qiaotong-agent`）。为便于后续持续追随上游更新并支持一键切换品牌与隔离级别，本规格定义精简版**单一品牌配置抽象层**：

- 唯一产品配置文件：`config/product.json`
- 共享派生与校验模块：`packages/shared/src/product.ts`（公开导出为 `@zcode/shared` 与 `@zcode/shared/product`）
- Node 构建脚本加载入口：`scripts/product-config.mjs`

保留上游 v4.2.0 全部核心能力（含官方插件市场与可选登录链路），不移除业务代码。

## 2. 配置契约（`config/product.json`）

```json
{
  "name": "QTA",
  "displayNameZh": "桥通智能体",
  "displayNameEn": "QTA",
  "appId": "com.qiaotong.qta",
  "customizeIdentity": true,
  "isolateUserData": true,
  "isolateProjectData": true
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `string` | 安全 ASCII 品牌标识（如 `QTA`），用于派生安装包名、协议头、Linux 可执行名与数据目录 |
| `displayNameZh` | `string` | 中文界面展示名（如 `桥通智能体`） |
| `displayNameEn` | `string` | 英文及其他语言展示名（如 `QTA`） |
| `appId` | `string` | 反向域名格式的桌面应用 ID（如 `com.qiaotong.qta`） |
| `customizeIdentity` | `boolean` | 为 `true` 时隔离 `appId`、协议头（`qta://`）、Linux `.desktop` 与右键/Finder 入口；为 `false` 时回退上游 `dev.zcode.app` / `zcode://` |
| `isolateUserData` | `boolean` | 为 `true` 时隔离用户级默认数据目录为 `~/.qta/`；为 `false` 时回退 `~/.zcode/` |
| `isolateProjectData` | `boolean` | 为 `true` 时隔离项目级目录为 `<workspace>/.qta/`；为 `false` 时回退 `<workspace>/.zcode/` |

## 3. 状态所有者与派生规则

1. **配置单一所有者**：`config/product.json` 为静态配置源；`packages/shared/src/product.ts` 为纯域模块（无 Node IO，兼容浏览器与 Node），支持 `__ZCODE_PRODUCT_CONFIG__` 与 `ZCODE_PRODUCT_CONFIG_JSON` 运行时覆盖，未注入时使用内置默认配置（与 `config/product.json` 同步）。
2. **构建脚本同步读取**：`scripts/product-config.mjs` 同步读取并校验 `config/product.json`，供 `packages/desktop/scripts/desktop-product-identity.mjs` 与 `packages/desktop/electron-builder.config.js` 在 TS 编译前直接消费。
3. **派生标识**：
   - `productKey = name.toLowerCase().replace(/\s+/g, "-")` → `qta`
   - `PRODUCT_IDENTITY_KEY = customizeIdentity ? productKey : "zcode"`
   - `PRODUCT_PROTOCOL_SCHEME = customizeIdentity ? productKey : "zcode"`
   - `PRODUCT_USER_DIRECTORY = isolateUserData ? ".${productKey}" : ".zcode"`
   - `PRODUCT_PROJECT_DIRECTORY = isolateProjectData ? ".${productKey}" : ".zcode"`
   - `getProductDisplayName(locale)`：中文返回 `displayNameZh`，其他语言返回 `displayNameEn`。
4. **刻意保留不改的底层契约**：
   - 内部 npm workspace scope `@zcode/*`
   - 环境变量名 `ZCODE_*`
   - 插件清单目录 `.zcode-plugin/plugin.json` 与官方市场 ID `zcode-plugins-official`
   - 内部 RPC/IPC 通道名与持久化 schema 字段名

## 4. 验收场景

1. `corepack pnpm architecture:check --changed` 0 违规（含 `packages/shared/src/product.ts` 模块边界合规）。
2. `corepack pnpm lint` 0 错误。
3. 全量 `typecheck`（含 `@zcode/zcode-cua`、`@zcode/session-control` 及全部 workspace `tsconfig`）通过。
4. 三个隔离开关设为 `false` 时，派生结果准确回退至上游默认（`dev.zcode.app` / `zcode` / `.zcode`）；设为 `true` 时输出 `com.qiaotong.qta` / `qta` / `.qta`。
