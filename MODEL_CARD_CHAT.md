# Model card: the eco chatbot

**What it does.** Answers questions about plastic, recycling, reuse and the app from written notes (`data/notes.ts`). It does not write new text, so it can only say what the notes say.

**How.** Simple rules handle greetings, opening a screen, recycling rules, fun facts and reuse guides. Other questions are matched to the closest of 227 example questions with all-MiniLM-L6-v2 (Apache-2.0, int8 ONNX, 22 MB, in the browser). Below a similarity of 0.425 it says it is not sure. If the model cannot load, word matching (TF-IDF) is used.

## Why not a small chat model

| Option | Result |
|---|---|
| Qwen2.5-0.5B (int8), 8 recycling questions | About 7 of 8 answers wrong or misleading by our reading, for example that foam cups and plastic bags go in the recycling bin. 2.2 to 5.8 s per answer in Node |
| Notes with word matching | Development questions: 78% right, 22% turned away |
| Notes with MiniLM | Development questions: 100% right (see the warning below) |

Replies are in `ml/reports/llm_trial.json`.

## Results

| Questions | Right note first | In the first three | Off-topic refused |
|---|---|---|---|
| Development (64, plus 16 off-topic) | 100% | 100% | 16/16 |
| **Fresh test (32, plus 10 off-topic)** | **68.8%** | **87.5%** | **8/10** |

The development questions were used to write the examples, so only the fresh test says how it does on new wording. Rule-based routing was right on 20 of 20. After the test we added a reply for "where is my nearest recycling centre" and a hint when two notes are close; the figures above are from before that. All questions were written by the author, not collected from users.

## Limits

- About one new question in three gets the wrong note. Recycling questions about an item can get the general "empty, clean, dry" answer.
- English only. It does not know local rules, centres or collection days.
- It does not remember earlier messages.
- Voice input uses the browser's speech recognition, which in some browsers sends audio to the browser's maker.
