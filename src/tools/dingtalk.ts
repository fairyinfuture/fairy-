import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { escapeForAppleScript, runAppleScript } from "../lib/applescript.js";
import { DINGTALK_APP_NAME } from "../lib/config.js";

/**
 * DingTalk has no AppleScript dictionary, so control goes through System
 * Events UI scripting instead of `tell application "DingTalk"`. This is
 * inherently fragile: it depends on DingTalk's current window layout, and
 * "System Events" needs Accessibility permission (System Settings > Privacy
 * & Security > Accessibility) granted to whatever process runs this server.
 */

export function registerDingTalkTools(server: McpServer): void {
  server.tool(
    "dingtalk_activate",
    "Brings DingTalk to the foreground.",
    {},
    async () => {
      const script = `
        tell application "${DINGTALK_APP_NAME}"
          activate
        end tell
      `;
      await runAppleScript(script);
      return { content: [{ type: "text", text: "DingTalk activated." }] };
    }
  );

  server.tool(
    "dingtalk_get_frontmost_window_title",
    "Returns the title of DingTalk's frontmost window (useful for confirming which chat is open).",
    {},
    async () => {
      const script = `
        tell application "System Events"
          tell process "${DINGTALK_APP_NAME}"
            return name of front window
          end tell
        end tell
      `;
      const result = await runAppleScript(script);
      return { content: [{ type: "text", text: result }] };
    }
  );

  server.tool(
    "dingtalk_send_message",
    "Searches for a contact/group by name, opens the chat, and sends a message via UI scripting. " +
      "Best-effort: verify with dingtalk_get_frontmost_window_title that the right chat opened before relying on this in automation.",
    {
      contact: z.string().describe("Exact or partial name of the contact or group chat"),
      message: z.string().describe("Message text to send"),
    },
    async ({ contact, message }) => {
      const escapedContact = escapeForAppleScript(contact);
      const escapedMessage = escapeForAppleScript(message);
      const script = `
        tell application "${DINGTALK_APP_NAME}"
          activate
        end tell
        delay 0.5
        tell application "System Events"
          tell process "${DINGTALK_APP_NAME}"
            keystroke "k" using {command down}
            delay 0.3
            keystroke "${escapedContact}"
            delay 0.5
            key code 36 -- Enter: open the top search result
            delay 0.5
            keystroke "${escapedMessage}"
            delay 0.2
            key code 36 -- Enter: send the message
          end tell
        end tell
      `;
      await runAppleScript(script);
      return {
        content: [
          {
            type: "text",
            text: `Sent message to "${contact}". Confirm the target chat with dingtalk_get_frontmost_window_title.`,
          },
        ],
      };
    }
  );
}
