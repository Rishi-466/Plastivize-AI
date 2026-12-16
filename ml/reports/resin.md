# Resin classifier, test split (2026-12-16)

The test split was first scored with the 0.90 target (threshold 0.30, accuracy 0.905). The target was then raised to 0.95 from the val numbers alone; the weights, and so accuracy, F1 and the confusion table, are unchanged.

Chosen on val: C = 0.003, class_weight = balanced, threshold = 0.51.

- accuracy 0.905, macro-F1 0.911, top-2 accuracy 0.958 (n = 336)
- sure on 90.5% of photos; accuracy when sure 0.9375, when unsure 0.5938

| class | precision | recall | F1 | n |
|---|---|---|---|---|
| PET | 0.905 | 0.893 | 0.899 | 75 |
| HDPE | 0.940 | 0.959 | 0.949 | 49 |
| PVC | 0.962 | 1.000 | 0.980 | 25 |
| LDPE | 0.928 | 0.970 | 0.948 | 66 |
| PP | 0.804 | 0.837 | 0.820 | 49 |
| PS | 0.909 | 0.833 | 0.870 | 72 |

Confusion (rows = true, columns = predicted, order PET, HDPE, PVC, LDPE, PP, PS):

      67    3    0    1    3    1
       0   47    0    0    1    1
       0    0   25    0    0    0
       0    0    0   64    0    2
       3    0    0    3   41    2
       4    0    1    1    6   60
