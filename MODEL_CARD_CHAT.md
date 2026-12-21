# Model card: the eco chatbot

**What it does.** Answers questions about plastic, recycling, reuse and the app from written notes (`data/notes.ts`). It does not write new text, so it can only say what the notes say.

**How.** Simple rules handle greetings, opening a screen, recycling rules, fun facts and reuse guides. Other questions are matched to the closest of 227 example questions with all-MiniLM-L6-v2 (Apache-2.0, int8 ONNX, 22 MB, in the browser). Below a similarity of 0.425 it says it is not sure. If the model cannot load, word matching (TF-IDF) is used.

## Why not a small chat model

| Option | Result |
|---|---|
| Qwen2.5-0.5B (int8), 8 recycling questions | About 7 of 8 answers wrong or misleading by our reading, for example that foam cups and plastic bags go in the recycling bin. 2.2 to 5.8 s per answer in Node |
| Notes with word matching | Development questions: 71.9% right, 26.6% turned away (best threshold 0.7; 78.1% / 21.9% at 0.625 before the app notes) |
| Notes with MiniLM | Development questions: 98.4% right (100% before the app notes; see the warning below) |

Replies are in `ml/reports/llm_trial.json`.

## Results

| Questions | Right note first | In the first three | Off-topic refused |
|---|---|---|---|
| Development (64, plus 16 off-topic) | 98.4% | 100% | 16/16 |
| **Fresh test (32, plus 10 off-topic)** | **68.8%** | **84.4%** | **8/10** |

The development questions were used to write the examples, so only the fresh test says how it does on new wording. Rule-based routing was right on 20 of 20. After the test we added a reply for "where is my nearest recycling centre" and a hint when two notes are close; the figures above are from before that. All questions were written by the author, not collected from users.

On 21 December 2026 eleven notes about the app itself were added (offline use, your data, reporting a problem, accounts, accuracy, "Probably", limits, languages, voice, AI, author). Re-running `scripts/eval_chat.ts` then gave the same top-1 (68.8%) and refusals (8/10), and top-3 fell from 87.5% to 84.4% (one question's right note dropped out of the first three). The app questions are scored by `scripts/eval_help.ts` (`ml/reports/help.json`): 5/20 before the notes, 19/20 on the first run after, 20/20 after one added example; 6/10 on 10 questions written after tuning; 4/4 off-topic refused. The same author wrote those questions and answers.

## Limits

- About one new question in three gets the wrong note. Recycling questions about an item can get the general "empty, clean, dry" answer.
- English only. It does not know local rules, centres or collection days.
- It does not remember earlier messages.
- Voice input uses Whisper tiny (`public/models/whisper-tiny`, 8-bit ONNX) in the browser; no audio leaves the device. Its accuracy here was checked only on a few spoken English questions.
