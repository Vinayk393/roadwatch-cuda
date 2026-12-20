# RoadWatch report viewer

Static React/Vite case study and JSON report viewer. The bundled report is summary-only: it shows the recorded baseline metrics and no invented detection rows. Upload a Kaggle report with an `items` array to show per-image records. This browser app does not run model inference or CUDA.

```bash
npm install
npm run dev
npm run build
```

The app is deployed at [roadwatch-cuda.vercel.app](https://roadwatch-cuda.vercel.app/). Vercel hosts static files; model training and CUDA benchmarking run separately in Kaggle. Severity is a review-priority heuristic, and location is shown only when an uploaded report provides it.
