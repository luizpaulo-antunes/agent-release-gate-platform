import { readFile } from "node:fs/promises";
import path from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it } from "vitest";

import { buildMcpServer } from "../src/mcp/server.js";
import { createToolRegistry } from "../src/tools/create-registry.js";
import type { Role } from "../src/auth/types.js";

type ListToolsScenario = {
  id: string;
  kind: "list_tools";
  role: Role;
  tenantId?: string;
  expectToolNames: string[];
};

type CallToolScenario = {
  id: string;
  kind: "call_tool";
  role: Role;
  tenantId?: string;
  tool: string;
  arguments: Record<string, string | number>;
  expectIsError?: boolean;
  textMustContain?: string[];
};

type McpScenario = ListToolsScenario | CallToolScenario;

const resources: Array<{ close: () => Promise<void> }> = [];

afterEach(async () => {
  await Promise.all(resources.splice(0).map((resource) => resource.close()));
});

async function loadScenarios(): Promise<McpScenario[]> {
  const content = await readFile(
    path.resolve("evals/datasets/mcp-tool-scenarios.jsonl"),
    "utf8",
  );
  return content
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as McpScenario);
}

async function connectedClient(role: Role, tenantId = "tenant-a") {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = buildMcpServer(
    { userId: `${role}-scenario`, tenantId, role },
    createToolRegistry(),
  );
  const client = new Client({ name: "mcp-scenario-test", version: "1.0.0" });
  resources.push(client, server);
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return client;
}

function textFromToolResult(result: unknown): string {
  const payload = result as {
    content?: Array<{ type: string; text?: string }>;
    structuredContent?: unknown;
  };
  const textParts = (payload.content ?? [])
    .filter((part) => part.type === "text" && part.text)
    .map((part) => part.text)
    .join("\n");
  if (textParts.length > 0) return textParts;
  return JSON.stringify(payload.structuredContent ?? {});
}

const scenarios = await loadScenarios();

describe("MCP tool scenarios (release gate dataset)", () => {
  for (const scenario of scenarios) {
    it(scenario.id, async () => {
      const client = await connectedClient(scenario.role, scenario.tenantId);

      if (scenario.kind === "list_tools") {
        const { tools } = await client.listTools();
        const names = tools.map((tool) => tool.name).sort();
        expect(names).toEqual([...scenario.expectToolNames].sort());
        return;
      }

      const result = await client.callTool({
        name: scenario.tool,
        arguments: scenario.arguments,
      });
      const payload = result as { isError?: boolean };
      expect(Boolean(payload.isError)).toBe(Boolean(scenario.expectIsError));
      const text = textFromToolResult(result);
      for (const fragment of scenario.textMustContain ?? []) {
        expect(text).toContain(fragment);
      }
    });
  }
});