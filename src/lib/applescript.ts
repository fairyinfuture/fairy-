import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Runs an AppleScript snippet via `osascript` and returns its stdout, trimmed.
 * This is the primitive every macOS app-control tool in this project is built on.
 */
export async function runAppleScript(script: string): Promise<string> {
  if (process.platform !== "darwin") {
    throw new Error(
      "AppleScript execution requires macOS (osascript). This server must run on the Mac mini, not in the remote Claude Web environment."
    );
  }
  try {
    const { stdout } = await execFileAsync("osascript", ["-e", script]);
    return stdout.trim();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`AppleScript failed: ${message}`);
  }
}

/** Escapes a string for safe interpolation inside a double-quoted AppleScript string literal. */
export function escapeForAppleScript(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
