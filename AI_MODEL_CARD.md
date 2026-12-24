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

The frontend asks the model for a prediction and currently rejects a top
prediction at or below `0.85`. No unknown-class label or calibrated
unknown-object policy is implemented.

## Evaluation status

Not yet available:

- Reproducible dataset manifest.
- Held-out test set.
- Confusion matrix.
- Per-class metrics.
- Calibration or confidence threshold report.
- Unknown-object rejection evaluation.
- Reproducible retraining script.

## Limitations

- The model's training dataset and source are not available in this repository.
- No accuracy claim is made.
- The model is not evidence that an object is safe to handle.
- Recycling instructions are separate from model confidence.

## Required before model replacement

1. Establish a licensed, reproducible dataset manifest.
2. Evaluate the baseline model on a held-out test set.
3. Report per-class metrics, confusion matrix, calibration, and failure cases.
4. Define unknown-class rejection policy.
5. Version the model and label manifest.
6. Demonstrate a justified improvement before replacement.
