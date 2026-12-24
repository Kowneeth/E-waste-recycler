import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as tf from "@tensorflow/tfjs";

import { createIoHandler, imageTensor } from "../evaluation/model-runtime.js";

const simulatorDirectory = path.dirname(fileURLToPath(import.meta.url));
const aiDirectory = path.resolve(simulatorDirectory, "..");
const syntheticDirectory = path.join(aiDirectory, "data", "synthetic");
const registry = JSON.parse(fs.readFileSync(
  path.join(aiDirectory, "model_registry", "baseline-v1.json"),
  "utf8"));

function sha256(filePath) {
  return crypto.createHash("sha256")
    .update(fs.readFileSync(filePath))
    .digest("hex")
    .toUpperCase();
}

function imagePathFor(scenario) {
  if (typeof scenario.image !== "string"
      || typeof scenario.sha256 !== "string") {
    throw new Error(`Invalid image metadata for scenario ${scenario.id}`);
  }
  const imagePath = path.resolve(syntheticDirectory, scenario.image);
  const relativePath = path.relative(syntheticDirectory, imagePath);
  if (relativePath.startsWith(`..${path.sep}`)
      || relativePath === ".."
      || path.isAbsolute(relativePath)) {
    throw new Error(`Scenario image escapes synthetic data directory: ${scenario.id}`);
  }
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Missing synthetic image for scenario ${scenario.id}`);
  }
  if (sha256(imagePath) !== scenario.sha256.toUpperCase()) {
    throw new Error(`Image hash mismatch for scenario ${scenario.id}`);
  }
  return imagePath;
}

async function main() {
  const manifestPath = path.join(syntheticDirectory, "scenarios.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error("Run npm run generate:synthetic before the smoke test.");
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.dataType !== "synthetic"
      || manifest.purpose !== "pipeline-smoke-only"
      || manifest.accuracyEligible !== false) {
    throw new Error("Synthetic scenarios must remain marked smoke-test-only.");
  }
  if (manifest.modelVersion !== registry.modelVersion
      || manifest.inputSize !== registry.inputSize) {
    throw new Error("Synthetic scenario metadata does not match the model registry.");
  }
  if (!Array.isArray(manifest.scenarios) || manifest.scenarios.length === 0) {
    throw new Error("Synthetic scenario manifest contains no scenarios.");
  }

  const modelPath = path.resolve(aiDirectory, registry.modelPath);
  const model = await tf.loadLayersModel(createIoHandler(modelPath));
  try {
    for (const scenario of manifest.scenarios) {
      const input = await imageTensor(
        imagePathFor(scenario),
        registry.inputSize);
      let outputs = [];
      try {
        const prediction = model.predict(input);
        outputs = Array.isArray(prediction) ? prediction : [prediction];
        if (outputs.length !== 1) {
          throw new Error("Expected one model output tensor.");
        }
        const values = Array.from(await outputs[0].data());
        if (values.length !== registry.labels.length
            || !values.every(Number.isFinite)) {
          throw new Error(
            `Invalid model output shape or values for scenario ${scenario.id}`);
        }
      }
      finally {
        input.dispose();
        outputs.forEach(output => output.dispose());
      }
    }
  }
  finally {
    model.dispose();
  }

  console.log(
    `Passed ${manifest.scenarios.length} synthetic image smoke scenarios. No labels were compared and no evaluation report was written.`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
