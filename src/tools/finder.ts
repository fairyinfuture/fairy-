import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { escapeForAppleScript, runAppleScript } from "../lib/applescript.js";

function posixToHfsPath(path: string): string {
  const escaped = escapeForAppleScript(path);
  return `(POSIX file "${escaped}")`;
}

export function registerFinderTools(server: McpServer): void {
  server.tool(
    "finder_reveal",
    "Opens Finder and reveals (selects) the given file or folder path.",
    { path: z.string().describe("Absolute POSIX path to reveal, e.g. /Users/me/Documents") },
    async ({ path }) => {
      const script = `
        tell application "Finder"
          activate
          reveal ${posixToHfsPath(path)}
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: `Revealed ${path} in Finder.` }] };
    }
  );

  server.tool(
    "finder_open_path",
    "Opens a folder (or the containing folder of a file) as a new Finder window.",
    { path: z.string().describe("Absolute POSIX path to open") },
    async ({ path }) => {
      const script = `
        tell application "Finder"
          activate
          open ${posixToHfsPath(path)}
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: `Opened ${path} in Finder.` }] };
    }
  );

  server.tool(
    "finder_list_directory",
    "Lists the names of items directly inside a folder, using Finder.",
    { path: z.string().describe("Absolute POSIX path of the folder to list") },
    async ({ path }) => {
      const script = `
        tell application "Finder"
          set targetFolder to ${posixToHfsPath(path)} as alias
          set itemNames to name of every item of targetFolder
          set AppleScript's text item delimiters to linefeed
          return itemNames as text
        end tell
      `;
      const result = await runAppleScript(script);
      const items = result.split("\n").filter(Boolean);
      return { content: [{ type: "text", text: items.length ? items.join("\n") : "(empty folder)" }] };
    }
  );

  server.tool(
    "finder_get_selection",
    "Returns the POSIX paths currently selected in the frontmost Finder window.",
    {},
    async () => {
      const script = `
        tell application "Finder"
          set sel to selection as alias list
          set posixPaths to {}
          repeat with anItem in sel
            set end of posixPaths to POSIX path of anItem
          end repeat
          set AppleScript's text item delimiters to linefeed
          return posixPaths as text
        end tell
      `;
      const result = await runAppleScript(script);
      return { content: [{ type: "text", text: result || "(nothing selected)" }] };
    }
  );

  server.tool(
    "finder_create_folder",
    "Creates a new folder inside the given parent directory.",
    {
      parentPath: z.string().describe("Absolute POSIX path of the parent folder"),
      name: z.string().describe("Name of the new folder"),
    },
    async ({ parentPath, name }) => {
      const escapedName = escapeForAppleScript(name);
      const script = `
        tell application "Finder"
          make new folder at ${posixToHfsPath(parentPath)} with properties {name:"${escapedName}"}
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: `Created folder "${name}" in ${parentPath}.` }] };
    }
  );

  server.tool(
    "finder_trash",
    "Moves a file or folder to the Trash.",
    { path: z.string().describe("Absolute POSIX path of the item to trash") },
    async ({ path }) => {
      const script = `
        tell application "Finder"
          delete ${posixToHfsPath(path)}
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: `Moved ${path} to Trash.` }] };
    }
  );
}
