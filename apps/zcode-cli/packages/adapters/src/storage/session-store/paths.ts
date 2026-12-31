import { homedir } from "node:os";
import { join } from "node:path";
import { PRODUCT_USER_DIRECTORY } from "@zcode/shared";

export function getDefaultSessionDbPath(): string {
  return join(homedir(), PRODUCT_USER_DIRECTORY, "cli", "db", "db.sqlite");
}
