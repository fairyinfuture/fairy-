# desktop-control-mcp

An MCP server that lets a **local Claude Code** instance on a Mac mini drive
macOS apps directly, so a **Claude Web** session can operate them remotely:

```
Claude Web
   |  Remote Control
   v
Local Claude Code (Mac mini)
   |  desktop-control-mcp (this server)
   v
Finder / DingTalk / Obsidian / Chrome / other apps
```

Claude Web controls the Mac mini's local Claude Code session over Remote
Control. That local Claude Code process talks to this MCP server over
stdio, and the server drives the target apps via AppleScript/`osascript`
(Finder, Chrome, DingTalk) or the filesystem (Obsidian's vault).

## Requirements

- macOS (the app-control tools shell out to `osascript`; they refuse to run
  on any other platform)
- Node.js >= 18
- Automation permission for whatever process launches this server (System
  Settings > Privacy & Security > Automation), granted the first time each
  tool is invoked
- For `dingtalk_*` tools: Accessibility permission (System Settings >
  Privacy & Security > Accessibility), since DingTalk has no AppleScript
  dictionary and is driven via System Events UI scripting instead
- For `chrome_execute_js`: "Allow JavaScript from Apple Events" enabled in
  Chrome's View > Developer menu

## Setup

```bash
npm install
npm run build
```

## Configuration

Environment variables (all optional):

| Variable             | Default                        | Purpose                                  |
| --------------------- | ------------------------------- | ----------------------------------------- |
| `OBSIDIAN_VAULT_PATH` | `~/Documents/Obsidian`          | Root folder the `obsidian_*` tools may read/write |
| `CHROME_APP_NAME`     | `Google Chrome`                 | AppleScript app name for the `chrome_*` tools |
| `DINGTALK_APP_NAME`   | `DingTalk`                      | App/process name for the `dingtalk_*` tools |

## Running

```bash
npm start
```

The server speaks MCP over stdio. Register it with the local Claude Code
instance on the Mac mini, e.g. in its MCP config:

```json
{
  "mcpServers": {
    "desktop-control": {
      "command": "node",
      "args": ["/absolute/path/to/desktop-control-mcp/dist/index.js"],
      "env": {
        "OBSIDIAN_VAULT_PATH": "/Users/you/Documents/MyVault"
      }
    }
  }
}
```

## Tools

**Finder** — `finder_reveal`, `finder_open_path`, `finder_list_directory`,
`finder_get_selection`, `finder_create_folder`, `finder_trash`

**Chrome** — `chrome_open_url`, `chrome_list_tabs`, `chrome_get_active_tab`,
`chrome_close_tab`, `chrome_execute_js`

**Obsidian** (filesystem-based, scoped to `OBSIDIAN_VAULT_PATH`) —
`obsidian_list_notes`, `obsidian_read_note`, `obsidian_write_note`,
`obsidian_append_note`, `obsidian_search_notes`, `obsidian_open_note`

**DingTalk** (best-effort UI scripting; no official AppleScript API) —
`dingtalk_activate`, `dingtalk_get_frontmost_window_title`,
`dingtalk_send_message`

## Notes on scope

This is a scaffold: each app's tool set covers the common actions (open,
list, read/write, search) rather than every possible operation. The
`dingtalk_send_message` tool in particular is fragile — it drives the UI
positionally via System Events rather than a real API, so verify results
with `dingtalk_get_frontmost_window_title` before relying on it in a chain
of automated steps. Extend `src/tools/*.ts` with more app-specific tools as
needed; each file follows the same `register*Tools(server)` pattern.
