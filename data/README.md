# Dataset instructions

The notebook supports the official Pascal VOC release and a verified Kaggle mirror. In the active Kaggle notebook, `aliabdelmenam/rdd-2022` was verified as an 11 GB Kaggle dataset with a YOLO images/labels layout and a CC BY-SA 4.0 license. Add it using Kaggle's **Add Input** control. The notebook maps the four target RDD classes from YOLO class IDs 0, 1, 2, and 4, and excludes class 3 (“other corruption”). The loader also supports official VOC XML. The Kaggle mirror is documented here so the notebook does not depend on an unverified slug.

Verified Kaggle dataset: https://www.kaggle.com/datasets/aliabdelmenam/rdd-2022

Official challenge data page: https://crddc2022.sekilab.global/data/
RDD2022 paper: https://arxiv.org/abs/2209.08538

The four detection labels used here are the official damage codes:

- `D00` — longitudinal crack
- `D10` — transverse crack
- `D20` — alligator crack
- `D40` — pothole

RDD2022 has country-specific portions and the available annotations/splits can differ by release. The notebook reports what it finds and skips unknown labels rather than silently mapping them. The verified Kaggle mirror lists CC BY-SA 4.0. Preserve attribution and share-alike terms for redistributed adaptations. Review the dataset terms on the source before redistribution. Do not commit the dataset, annotation archives, or private road footage to this repository.
