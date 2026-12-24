import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as tf from "@tensorflow/tfjs";
import { createIoHandler, imageTensor } from "./model-runtime.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const aiDirectory = path.resolve(currentDirectory, "..");
const registryPath = path.join(aiDirectory, "model_registry", "baseline-v1.json");
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

function argumentValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function sha256(filePath) {
  return crypto.createHash("sha256")
    .update(fs.readFileSync(filePath))
    .digest("hex")
    .toUpperCase();
}

function confusionMatrix(labels, actual, predicted) {
  const matrix = Object.fromEntries(labels.map(label =>
    [label, Object.fromEntries(labels.map(column => [column, 0]))]));
  for (let index = 0; index < actual.length; index++) {
    matrix[actual[index]][predicted[index]]++;
  }
  return matrix;
}

async function main() {
  const manifestArgument = argumentValue("--manifest");
  if (!manifestArgument) {
    throw new Error("Missing --manifest path.");
  }
  const manifestPath = path.resolve(manifestArgument);
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Dataset manifest not found: ${manifestPath}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.modelVersion !== registry.modelVersion) {
    throw new Error("Dataset manifest modelVersion does not match the registry.");
  }
  if (manifest.dataType === "synthetic"
      || manifest.purpose === "pipeline-smoke-only") {
    throw new Error(
      "Synthetic pipeline scenarios cannot be used for accuracy evaluation.");
  }
  if (manifest.dataType !== "real-world"
      || manifest.accuracyEligible !== true) {
    throw new Error(
      "Evaluation requires an authorized real-world dataset explicitly marked accuracyEligible.");
  }
  if (typeof manifest.source !== "string"
      || !manifest.source.trim()
      || manifest.source.includes("replace-with")
      || typeof manifest.license !== "string"
      || !manifest.license.trim()
      || manifest.license.includes("replace-with")) {
    throw new Error("Dataset source and license must be documented.");
  }
  if (JSON.stringify(manifest.labels) !== JSON.stringify(registry.labels)) {
    throw new Error("Dataset labels do not match the model registry.");
  }
  if (!Array.isArray(manifest.samples) || manifest.samples.length === 0) {
    throw new Error("Dataset manifest contains no samples.");
  }

  const modelPath = path.resolve(aiDirectory, registry.modelPath);
  const model = await tf.loadLayersModel(createIoHandler(modelPath));
  const actual = [];
  const predicted = [];
  const probabilities = [];
  const failures = [];
  const predictions = [];
  let knownRejected = 0;
  let unknownRejected = 0;
  let unknownAccepted = 0;
  const manifestDirectory = path.dirname(manifestPath);

  for (const sample of manifest.samples) {
    if (sample.split !== "test") {
      continue;
    }
    const samplePath = path.resolve(manifestDirectory, sample.path);
    if (!fs.existsSync(samplePath)) {
      throw new Error(`Missing dataset sample: ${samplePath}`);
    }
    const actualHash = sha256(samplePath);
    if (actualHash !== sample.sha256.toUpperCase()) {
      throw new Error(`Hash mismatch for dataset sample: ${samplePath}`);
    }

    const input = await imageTensor(samplePath, registry.inputSize);
    const output = model.predict(input);
    const values = Array.from(await output.data());
    input.dispose();
    output.dispose();
    const bestIndex = values.indexOf(Math.max(...values));
    const topProbability = values[bestIndex];
    const modelLabel = registry.labels[bestIndex];
    const rejected = topProbability < registry.confidenceThreshold;
    const label = rejected ? "unknown" : modelLabel;
    const actualLabel = sample.unknown ? "unknown" : sample.label;
    actual.push(actualLabel);
    predicted.push(label);
    probabilities.push(values[bestIndex]);
    predictions.push({
      actual: actualLabel,
      predicted: label,
      probability: topProbability,
      correct: actualLabel === label
    });
    if (actualLabel !== label) {
      failures.push({
        path: sample.path,
        actual: actualLabel,
        predicted: label,
        probability: topProbability
      });
    }
    if (sample.unknown && rejected) {
      unknownRejected++;
    } else if (sample.unknown) {
      unknownAccepted++;
    } else if (rejected) {
      knownRejected++;
    }
  }

  if (actual.length === 0) {
    throw new Error("Dataset manifest contains no test split samples.");
  }

  const correct = actual.filter((label, index) =>
    label === predicted[index]).length;
  const evaluationLabels = [...registry.labels, "unknown"];
  const report = {
    modelVersion: registry.modelVersion,
    dataType: manifest.dataType,
    accuracyEligible: true,
    manifestVersion: manifest.manifestVersion,
    datasetVersion: manifest.datasetVersion,
    source: manifest.source,
    license: manifest.license,
    evaluatedAt: new Date().toISOString(),
    sampleCount: actual.length,
    accuracy: correct / actual.length,
    confusionMatrix: confusionMatrix(evaluationLabels, actual, predicted),
    failures,
    predictions,
    rejection: {
      threshold: registry.confidenceThreshold,
      knownRejected,
      unknownRejected,
      unknownAccepted
    },
    confidence: {
      minimum: Math.min(...probabilities),
      maximum: Math.max(...probabilities),
      mean: probabilities.reduce((sum, value) => sum + value, 0)
        / probabilities.length
    }
  };

  const outputPath = path.join(
    aiDirectory,
    "evaluation",
    "reports",
    `${registry.modelVersion}.json`);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));
  console.log(`Wrote evaluation report: ${outputPath}`);
  model.dispose();
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
