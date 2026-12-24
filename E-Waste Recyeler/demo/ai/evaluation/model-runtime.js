import fs from "node:fs";
import path from "node:path";

import * as tf from "@tensorflow/tfjs";
import sharp from "sharp";

export function createIoHandler(modelPath) {
  const modelTopology = JSON.parse(fs.readFileSync(modelPath, "utf8"));
  const modelDirectory = path.dirname(modelPath);
  const weightSpecs = [];
  for (const manifestEntry of modelTopology.weightsManifest) {
    for (const weightSpec of manifestEntry.weights) {
      weightSpecs.push(weightSpec);
    }
  }

  const weights = [];
  for (const manifestEntry of modelTopology.weightsManifest) {
    for (const weightPath of manifestEntry.paths) {
      weights.push(fs.readFileSync(path.join(modelDirectory, weightPath)));
    }
  }
  const combinedWeights = Buffer.concat(weights);
  const weightData = combinedWeights.buffer.slice(
    combinedWeights.byteOffset,
    combinedWeights.byteOffset + combinedWeights.byteLength);

  return {
    load() {
      return Promise.resolve({
        modelTopology: modelTopology.modelTopology,
        weightSpecs,
        weightData
      });
    }
  };
}

export async function imageTensor(imagePath, inputSize) {
  const { data, info } = await sharp(imagePath)
    .removeAlpha()
    .resize(inputSize, inputSize, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  if (channels !== 3) {
    throw new Error(`Expected 3 channels for ${imagePath}, got ${channels}`);
  }
  return tf.tidy(() =>
    tf.tensor3d(new Uint8Array(data), [inputSize, inputSize, 3])
      .toFloat()
      .div(255)
      .expandDims(0));
}
