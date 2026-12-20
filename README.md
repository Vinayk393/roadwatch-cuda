# RoadWatch CUDA

RoadWatch is a reproducible road damage detection prototype and engineering case study built around the RDD2022 dataset. It records a weak but real model baseline, checks a custom CUDA preprocessing kernel against a CPU reference, and compares preprocessing paths on Kaggle Tesla T4 hardware. The public site is a static report viewer; it does not perform live inference.

## Project status

The only saved model evaluation is the **one epoch baseline** below. No improved run, per-class AP, mAP, PR curve, or image-level predictions have been supplied. The dashboard labels those items unavailable and does not invent detection examples.

| Run | Test images | Model / epochs | Precision | Recall | F1 | mAP@0.5 |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Baseline | 180 | Faster R-CNN ResNet50 FPN v2 / 1 | 22.93% | 18.95% | 20.75%* | Not measured |

Baseline details: 1,200 sampled images with seeded image-level 70/15/15 split (840 train, 180 validation, 180 test), 420 optimizer steps, mean training loss 0.29609, 374.8 seconds on one Tesla T4 (`cuda:0`). Both T4s were visible in the Kaggle runtime, but training used one. Test matching used confidence 0.45 and IoU 0.50: 47 TP, 158 FP, 201 FN. F1 is calculated from the saved TP/FP/FN counts; it was not a separately reported metric. Do not treat the model as deployment-ready.

## Preprocessing benchmark

Measured in the Kaggle notebook on a Tesla T4 using identical uint8 NHWC batches of 8 RGB images at 512×512, with float32 normalized output, 5 warmups, and 25 repeats.

| Path | Median | p90 | Throughput |
| --- | ---: | ---: | ---: |
| CPU NumPy | 5.060 ms | 5.350 ms | 1,581 img/s |
| PyTorch GPU + host-to-device | 1.784 ms | 1.842 ms | 4,483 img/s |
| CuPy RawKernel + host-to-device | 1.342 ms | 1.376 ms | 5,962 img/s |

The GPU timings include host-to-device transfer and synchronization. Device-to-host transfer is excluded because output remains on the GPU. The custom kernel matched the CPU reference with maximum absolute error `5.96e-8`. This is preprocessing-only: it is not an end-to-end detector latency measurement and does not establish a detector speedup. The benchmark used a custom kernel separately; the saved training/evaluation run uses the standard PyTorch CUDA path.

Raw result: [`results/preprocess_benchmark.json`](results/preprocess_benchmark.json). Baseline report: [`results/kaggle_run_summary.json`](results/kaggle_run_summary.json).

## Dataset and class mapping

The notebook uses the verified Kaggle input `aliabdelmenam/rdd-2022`, a YOLO-format RDD2022 export listed as CC BY-SA 4.0. See [`data/README.md`](data/README.md) for attribution and handling notes. The target mapping is YOLO IDs 0, 1, 2, and 4 to D00 longitudinal crack, D10 transverse crack, D20 alligator crack, and D40 pothole. ID 3 (“other corruption”) is excluded. The current image-level random split can place related images across partitions; route/source grouped splitting would be a stronger generalization study where metadata permits. The test set must not be used to choose thresholds or model configuration.

## Architecture

```text
RDD2022 Kaggle input
        │
        ├── Notebook: parse labels → seeded split → train/evaluate baseline
        ├── Notebook: CPU reference ↔ custom CUDA correctness + timing
        └── JSON export → React/Vite report viewer → static Vercel hosting
```

The notebook uses a Faster R-CNN ResNet50 FPN v2 baseline and contains the custom CuPy RawKernel preprocessing experiment. The React/Vite frontend loads a bundled summary report or a user-selected JSON report in the browser. Vercel serves static frontend and report assets; it does not run Kaggle, CUDA, or model inference.

## Run the notebook

1. Import [`notebooks/roadwatch_cuda_rdd2022.ipynb`](notebooks/roadwatch_cuda_rdd2022.ipynb) into Kaggle and configure GPU T4 x2.
2. Add the RDD2022 input dataset. The notebook checks visible GPUs and starts on one T4.
3. Run notebook cells in order, verify split and class counts, and download generated report artifacts from Kaggle output.
4. Do not describe a new evaluation as improved unless its saved outputs support that claim. Evaluate the held-out test set once after model and threshold selection.

The Kaggle session is user-managed and is not part of local build or deploy steps. Keep Kaggle credentials out of Git. Do not commit dataset images, weights, private footage, or credentials.

## Run the dashboard locally

Requires Node.js 20 or newer and npm.

```bash
cd web
npm install
npm run dev
```

Use **Load report JSON** to inspect a notebook export. Summary-only reports display metrics without per-image rows. Reports with an `items` array can display image-level records. The viewer cannot create ground-truth or predicted images when they are absent from the export. A severity field is a review-priority heuristic, not an engineering safety determination. GPS is displayed only when present in an uploaded report.

To create a static build, run `npm run build` from `web/`. Local build verification was unavailable in the current environment because npm is not installed. The Vercel production deployment succeeded using the `web/` root and Vite preset.

## Public links

- GitHub: [Vinayk393/roadwatch-cuda](https://github.com/Vinayk393/roadwatch-cuda)
- Demo: [roadwatch-cuda.vercel.app](https://roadwatch-cuda.vercel.app/)
- Kaggle notebook: [roadwatch-cuda-rdd2022](https://www.kaggle.com/code/vinayk007/roadwatch-cuda-rdd2022)

## Limitations and next evidence needed

- The baseline is low quality and is not suitable for dispatch or autonomous decisions.
- There is no multi-epoch improved run, mAP, class-wise performance, PR curve, or threshold selection record.
- The saved report has summary metrics only. There are no individual detections, annotated frames, or verified failure cases in the repository.
- CUDA measurements cover preprocessing only; no detector end-to-end latency breakdown was measured.
- `D00`, `D10`, `D20`, and `D40` are included; ID 3 is excluded.
- Severity is a review-priority heuristic, not a safety determination. GPS is not inferred.
