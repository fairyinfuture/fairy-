import { homedir } from "node:os";
import { resolve } from "node:path";

/** Path to the Obsidian vault this server is allowed to read/write. */
export const OBSIDIAN_VAULT_PATH = resolve(
  process.env.OBSIDIAN_VAULT_PATH ?? resolve(homedir(), "Documents", "Obsidian")
);

/** Chrome AppleScript app name (Google Chrome vs Chrome Canary, etc). */
export const CHROME_APP_NAME = process.env.CHROME_APP_NAME ?? "Google Chrome";

/** DingTalk AppleScript/System Events app name. */
export const DINGTALK_APP_NAME = process.env.DINGTALK_APP_NAME ?? "DingTalk";
