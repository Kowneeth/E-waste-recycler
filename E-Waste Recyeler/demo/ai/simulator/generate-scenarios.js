import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const simulatorDirectory = path.dirname(fileURLToPath(import.meta.url));
const aiDirectory = path.resolve(simulatorDirectory, "..");
const registry = JSON.parse(fs.readFileSync(
  path.join(aiDirectory, "model_registry", "baseline-v1.json"),
  "utf8"));
const outputDirectory = path.join(aiDirectory, "data", "synthetic");

function documentSvg(content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224" viewBox="0 0 224 224"><rect width="224" height="224" fill="#eef2f4"/>${content}</svg>`;
}

const keyboardKeys = Array.from({ length: 4 }, (_, row) => {
  const keyCount = row === 3 ? 7 : 10;
  return Array.from({ length: keyCount }, (_, column) => {
    const x = 35 + column * 15;
    const y = 95 + row * 17;
    return `<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="#e7edf1"/>`;
  }).join("");
}).join("");

const scenarios = [
  {
    id: "scenario-01",
    scenarioType: "synthetic-flat-icon",
    object: "mobile phone",
    registryClass: "mobile",
    svg: documentSvg(
      '<rect x="76" y="28" width="72" height="168" rx="13" fill="#263544"/><rect x="84" y="45" width="56" height="127" rx="4" fill="#69b7b0"/><rect x="101" y="35" width="22" height="3" rx="1" fill="#d9e2e8"/><circle cx="112" cy="184" r="5" fill="#d9e2e8"/>')
  },
  {
    id: "scenario-02",
    scenarioType: "synthetic-flat-icon",
    object: "keyboard",
    registryClass: "keyboard",
    svg: documentSvg(
      `<path d="M25 82 Q25 72 35 72 H189 Q199 72 199 82 V156 Q199 166 189 166 H35 Q25 166 25 156Z" fill="#34495e"/>${keyboardKeys}<rect x="77" y="164" width="70" height="7" rx="3" fill="#34495e"/>`)
  },
  {
    id: "scenario-03",
    scenarioType: "synthetic-flat-icon",
    object: "computer monitor",
    registryClass: "monitor",
    svg: documentSvg(
      '<rect x="31" y="35" width="162" height="112" rx="9" fill="#273746"/><rect x="41" y="45" width="142" height="91" rx="3" fill="#79bfc0"/><path d="M101 147 H123 L130 174 H94Z" fill="#596b78"/><rect x="72" y="174" width="80" height="9" rx="4" fill="#596b78"/>')
  },
  {
    id: "scenario-04",
    scenarioType: "synthetic-flat-icon",
    object: "computer mouse",
    registryClass: "mouse",
    svg: documentSvg(
      '<path d="M112 30 C72 30 63 60 63 104 V137 C63 174 84 195 112 195 C140 195 161 174 161 137 V104 C161 60 152 30 112 30Z" fill="#3c5264"/><path d="M112 31 V92" stroke="#dbe4e9" stroke-width="4"/><rect x="106" y="48" width="12" height="25" rx="6" fill="#85c8c0"/><path d="M63 101 H112 M161 101 H112" stroke="#dbe4e9" stroke-width="2"/>')
  },
  {
    id: "scenario-05",
    scenarioType: "synthetic-flat-icon",
    object: "printer",
    registryClass: "printer",
    svg: documentSvg(
      '<path d="M66 38 H158 V91 H66Z" fill="#ffffff" stroke="#526778" stroke-width="5"/><path d="M48 91 H176 Q190 91 190 106 V155 H34 V106 Q34 91 48 91Z" fill="#40576a"/><path d="M67 133 H157 V186 H67Z" fill="#fff" stroke="#526778" stroke-width="4"/><circle cx="168" cy="108" r="7" fill="#82c7a5"/><rect x="53" y="109" width="78" height="9" rx="4" fill="#d4dfe5"/>')
  },
  {
    id: "scenario-06",
    scenarioType: "synthetic-flat-icon",
    object: "toaster (outside the supported label set)",
    registryClass: null,
    svg: documentSvg(
      '<path d="M50 88 Q50 58 80 58 H144 Q174 58 174 88 V159 H50Z" fill="#b85c4a"/><path d="M82 61 V32 H142 V61" fill="none" stroke="#586b78" stroke-width="7"/><path d="M93 35 V65 M131 35 V65" stroke="#e8c87a" stroke-width="9" stroke-linecap="round"/><rect x="70" y="111" width="84" height="9" rx="4" fill="#e8c87a"/><path d="M80 159 V178 M144 159 V178" stroke="#586b78" stroke-width="7"/>')
  }
];

export async function generateScenarios(directory = outputDirectory) {
  const registryClasses = scenarios
    .map(scenario => scenario.registryClass)
    .filter(Boolean);
  const missingClasses = registry.labels.filter(label =>
    !registryClasses.includes(label));
  if (missingClasses.length > 0) {
    throw new Error(
      `Synthetic simulator is missing model classes: ${missingClasses.join(", ")}`);
  }

  const imageDirectory = path.join(directory, "images");
  fs.mkdirSync(imageDirectory, { recursive: true });

  const generatedScenarios = [];
  for (const scenario of scenarios) {
    const image = await sharp(Buffer.from(scenario.svg))
      .png({ compressionLevel: 9 })
      .toBuffer();
    const imageName = `${scenario.id}.png`;
    fs.writeFileSync(path.join(imageDirectory, imageName), image);
    generatedScenarios.push({
      id: scenario.id,
      scenarioType: scenario.scenarioType,
      object: scenario.object,
      image: `images/${imageName}`,
      sha256: crypto.createHash("sha256").update(image).digest("hex").toUpperCase()
    });
  }

  const manifest = {
    schemaVersion: "1",
    generator: "simulator/generate-scenarios.js",
    generatorVersion: "1",
    modelVersion: registry.modelVersion,
    inputSize: registry.inputSize,
    dataType: "synthetic",
    purpose: "pipeline-smoke-only",
    accuracyEligible: false,
    notice: "Synthetic icons are not ground-truth samples and must not be used to calculate model accuracy or calibration.",
    scenarios: generatedScenarios
  };
  fs.writeFileSync(
    path.join(directory, "scenarios.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8");
  return manifest;
}

if (process.argv[1]
    && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateScenarios()
    .then(manifest => {
      console.log(
        `Generated ${manifest.scenarios.length} synthetic smoke scenarios in ${outputDirectory}`);
    })
    .catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
