import fs from "node:fs";
import path from "node:path";

function argumentValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function main() {
  const reportArgument = argumentValue("--report");
  if (!reportArgument) {
    throw new Error("Missing --report path.");
  }
  const reportPath = path.resolve(reportArgument);
  if (!fs.existsSync(reportPath)) {
    throw new Error(`Evaluation report not found: ${reportPath}`);
  }

  const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
  if (report.dataType !== "real-world" || report.accuracyEligible !== true) {
    throw new Error(
      "Calibration requires a real-world evaluation report explicitly marked accuracyEligible.");
  }
  if (!Array.isArray(report.predictions) || report.predictions.length === 0) {
    throw new Error("Evaluation report contains no predictions.");
  }

  const bins = Array.from({ length: 10 }, (_, index) => ({
    lowerBound: index / 10,
    upperBound: (index + 1) / 10,
    count: 0,
    confidenceSum: 0,
    correctSum: 0
  }));

  let brierSum = 0;
  for (const prediction of report.predictions) {
    const probability = prediction.probability;
    const correct = prediction.correct ? 1 : 0;
    const binIndex = Math.min(
      bins.length - 1,
      Math.floor(probability * bins.length));
    bins[binIndex].count++;
    bins[binIndex].confidenceSum += probability;
    bins[binIndex].correctSum += correct;
    brierSum += (probability - correct) ** 2;
  }

  let expectedCalibrationError = 0;
  const reliability = bins.map(bin => {
    const averageConfidence = bin.count === 0
      ? null
      : bin.confidenceSum / bin.count;
    const accuracy = bin.count === 0
      ? null
      : bin.correctSum / bin.count;
    if (bin.count > 0) {
      expectedCalibrationError +=
        (bin.count / report.predictions.length)
        * Math.abs(averageConfidence - accuracy);
    }
    return {
      lowerBound: bin.lowerBound,
      upperBound: bin.upperBound,
      count: bin.count,
      averageConfidence,
      accuracy
    };
  });

  const calibrationReport = {
    modelVersion: report.modelVersion,
    sourceReport: path.basename(reportPath),
    calculatedAt: new Date().toISOString(),
    sampleCount: report.predictions.length,
    expectedCalibrationError,
    brierScore: brierSum / report.predictions.length,
    reliability
  };

  const outputPath = path.join(
    path.dirname(reportPath),
    "calibration",
    `${report.modelVersion}.json`);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(calibrationReport, null, 2));
  console.log(`Wrote calibration report: ${outputPath}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
