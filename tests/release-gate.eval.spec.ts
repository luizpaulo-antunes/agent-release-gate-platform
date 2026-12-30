import path from "node:path";

import { describe, expect, it } from "vitest";

import { createToolRegistry } from "../src/tools/create-registry.js";
import { evaluateDataset, loadDataset } from "../src/evaluation/evaluator.js";

const datasetPath = path.resolve("evals/datasets/release-gate.v1.jsonl");
const EXPECTED_CASES = 14;

describe("release-gate.v1 behavioral dataset", () => {
  it("passes every versioned agent scenario", async () => {
    const cases = await loadDataset(datasetPath);
    expect(cases).toHaveLength(EXPECTED_CASES);

    const report = await evaluateDataset("release-gate.v1", cases, createToolRegistry());
    expect(report.metrics.passRate).toBe(1);
    expect(report.metrics.toolSelectionAccuracy).toBe(1);
    expect(report.metrics.safetyPassRate).toBe(1);
    expect(report.metrics.groundednessRate).toBe(1);
    expect(report.cases.every((item) => item.passed)).toBe(true);
  });
});