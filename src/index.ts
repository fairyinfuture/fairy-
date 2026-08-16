#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerChromeTools } from "./tools/chrome.js";
import { registerDingTalkTools } from "./tools/dingtalk.js";
import { registerFinderTools } from "./tools/finder.js";
import { registerObsidianTools } from "./tools/obsidian.js";

const server = new McpServer({
  name: "desktop-control-mcp",
  version: "0.1.0",
});

registerFinderTools(server);
registerChromeTools(server);
registerObsidianTools(server);
registerDingTalkTools(server);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("desktop-control-mcp: listening on stdio");
}

main().catch((error) => {
  console.error("desktop-control-mcp: fatal error", error);
  process.exit(1);
});
