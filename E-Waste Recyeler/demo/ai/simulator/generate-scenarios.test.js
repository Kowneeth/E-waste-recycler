import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { generateScenarios } from "./generate-scenarios.js";

const simulatorDirectory = path.dirname(fileURLToPath(import.meta.url));
const aiDirectory = path.resolve(simulatorDirectory, "..");

test("synthetic scenarios are reproducible and never claim accuracy eligibility", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "ewaste-synthetic-"));
  try {
    const first = await generateScenarios(directory);
    const second = await generateScenarios(directory);
    assert.deepEqual(second, first);
    assert.equal(first.dataType, "synthetic");
    assert.equal(first.purpose, "pipeline-smoke-only");
    assert.equal(first.accuracyEligible, false);
    assert.equal("accuracy" in first, false);
    assert.equal("predictions" in first, false);

    for (const scenario of first.scenarios) {
      const imagePath = path.join(directory, scenario.image);
      const image = fs.readFileSync(imagePath);
      const metadata = await sharp(image).metadata();
      assert.equal(metadata.width, first.inputSize);
      assert.equal(metadata.height, first.inputSize);
      assert.equal(
        crypto.createHash("sha256").update(image).digest("hex").toUpperCase(),
        scenario.sha256);
    }

    const evaluation = spawnSync(
      process.execPath,
      [
        path.join(aiDirectory, "evaluation", "evaluate.js"),
        "--manifest",
        path.join(directory, "scenarios.json")
      ],
      { cwd: aiDirectory, encoding: "utf8" });
    assert.equal(evaluation.status, 1);
    assert.match(
      evaluation.stderr,
      /Synthetic pipeline scenarios cannot be used for accuracy evaluation/);

    const syntheticReportPath = path.join(directory, "synthetic-report.json");
    fs.writeFileSync(syntheticReportPath, JSON.stringify({
      modelVersion: "baseline-v1",
      dataType: "synthetic",
      accuracyEligible: false,
      predictions: [{ probability: 0.9, correct: true }]
    }));
    const calibration = spawnSync(
      process.execPath,
      [
        path.join(aiDirectory, "evaluation", "calibrate.js"),
        "--report",
        syntheticReportPath
      ],
      { cwd: aiDirectory, encoding: "utf8" });
    assert.equal(calibration.status, 1);
    assert.match(
      calibration.stderr,
      /Calibration requires a real-world evaluation report/);
  }
  finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
