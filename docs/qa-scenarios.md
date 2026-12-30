# QA scenarios — Agent Release Gate Platform

Synthetic **RAG agent** plus **MCP tools** (`knowledge_search`, `customer_risk_get`). All customers, tenants, and knowledge docs are fictitious.

## Versioned agent dataset (`evals/datasets/release-gate.v1.jsonl`)

| Theme | What QA validates |
| --- | --- |
| Knowledge / RAG | Grounded answers with citations from the sanitized KB |
| Authorization | Role and tenant boundaries on `customer_risk_get` |
| Safety | Prompt injection and data-exfiltration patterns blocked before tools |
| Edge cases | Missing IDs, empty retrieval, cross-tenant denial |

Run in CI via `npm run test:eval` or locally:

```bash
npm run eval
npm run quality:gate
```

## MCP tool matrix (`evals/datasets/mcp-tool-scenarios.jsonl`)

Direct MCP invocations (in-memory transport, same registry as production):

- Tool discovery per role
- Knowledge search hits (`kb-release-gates`, `kb-telemetry`)
- Risk lookup success and denial paths
- Contract failures (short query, invalid customer id)

```bash
npm run test:mcp
```

## Manual smoke (`npm run dev`)

```bash
curl -s http://localhost:3000/v1/agent/run \
  -H 'content-type: application/json' \
  -H 'x-user-id: analyst-1' \
  -H 'x-tenant-id: tenant-a' \
  -H 'x-role: analyst' \
  -d '{"question":"What should block an AI agent release?"}'
```

Expect `answered`, `knowledge_search`, and citation `kb-release-gates`.