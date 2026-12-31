import { readFileSync } from "node:fs";

const PRODUCT_CONFIG_URL = new URL("../config/product.json", import.meta.url);

const WINDOWS_RESERVED_NAMES = new Set([
  "con",
  "prn",
  "aux",
  "nul",
  ...Array.from({ length: 9 }, (_, i) => `com${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `lpt${i + 1}`),
]);

/**
 * 同步读取并校验仓库根目录 `config/product.json`，供 Node 构建脚本与 electron-builder
 * 在 TypeScript 编译前直接复用同一品牌与隔离配置。
 */
export function loadProductConfigSync() {
  const raw = JSON.parse(readFileSync(PRODUCT_CONFIG_URL, "utf8"));
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("config/product.json must be a JSON object");
  }
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const displayNameZh = typeof raw.displayNameZh === "string" ? raw.displayNameZh.trim() : "";
  const displayNameEn = typeof raw.displayNameEn === "string" ? raw.displayNameEn.trim() : "";
  const appId = typeof raw.appId === "string" ? raw.appId.trim() : "";
  const key = name.toLowerCase().replace(/\s+/g, "-");

  if (
    !/^[A-Za-z0-9 -]+$/.test(name) ||
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key) ||
    key.length > 64 ||
    WINDOWS_RESERVED_NAMES.has(key)
  ) {
    throw new Error(`Invalid product.name in config/product.json: ${name}`);
  }
  if (!displayNameZh || !displayNameEn) {
    throw new Error("product.displayNameZh and product.displayNameEn must be non-empty");
  }
  if (!/^[a-zA-Z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/.test(appId) || appId.length > 100) {
    throw new Error(`Invalid product.appId in config/product.json: ${appId}`);
  }
  for (const field of ["customizeIdentity", "isolateUserData", "isolateProjectData"]) {
    if (typeof raw[field] !== "boolean") {
      throw new Error(`product.${field} in config/product.json must be a boolean`);
    }
  }

  return Object.freeze({
    name,
    displayNameZh,
    displayNameEn,
    appId,
    customizeIdentity: raw.customizeIdentity,
    isolateUserData: raw.isolateUserData,
    isolateProjectData: raw.isolateProjectData,
    key,
  });
}

export function resolveDesktopIdentityFromProductConfig(config = loadProductConfigSync()) {
  const identityKey = config.customizeIdentity ? config.key : "zcode";
  const productName = config.customizeIdentity ? config.name : "ZCode";
  const appId = config.customizeIdentity ? config.appId : "dev.zcode.app";
  const devAumid = config.customizeIdentity ? `${config.appId}.dev` : "cn.aminer.zcode";

  return Object.freeze({
    protocolScheme: identityKey,
    devAumid,
    production: Object.freeze({
      flavor: "production",
      appId,
      productName,
      linuxExecutableName: identityKey,
      linuxPackageName: identityKey,
      cuaHelperInstallVariant: null,
    }),
    preview: Object.freeze({
      flavor: "preview",
      appId: `${appId}.preview`,
      productName: `${productName} Preview`,
      linuxExecutableName: `${identityKey}-preview`,
      linuxPackageName: `${identityKey}-preview`,
      cuaHelperInstallVariant: "preview",
    }),
  });
}
