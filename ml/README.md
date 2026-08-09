# BloodGrid CPU ML baseline

This is a real, dependency-free ridge-regression workflow for next-day component-demand forecasting. It trains on a deterministic synthetic 24-facility longitudinal dataset, uses a rolling-origin holdout, compares against a seven-day-mean baseline, writes a fingerprinted model, and exposes evaluation results to the local UI.

It proves the engineering pipeline only. It does not claim real-world or clinical validity.

```powershell
npm run ml:train
npm run ml:check
npm run ml:predict
```

Try a stressed prediction:

```powershell
python ml/predict.py --lag1 35 --lag7 26 --baseline 24 --capacity 48 --confidence 0.82 --day-of-week 3 --monsoon --shock
```

Artifacts are written to `ml/artifacts/`; the UI-readable evaluation is written to `public/ml/evaluation.json`. Delete or distrust any artifact that fails `npm run ml:check`.
