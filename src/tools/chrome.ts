import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { escapeForAppleScript, runAppleScript } from "../lib/applescript.js";
import { CHROME_APP_NAME } from "../lib/config.js";

export function registerChromeTools(server: McpServer): void {
  server.tool(
    "chrome_open_url",
    "Opens a URL in Chrome, in a new tab of the frontmost window (or a new window if none exists).",
    { url: z.string().url().describe("URL to open") },
    async ({ url }) => {
      const escaped = escapeForAppleScript(url);
      const script = `
        tell application "${CHROME_APP_NAME}"
          activate
          if (count of windows) = 0 then
            make new window
          end if
          tell window 1 to make new tab with properties {URL:"${escaped}"}
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: `Opened ${url} in Chrome.` }] };
    }
  );

  server.tool(
    "chrome_list_tabs",
    "Lists open tabs (index, title, URL) in the frontmost Chrome window.",
    {},
    async () => {
      const script = `
        tell application "${CHROME_APP_NAME}"
          set tabInfo to {}
          set tabList to tabs of window 1
          repeat with i from 1 to count of tabList
            set t to item i of tabList
            set end of tabInfo to (i as text) & "\\t" & (title of t) & "\\t" & (URL of t)
          end repeat
          set AppleScript's text item delimiters to linefeed
          return tabInfo as text
        end tell
      `;
      const result = await runAppleScript(script);
      return { content: [{ type: "text", text: result || "(no tabs open)" }] };
    }
  );

  server.tool(
    "chrome_get_active_tab",
    "Returns the title and URL of the active tab in the frontmost Chrome window.",
    {},
    async () => {
      const script = `
        tell application "${CHROME_APP_NAME}"
          set t to active tab of window 1
          return (title of t) & "\\t" & (URL of t)
        end tell
      `;
      const result = await runAppleScript(script);
      const [title, url] = result.split("\t");
      return { content: [{ type: "text", text: `Title: ${title}\nURL: ${url}` }] };
    }
  );

  server.tool(
    "chrome_close_tab",
    "Closes a tab by its 1-based index in the frontmost Chrome window.",
    { tabIndex: z.number().int().min(1).describe("1-based tab index, as returned by chrome_list_tabs") },
    async ({ tabIndex }) => {
      const script = `
        tell application "${CHROME_APP_NAME}"
          close tab ${tabIndex} of window 1
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: `Closed tab ${tabIndex}.` }] };
    }
  );

  server.tool(
    "chrome_execute_js",
    "Executes JavaScript in a Chrome tab and returns the result. Requires 'Allow JavaScript from Apple Events' enabled in Chrome's View > Developer menu.",
    {
      script: z.string().describe("JavaScript source to evaluate in the page"),
      tabIndex: z.number().int().min(1).optional().describe("1-based tab index; defaults to the active tab"),
    },
    async ({ script, tabIndex }) => {
      const escaped = escapeForAppleScript(script);
      const target = tabIndex ? `tab ${tabIndex} of window 1` : "active tab of window 1";
      const appleScript = `
        tell application "${CHROME_APP_NAME}"
          execute ${target} javascript "${escaped}"
        end tell
      `;
      const result = await runAppleScript(appleScript);
      return { content: [{ type: "text", text: result }] };
    }
  );
}
