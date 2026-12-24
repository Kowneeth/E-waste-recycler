# AI Model Card

## Status

The existing TensorFlow.js Teachable Machine model is retained as the baseline.
No model accuracy or environmental impact claim has been verified.

## Baseline model

- Export package: `@teachablemachine/image` 2.4.12.
- TensorFlow.js version: 1.7.4.
- Input size: 224 x 224.
- Model name: `tm-my-image-model`.
- Labels: `mobile`, `keyboard`, `monitor`, `mouse`, `printer`.
- Weight manifest entries: 1.
- Tensor definitions: 263.

## Baseline file hashes

- `model.json`:
  `919372FA0A9CF82200AD8B660EFB00F5ADE5A5B3C0A90D94C755B450DA9660DB`
- `metadata.json`:
  `A83110AE32C4CA76CFF3FECD34730557F73C1FB980A517AC69A5BF5D7DCF2837`
- `weights.bin`:
  `D9F8FA1E766F8F030EE996D7BDCEBDA541152D545577B34D4FE64B07649F061B`

## Current behavior

The frontend loads `model_version.json`, verifies that its labels match
`metadata.json`, and uses a legacy-provisional confidence threshold of `0.85`.
Top predictions below the threshold are displayed as `Unknown or uncertain`
and cannot be saved. This is a safe rejection policy, but it is not calibrated
against a held-out dataset.

## Evaluation status

Available:

- Frozen model registry with hashes.
- Reproducible model hash verification.
- Reproducible TensorFlow.js evaluation script.
- Reproducible calibration report tooling.
- Deterministic synthetic image scenarios for pipeline smoke tests.
- Dataset manifest template.
- Unknown-object rejection counters in the evaluation report.

Not yet available:

- Reproducible real-world evaluation dataset manifest.
- Held-out test set.
- Confusion matrix.
- Per-class metrics.
- Calibration or confidence threshold report.
- Unknown-object rejection evaluation.
- Reproducible retraining script.

## Verification performed

- `npm run verify-model` verified all three baseline file hashes and label
  agreement.
- `npm run test:synthetic` verifies reproducible synthetic scenario generation,
  PNG dimensions, and content hashes in `demo/ai/data/synthetic/`.
- `npm run smoke:synthetic` runs the baseline model on generated flat icons and
  checks image decoding and finite output shape. It writes no evaluation report
  and does not compare predictions with scenario descriptions.
- The accuracy evaluator and calibrator reject synthetic inputs/reports.
- `npm run calibrate` is available but requires a real evaluation report.
- `npm audit --audit-level=high` reported zero vulnerabilities.

## Limitations

- The model's training dataset and source are not available in this repository.
- Synthetic flat icons are not photographs or ground-truth samples and are
  ineligible for accuracy or calibration evaluation.
- No accuracy claim is made.
- The model is not evidence that an object is safe to handle.
- Recycling instructions are separate from model confidence.
- The `0.85` threshold is legacy-provisional and not calibrated.

## Required before model replacement

1. Establish a licensed, reproducible dataset manifest.
2. Evaluate the baseline model on a held-out test set.
3. Report per-class metrics, confusion matrix, calibration, and failure cases.
4. Define unknown-class rejection policy.
5. Version the model and label manifest.
6. Demonstrate a justified improvement before replacement.
