import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const aiDirectory = path.resolve(currentDirectory, "..");
const registryPath = path.join(aiDirectory, "model_registry", "baseline-v1.json");
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

function sha256(filePath) {
  return crypto.createHash("sha256")
    .update(fs.readFileSync(filePath))
    .digest("hex")
    .toUpperCase();
}

for (const [fileName, expectedHash] of Object.entries(registry.sha256)) {
  const filePath = path.resolve(aiDirectory, registry[
    fileName === "model.json"
      ? "modelPath"
      : fileName === "metadata.json"
        ? "metadataPath"
        : "weightsPath"
  ]);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing model file: ${filePath}`);
  }
  const actualHash = sha256(filePath);
  if (actualHash !== expectedHash) {
    throw new Error(
      `Hash mismatch for ${fileName}: expected ${expectedHash}, got ${actualHash}`);
  }
}

const metadata = JSON.parse(fs.readFileSync(
  path.resolve(aiDirectory, registry.metadataPath),
  "utf8"));
if (JSON.stringify(metadata.labels) !== JSON.stringify(registry.labels)) {
  throw new Error("Metadata labels do not match the model registry.");
}

console.log(`Verified ${registry.modelVersion}: ${registry.labels.join(", ")}`);
