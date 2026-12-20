# RoadWatch CUDA

A Kaggle-first road damage inspection prototype. It is intended to help a maintenance team review road imagery by detecting four common defect types, showing the associated image/frame, and generating a triage report. Severity is a configurable review priority, not an engineering assessment. This project does not infer GPS coordinates when the input does not contain them.

## Current status

The Kaggle run used GPU T4 x2 (both devices visible) and trained on `cuda:0`. On a seeded 1,200-image subset (840 train / 180 validation / 180 test), one epoch took 374.8 seconds across 420 steps, with mean training loss 0.29609. Held-out micro precision was **22.93%** and recall **18.95%** at confidence 0.45 and IoU 0.50 (TP=47, FP=158, FN=201). These are low baseline results and need improvement before making a performance or deployment claim. The custom CUDA normalization kernel separately passed a correctness check on a T4 (maximum absolute error 5.96e-8); no kernel speed benchmark has been recorded, and the measured training run used the standard PyTorch tensor path. A summary-only JSON is saved at [`results/kaggle_run_summary.json`](results/kaggle_run_summary.json); the full per-detection report was not included in the supplied output.

## Classes

RDD2022 official codes used in the notebook: `D00` longitudinal crack, `D10` transverse crack, `D20` alligator crack, and `D40` pothole. Dataset source, verified Kaggle input, attribution, and handling notes are in [`data/README.md`](data/README.md). The project uses the verified Kaggle input `aliabdelmenam/rdd-2022` (YOLO format, CC BY-SA 4.0), while also supporting official VOC XML annotations. The notebook maps YOLO IDs 0, 1, 2, and 4 to the four target types and drops ID 3 (“other corruption”).

## Run on Kaggle (GPU T4 x2)

1. Create a Kaggle Notebook and import [`notebooks/roadwatch_cuda_kaggle.ipynb`](notebooks/roadwatch_cuda_kaggle.ipynb).
2. Set **Accelerator** to **GPU T4 x2**. Add the RDD2022 files as an input dataset. Internet may be needed for installing packages and downloading the pretrained torchvision weights; follow Kaggle's current notebook settings and dataset terms.
3. Run the notebook top to bottom. The environment check lists the GPUs. The starter training/evaluation path uses one GPU (`cuda:0`) for predictable memory use; it does not claim that the second T4 is being used. The custom CuPy kernel runs on the selected NVIDIA GPU.
4. Review the printed split and class counts. If annotations are not detected, fix the dataset input path/format before training.
5. The notebook saves `roadwatch_report.json` and annotated prediction images under `/kaggle/working/roadwatch-output/`. Download the JSON and load it in the dashboard.

Kaggle GPU sessions are temporary and quota-limited. Save notebook versions and download outputs. Do not put Kaggle credentials in this repo. Do not describe the project as multi-GPU until a separate multi-GPU implementation has been added and benchmarked.

## Local dashboard

Requires Node.js 20 or newer.

```bash
cd web
npm install
npm run dev
```

Open the local Vite URL, then use **Load report JSON** to view a report exported by the notebook. The dashboard also includes a clearly marked illustrative preview; it is not a model prediction or benchmark. Build with `npm run build`.

## Vercel

The `web/` directory is a static Vite app and can be deployed as a Vercel frontend. It displays uploaded/precomputed notebook reports; it does not host the Kaggle GPU or run CUDA inference. No deployment has been performed. Deploy only after connecting the intended Vercel project and choosing visibility.

## GitHub

Use a repository owned by the intended account, then commit the notebook, source, and dashboard. Keep datasets, model weights, generated videos, secrets, and private footage out of Git. The currently connected GitHub account is not assumed to be the intended `vinayk393` account.

## CUDA and benchmark method

The notebook contains a CuPy `RawKernel` that converts a batch of uint8 NHWC images to normalized float32 NCHW values. Its CUDA output was verified against a NumPy CPU reference on a T4. The kernel has not yet been speed-benchmarked against the CPU path, so no CUDA speedup is claimed. It evaluates micro precision and recall at IoU 0.50 on the held-out 15% test split using class-aware greedy matching, then records a small single-image GPU inference timing. Timings depend on the assigned hardware, batch shape, data transfers, and Kaggle environment; only actual notebook output should be used in a resume claim.

## Limitations

- This is a prototype, not a road-condition certification system.
- The first run used one epoch and a 1,200-image subset; the low held-out precision and recall are not sufficient for a deployment claim. Report the exact subset, split, epochs, threshold, and hardware with any metrics.
- A random image-level split can overstate generalization when nearby frames are similar. For a stronger study, split by route/country/source where metadata allows and state the split method.
- The severity score is a configurable heuristic derived from model confidence and damage category. It is for review ordering only.
- Public demo reports should use permitted images or your own footage, with location metadata removed unless explicitly intended.

## Verified baseline and benchmark status

The saved first Kaggle run is available in `results/kaggle_run_summary.json` and is loaded by the dashboard as a **summary-only report**. It records a 1,200-image seeded 70/15/15 split (840/180/180), one epoch / 420 steps, mean training loss 0.29609, and Tesla T4 results at confidence 0.45 and IoU 0.50: TP=47, FP=158, FN=201, precision=22.93%, recall=18.95%. This is a weak baseline, not deployment-ready performance. The custom RawKernel passed a CPU-reference check (maximum absolute error 5.96e-8); no timing result is available, so no speedup is claimed.

A preprocessing benchmark cell is included in the supplied Kaggle notebook, but it has not produced verified timings. The dashboard deliberately shows no fake per-image detections for the summary-only report. Detailed report JSON and annotated examples can be loaded when downloaded from a completed Kaggle run.

## Local checks and publishing

The dashboard is a Vite static app under `web/`; dependencies must be installed before running `npm run build`. No successful local build or deployment is currently recorded. Git publishing is pending reconnection of the GitHub integration as `vinayk393`; do not push under a different account. Vercel should host only static report viewing and saved files, never CUDA inference.

### Measured preprocessing benchmark (Kaggle T4)

The short benchmark output observed in the RoadWatch Kaggle notebook used batch size 8, 512×512 RGB uint8 images, float32 output, 5 warmups and 25 repeats. CPU NumPy median/p90 was 5.060/5.350 ms; PyTorch GPU was 1.784/1.842 ms; custom CUDA was 1.342/1.376 ms. Both GPU paths include host-to-device transfer and synchronization; output remained on-device, so device-to-host transfer was excluded. See [`results/preprocess_benchmark.json`](results/preprocess_benchmark.json). This is a preprocessing-only result and does not establish end-to-end inference acceleration.
