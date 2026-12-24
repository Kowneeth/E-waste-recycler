# Dataset and Evaluation Status

No training or evaluation dataset is present in this repository. The retained
TensorFlow.js model is therefore frozen as `baseline-v1`, but no accuracy,
precision, recall, calibration, or unknown-object rejection claim can be made.

## Required dataset manifest

Create `dataset_manifest.json` from `dataset_manifest.example.json`. The
manifest must contain:

- A stable dataset version.
- Dataset source and license.
- `dataType: "real-world"` and `accuracyEligible: true`, only after the
  source/license and held-out split have been reviewed.
- Exact sample paths and SHA-256 hashes.
- Labels matching `baseline-v1`.
- Explicit train, validation, and test splits.
- A held-out test split that is not used for threshold tuning.
- Unknown-object samples when unknown rejection is evaluated.

Do not add copyrighted or private images without a verified license and consent.

## Evaluation command

```powershell
cd .\E-Waste Recyeler\demo\ai
npm ci
npm run verify-model
npm run evaluate -- --manifest dataset/dataset_manifest.json
npm run calibrate -- --report evaluation/reports/baseline-v1.json
```

The evaluation script exits without a report if the manifest or dataset files
are missing. It never fabricates metrics.

The generated scenarios under `data/synthetic/` are deterministic flat icons
for pipeline smoke testing only. Their manifest is explicitly ineligible for
accuracy evaluation, and `npm run evaluate` and `npm run calibrate` reject
synthetic reports. Do not use these scenarios to claim accuracy, calibration,
or real-world model performance.
