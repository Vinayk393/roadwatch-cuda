# RoadWatch report viewer

Static React/Vite case study and JSON report viewer. The page fetches the preserved one-epoch baseline, the full validation-selected Kaggle report, and the measured preprocessing benchmark from `public/`. The example JPGs remain out of Git; extract them from the Kaggle report bundle and use **Add example JPGs** to view raw, ground-truth, and prediction layers locally in your browser. This app does not run model inference or CUDA.

```bash
npm install
npm run dev
npm run build
```

The app is deployed at [roadwatch-cuda.vercel.app](https://roadwatch-cuda.vercel.app/). Vercel hosts static files; model training and CUDA benchmarking run separately in Kaggle. Severity is a review-priority heuristic, and location is shown only when an uploaded report provides it.
