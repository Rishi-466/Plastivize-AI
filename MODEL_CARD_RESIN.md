# Model card: plastic type from a photo

**What it does.** Suggests which of six plastic types (PET, HDPE, PVC, LDPE, PP, PS) an item in a photo is made of. The app shows the result as "Probably ..." and asks the person to check the number in the recycling triangle.

**How.** DINOv2-small (Meta, Apache-2.0; int8 ONNX, 23 MB) turns the photo into 768 numbers (class token plus the mean of the patches). A logistic regression trained here (`public/models/resin-head.json`, 48 KB) picks the type. Both run in the browser.

**Training.** PlasticWaste-DB, 1,556 training photos (see [DATASET.md](DATASET.md)). C = 0.003 and balanced class weights were chosen by macro-F1 on 335 validation photos (0.904).

**Asking the person.** Below a confidence of 0.51 the app does not answer and shows two likely types instead. This is the lowest value at which validation answers were right at least 95% of the time.

## Results on the test photos (336, same source as training)

| | |
|---|---|
| Accuracy | 90.5% |
| Macro-F1 | 0.911 |
| Right type in the first two | 95.8% |
| Photos answered without asking | 90.5% |
| Accuracy on those | 93.8% |

Baselines on the same 336 photos (`ml/reports/metrics.json`): always answering the most common training type (PET) gets 22.3% (macro-F1 0.061); logistic regression on 8x8x8 colour histograms, without the pretrained encoder, gets 47.0% (macro-F1 0.467).

| Type | Precision | Recall | F1 | Photos |
|---|---|---|---|---|
| PET | 0.905 | 0.893 | 0.899 | 75 |
| HDPE | 0.940 | 0.959 | 0.949 | 49 |
| PVC | 0.962 | 1.000 | 0.980 | 25 |
| LDPE | 0.928 | 0.970 | 0.948 | 66 |
| PP | 0.804 | 0.837 | 0.820 | 49 |
| PS | 0.909 | 0.833 | 0.870 | 72 |

The test photos were first scored with a 90% target, which gave a threshold of 0.30, so the app would almost never have asked. The target was then raised to 95% from the validation numbers. The trained weights did not change, so accuracy, F1 and the table above are the same in both runs.

## Results on unrelated photos: much lower

On 24 Wikimedia Commons photos it was right on **12 of 24**, and on 11 of the 16 it was sure about. By type: PET 6/7, HDPE 3/5, PS 3/5, LDPE 0/4, PP 0/3. The sample is small, but the drop is clear: the 90.5% applies to photos like the training set, not to any photo. See `ml/reports/outside.json`.

## Limits

- A photo cannot show what an item is made of. Two bottles that look alike can be different plastics. The number on the item decides.
- PVC's perfect recall comes from 25 photos from one source.
- It always picks a plastic, even for a photo of something else, and it has no type 7.
- Not for industrial sorting.

## Retraining

`ml/.venv/bin/python ml/train.py --feedback plastivize-scan-feedback.json`. Look at the labels first: nobody checks what people enter.
