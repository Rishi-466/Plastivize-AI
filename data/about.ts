// Numbers shown on /about. They are copied from ml/reports/metrics.json, outside.json and chat.json;
// tests/about.test.ts fails if they differ.
export const SCANNER = { train: 1556, val: 335, test: 336, accuracy: 0.9048, macroF1: 0.9112, threshold: 0.51 };
export const BASELINES = {
  majority: { accuracy: 0.2232, macroF1: 0.0608 },
  colour: { accuracy: 0.4702, macroF1: 0.4673 },
};
export const OUTSIDE = { right: '12/24' };
export const CHAT = { top1: 0.688, questions: 32, offTopic: '8/10' };
