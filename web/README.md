# RoadWatch report dashboard

Static React/Vite viewer for the Kaggle baseline and future exported run reports. It loads `public/roadwatch-baseline.json` on startup. The checked-in file is summary-only and contains no individual detection rows. Use **Load report JSON** for a full export with `items`; annotated assets must be hosted/available separately if the report references them.

```sh
npm install
npm run dev
npm run build
```

The browser performs no model inference. Vercel hosts static files only; CUDA execution stays in Kaggle.
