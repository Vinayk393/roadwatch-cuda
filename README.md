# RoadWatch CUDA

RoadWatch is a road-damage detection prototype and engineering case study using the RDD2022 dataset. It keeps an early baseline alongside a validation-selected run, a measured CUDA preprocessing comparison, and a static report viewer. The public site does not run model inference.

## Model results

Both runs use the same seeded image-level subset: 1,200 images, split 840 train / 180 validation / 180 test. The first run is preserved as the baseline. The later run completed eight epochs; the checkpoint with the best validation mAP@0.50 was epoch 5. Confidence was selected on validation data, then the held-out test split was evaluated once.

| Run | Epochs / checkpoint | Test confidence | Precision | Recall | F1* | mAP@0.50 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Baseline | 1 / 1 | 0.45 | 22.93% | 18.95% | 20.75% | Not measured |
| Validation-selected | 8 / 5 | 0.80 | 32.08% | 34.27% | 33.14% | 26.22% |

The baseline counts were 47 TP, 158 FP, and 201 FN. The later run counts were 85 TP, 180 FP, and 163 FN over 180 test images. The precision and recall rows use different confidence thresholds, so they are not a same-threshold comparison. The later run trained on one Tesla T4 (`cuda:0`); two T4s were visible. Training plus per-epoch validation took about 61 minutes. This model remains a prototype, not a deployment-ready road-safety system.

Per-class test AP@0.50 for the validation-selected checkpoint:

| Class | AP@0.50 | Ground-truth objects |
| --- | ---: | ---: |
| D00 longitudinal crack | 26.57% | 121 |
| D10 transverse crack | 28.02% | 54 |
| D20 alligator crack | 31.75% | 40 |
| D40 pothole | 18.56% | 33 |

`F1` is calculated from the recorded test precision and recall; it was not separately emitted by Kaggle. AP is computed with class-aware matching at IoU 0.50 and a precision envelope. No mAP@0.50:0.95 is reported.

The full report has 265 individual predictions and six example triplets (raw, ground truth, prediction), including missed-ground-truth and false-positive cases. Four resized triplets are hosted with attribution in `web/public/examples/`; two more remain in the Kaggle bundle. The JSON report is [`results/roadwatch_report.json`](results/roadwatch_report.json); seed, split, checkpoint and threshold details are in [`results/run_metadata.json`](results/run_metadata.json). The report includes eight epoch loss and validation mAP values, which the dashboard plots. It does not include per-threshold precision-recall points, so the dashboard does not draw a PR curve.

## CUDA preprocessing benchmark

Latest measured Kaggle output: Tesla T4, batch 8, 512×512 RGB uint8, float32 normalized output, 5 warmups, 25 repeats.

| Path | Median | p90 | Throughput |
| --- | ---: | ---: | ---: |
| CPU NumPy | 5.494 ms | 5.828 ms | 1,456 img/s |
| PyTorch GPU + host-to-device | 2.394 ms | 2.443 ms | 3,342 img/s |
| CuPy RawKernel + host-to-device | 1.467 ms | 1.518 ms | 5,454 img/s |

GPU timings include host-to-device transfer and synchronization. Device-to-host transfer is excluded because results remain on-device. The custom CUDA output matched the CPU reference with maximum absolute error `5.96e-8`. These are preprocessing-only measurements; they are not end-to-end detector timings. No detector speedup is claimed. See [`results/preprocess_benchmark.json`](results/preprocess_benchmark.json).

## Dataset and labels

The notebook uses the verified Kaggle input [`aliabdelmenam/rdd-2022`](https://www.kaggle.com/datasets/aliabdelmenam/rdd-2022), a YOLO-format RDD2022 export listed as CC BY-SA 4.0. See [`data/README.md`](data/README.md) for attribution and handling notes. YOLO IDs 0, 1, 2, and 4 map to D00, D10, D20, and D40. ID 3 (“other corruption”) is excluded. The split is random at image level; related route frames may cross partitions, so generalization to new routes is not established.

## Run on Kaggle

Use [`notebooks/roadwatch_cuda_rdd2022.ipynb`](notebooks/roadwatch_cuda_rdd2022.ipynb) in Kaggle. Configure **GPU T4 x2**, attach the verified RDD2022 dataset, and run cells in order. Both GPUs are checked; training runs on one. The notebook trains for up to ten epochs with early stopping, selects a checkpoint and confidence threshold on validation, evaluates test once, and creates a report bundle. The earlier one-epoch baseline remains separately recorded above and in `results/kaggle_run_summary.json`.

The report bundle contains the full JSON, benchmark JSON, metadata, and example JPGs. The checkpoint is saved separately. Keep model weights, the full dataset, credentials, and private footage out of Git.

## Local artifact checks

Reusable report consistency checks live in [`src/roadwatch/artifacts.py`](src/roadwatch/artifacts.py), outside the notebook. Run `python3 tests/validate_report.py` to check baseline arithmetic, validation-selected report metrics, training history, hosted image paths and attribution, and benchmark copies. The Kaggle training and GPU measurement workflow remains in the notebook so it can run against Kaggle's attached dataset and GPU runtime.

## Dashboard

Requires Node.js 20 or newer and npm:

```bash
cd web
npm install
npm run dev
```

The public page loads the bundled baseline, full run report, and benchmark JSON. Four resized held-out examples are included under `web/public/examples/` in raw, ground-truth, and prediction views, so the hero viewer works on first visit. Their source, creators, and CC BY-SA 4.0 attribution are listed in [`web/public/examples/ATTRIBUTION.md`](web/public/examples/ATTRIBUTION.md). Two additional triplets remain in the Kaggle report bundle. Optional local JPG overrides stay in the browser session; unmatched names show the expected filenames. The report viewer supports text search, result-status and class filters, with 30 records per page. The visual style uses cool concrete gray, highway sign blue, and Space Grotesk headings. The viewer has no live inference. Severity is a review-priority heuristic, not an engineering safety determination. GPS is shown only if the report contains it.

Vercel hosts static assets only; Kaggle runs the GPU work. The production demo is [roadwatch-cuda.vercel.app](https://roadwatch-cuda.vercel.app/). A local Vite build could not be run in this environment because npm is absent; Vercel builds on pushes to `main`.

## Public links

- GitHub: [Vinayk393/roadwatch-cuda](https://github.com/Vinayk393/roadwatch-cuda)
- Demo: [roadwatch-cuda.vercel.app](https://roadwatch-cuda.vercel.app/)
- Kaggle notebook: [roadwatch-cuda-rdd2022](https://www.kaggle.com/code/vinayk007/roadwatch-cuda-rdd2022)
