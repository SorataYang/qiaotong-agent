import {
  DEFAULT_PRODUCT_CONFIG,
  getProductDisplayName,
  parseProductConfig,
  productKey,
} from "./contract.js";

export function describeProductIdentityExample(locale: string): {
  key: string;
  displayName: string;
} {
  const config = parseProductConfig(DEFAULT_PRODUCT_CONFIG);
  return {
    key: productKey(config),
    displayName: getProductDisplayName(locale, config),
  };
}
