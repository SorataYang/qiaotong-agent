# product-config

纯域模块，负责解析与派生产品品牌身份（中英文展示名、`appId`、协议头）及用户/项目目录隔离常量。

- 配置源：`config/product.json`
- 公开入口：`packages/shared/src/product.ts`、`packages/shared/src/product/contract.ts`
- 无 Node IO 依赖，供 Desktop、Web、Services、UI 与 CLI 共同复用。
