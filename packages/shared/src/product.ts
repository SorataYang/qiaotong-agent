/**
 * 产品品牌与运行时隔离配置（单一事实来源的纯域模块，无 Node IO，兼容桌面/Web/CLI）。
 *
 * 静态源见仓库根目录 `config/product.json`。
 * 支持构建注入 `__ZCODE_PRODUCT_CONFIG__` 或进程环境变量 `ZCODE_PRODUCT_CONFIG_JSON` 覆盖；
 * 未注入时使用与 `config/product.json` 保持同步的默认配置。
 */
export interface ProductConfig {
  /** 安全 ASCII 品牌标识，用于派生安装包名、协议头、Linux 可执行名与数据目录 */
  name: string;
  /** 中文界面展示名 */
  displayNameZh: string;
  /** 英文及其他语言界面展示名 */
  displayNameEn: string;
  /** 反向域名格式的桌面应用 ID */
  appId: string;
  /** 是否隔离安装身份、外部协议头与系统入口 */
  customizeIdentity: boolean;
  /** 是否隔离用户级默认数据目录 */
  isolateUserData: boolean;
  /** 是否隔离项目级配置目录 */
  isolateProjectData: boolean;
}

declare const __ZCODE_PRODUCT_CONFIG__: ProductConfig | undefined;

/** 供 Host 向子 Agent 传递已校验的完整产品配置。 */
export const PRODUCT_CONFIG_ENV_KEY = "ZCODE_PRODUCT_CONFIG_JSON";

const ALLOWED_KEYS = [
  "name",
  "displayNameZh",
  "displayNameEn",
  "appId",
  "customizeIdentity",
  "isolateUserData",
  "isolateProjectData",
] as const;

const WINDOWS_RESERVED_NAMES = new Set([
  "con",
  "prn",
  "aux",
  "nul",
  ...Array.from({ length: 9 }, (_, i) => `com${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `lpt${i + 1}`),
]);

export const DEFAULT_PRODUCT_CONFIG: Readonly<ProductConfig> = Object.freeze({
  name: "QTA",
  displayNameZh: "桥通智能体",
  displayNameEn: "QTA",
  appId: "com.qiaotong.qta",
  customizeIdentity: true,
  isolateUserData: true,
  isolateProjectData: true,
});

export function productKey(config: Readonly<Pick<ProductConfig, "name">> = PRODUCT_CONFIG): string {
  return config.name.toLowerCase().replace(/\s+/g, "-");
}

export function parseProductConfig(value: unknown): Readonly<ProductConfig> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("product.json must be an object");
  }
  const raw = value as Record<string, unknown>;
  const allowed = new Set<string>(ALLOWED_KEYS);
  if (Object.keys(raw).some((key) => !allowed.has(key))) {
    throw new Error("product.json contains an unknown field");
  }

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const displayNameZh = typeof raw.displayNameZh === "string" ? raw.displayNameZh.trim() : "";
  const displayNameEn = typeof raw.displayNameEn === "string" ? raw.displayNameEn.trim() : "";
  const appId = typeof raw.appId === "string" ? raw.appId.trim() : "";
  const key = name.toLowerCase().replace(/\s+/g, "-");

  if (
    !/^[A-Za-z0-9 -]+$/.test(name) ||
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key) ||
    key.length > 64
  ) {
    throw new Error("product.name must produce a safe ASCII name (for example QTA)");
  }
  if (!displayNameZh) {
    throw new Error("product.displayNameZh must be a non-empty string");
  }
  if (!displayNameEn) {
    throw new Error("product.displayNameEn must be a non-empty string");
  }
  if (!/^[a-zA-Z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/.test(appId) || appId.length > 100) {
    throw new Error("product.appId must be a reverse-domain application ID");
  }
  if (WINDOWS_RESERVED_NAMES.has(key)) {
    throw new Error("product.name is reserved on Windows");
  }

  for (const field of ["customizeIdentity", "isolateUserData", "isolateProjectData"] as const) {
    if (typeof raw[field] !== "boolean") {
      throw new Error(`product.${field} must be a boolean`);
    }
  }

  return Object.freeze({
    name,
    displayNameZh,
    displayNameEn,
    appId,
    customizeIdentity: raw.customizeIdentity as boolean,
    isolateUserData: raw.isolateUserData as boolean,
    isolateProjectData: raw.isolateProjectData as boolean,
  });
}

function resolveRuntimeProductConfig(): Readonly<ProductConfig> {
  if (typeof __ZCODE_PRODUCT_CONFIG__ !== "undefined") {
    return parseProductConfig(__ZCODE_PRODUCT_CONFIG__);
  }
  if (typeof process !== "undefined" && process.env[PRODUCT_CONFIG_ENV_KEY]?.trim()) {
    return parseProductConfig(JSON.parse(process.env[PRODUCT_CONFIG_ENV_KEY]!));
  }
  return DEFAULT_PRODUCT_CONFIG;
}

export const PRODUCT_CONFIG: Readonly<ProductConfig> = resolveRuntimeProductConfig();

/** 用于安装包产物、进程名与英文标识的 ASCII 产品名 */
export const PRODUCT_NAME = PRODUCT_CONFIG.name;
export const PRODUCT_DISPLAY_NAME_ZH = PRODUCT_CONFIG.displayNameZh;
export const PRODUCT_DISPLAY_NAME_EN = PRODUCT_CONFIG.displayNameEn;

/** 按界面语言返回品牌展示名：中文返回 displayNameZh，其他语言返回 displayNameEn。 */
export function getProductDisplayName(
  locale?: string,
  config: Readonly<ProductConfig> = PRODUCT_CONFIG,
): string {
  return locale?.toLowerCase().startsWith("zh") ? config.displayNameZh : config.displayNameEn;
}

export const PRODUCT_IDENTITY_KEY = PRODUCT_CONFIG.customizeIdentity ? productKey() : "zcode";
export const PRODUCT_PROTOCOL_SCHEME = PRODUCT_CONFIG.customizeIdentity ? productKey() : "zcode";
export const PRODUCT_APP_ID = PRODUCT_CONFIG.customizeIdentity
  ? PRODUCT_CONFIG.appId
  : "dev.zcode.app";
export const PRODUCT_PREVIEW_APP_ID = `${PRODUCT_APP_ID}.preview`;
export const PRODUCT_DEV_AUMID = PRODUCT_CONFIG.customizeIdentity
  ? `${PRODUCT_CONFIG.appId}.dev`
  : "cn.aminer.zcode";

/** 用户级默认数据根目录名（例如 `.qta`；关闭 isolateUserData 时回退 `.zcode`） */
export const PRODUCT_USER_DIRECTORY = PRODUCT_CONFIG.isolateUserData
  ? `.${productKey()}`
  : ".zcode";

/** 项目级默认配置目录名（例如 `.qta`；关闭 isolateProjectData 时回退 `.zcode`） */
export const PRODUCT_PROJECT_DIRECTORY = PRODUCT_CONFIG.isolateProjectData
  ? `.${productKey()}`
  : ".zcode";
