import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { OBSIDIAN_VAULT_PATH } from "../lib/config.js";

const execFileAsync = promisify(execFile);

/**
 * Obsidian has no AppleScript dictionary, so notes are read/written directly
 * on disk in the vault; `obsidian://` URIs (opened via `open`) are used only
 * to bring a note to the foreground in the app.
 */
function resolveInVault(relativePath: string): string {
  const target = resolve(OBSIDIAN_VAULT_PATH, relativePath);
  const withinVault =
    target === OBSIDIAN_VAULT_PATH || target.startsWith(OBSIDIAN_VAULT_PATH + sep);
  if (!withinVault) {
    throw new Error(`Path "${relativePath}" escapes the configured Obsidian vault.`);
  }
  return target;
}

async function listMarkdownFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listMarkdownFiles(full)));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

export function registerObsidianTools(server: McpServer): void {
  server.tool(
    "obsidian_list_notes",
    "Lists Markdown note paths (relative to the vault root) under a folder, recursively.",
    { folder: z.string().optional().describe("Vault-relative folder, defaults to the vault root") },
    async ({ folder }) => {
      const dir = resolveInVault(folder ?? ".");
      const files = await listMarkdownFiles(dir);
      const relPaths = files.map((f) => relative(OBSIDIAN_VAULT_PATH, f));
      return { content: [{ type: "text", text: relPaths.join("\n") || "(no notes found)" }] };
    }
  );

  server.tool(
    "obsidian_read_note",
    "Reads the contents of a note by its vault-relative path.",
    { path: z.string().describe("Vault-relative path, e.g. 'Projects/plan.md'") },
    async ({ path }) => {
      const target = resolveInVault(path);
      const content = await readFile(target, "utf8");
      return { content: [{ type: "text", text: content }] };
    }
  );

  server.tool(
    "obsidian_write_note",
    "Creates or overwrites a note at the given vault-relative path, creating parent folders as needed.",
    {
      path: z.string().describe("Vault-relative path, e.g. 'Projects/plan.md'"),
      content: z.string().describe("Full Markdown content to write"),
    },
    async ({ path, content }) => {
      const target = resolveInVault(path);
      await mkdir(target.slice(0, target.lastIndexOf(sep)), { recursive: true });
      await writeFile(target, content, "utf8");
      return { content: [{ type: "text", text: `Wrote ${content.length} bytes to ${path}.` }] };
    }
  );

  server.tool(
    "obsidian_append_note",
    "Appends text to an existing note (creating it if it doesn't exist yet).",
    {
      path: z.string().describe("Vault-relative path, e.g. 'Daily/2026-08-16.md'"),
      content: z.string().describe("Text to append"),
    },
    async ({ path, content }) => {
      const target = resolveInVault(path);
      await mkdir(target.slice(0, target.lastIndexOf(sep)), { recursive: true });
      let existing = "";
      try {
        existing = await readFile(target, "utf8");
      } catch {
        // note doesn't exist yet
      }
      const separator = existing && !existing.endsWith("\n") ? "\n" : "";
      await writeFile(target, existing + separator + content, "utf8");
      return { content: [{ type: "text", text: `Appended ${content.length} bytes to ${path}.` }] };
    }
  );

  server.tool(
    "obsidian_search_notes",
    "Searches all notes for a case-insensitive substring and returns matching file paths with line snippets.",
    { query: z.string().describe("Text to search for") },
    async ({ query }) => {
      const files = await listMarkdownFiles(OBSIDIAN_VAULT_PATH);
      const needle = query.toLowerCase();
      const matches: string[] = [];
      for (const file of files) {
        const content = await readFile(file, "utf8");
        const lines = content.split("\n");
        const hitLines = lines
          .map((line, i) => ({ line, i }))
          .filter(({ line }) => line.toLowerCase().includes(needle));
        if (hitLines.length > 0) {
          const relPath = relative(OBSIDIAN_VAULT_PATH, file);
          for (const { line, i } of hitLines.slice(0, 3)) {
            matches.push(`${relPath}:${i + 1}: ${line.trim()}`);
          }
        }
      }
      return { content: [{ type: "text", text: matches.join("\n") || "(no matches)" }] };
    }
  );

  server.tool(
    "obsidian_open_note",
    "Opens a note in the Obsidian app (brings it to the foreground) via the obsidian:// URI scheme.",
    {
      path: z.string().describe("Vault-relative path, e.g. 'Projects/plan.md'"),
      vaultName: z.string().describe("Name of the vault as configured in Obsidian"),
    },
    async ({ path, vaultName }) => {
      const target = resolveInVault(path);
      await stat(target); // throws if the note doesn't exist
      const uri = `obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encodeURIComponent(
        path.replace(/\.md$/, "")
      )}`;
      await execFileAsync("open", [uri]);
      return { content: [{ type: "text", text: `Opened ${path} in Obsidian.` }] };
    }
  );
}
