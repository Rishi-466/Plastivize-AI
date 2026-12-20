// The numbers on /about and in the README must be the ones in the evaluation reports.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SCANNER, BASELINES, OUTSIDE, CHAT } from '../data/about';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const report = (name: string) => JSON.parse(read(`ml/reports/${name}`));
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

describe('/about numbers match ml/reports', () => {
  const m = report('metrics.json');
  it('scanner and baselines (metrics.json)', () => {
    expect([SCANNER.train, SCANNER.val, SCANNER.test]).toEqual([m.n.train, m.n.val, m.n.test]);
    expect(SCANNER).toMatchObject({ accuracy: m.model.accuracy, macroF1: m.model.macro_f1, threshold: m.model.threshold });
    expect(BASELINES.majority).toEqual({ accuracy: m.baselines.majority_class.accuracy, macroF1: m.baselines.majority_class.macro_f1 });
    expect(BASELINES.colour).toEqual({ accuracy: m.baselines.colour_histogram_logreg.accuracy, macroF1: m.baselines.colour_histogram_logreg.macro_f1 });
    expect(m.model.macro_f1).toBeGreaterThan(m.baselines.colour_histogram_logreg.macro_f1);
  });
  it('the deployed head is the one that was scored', () => {
    const head = JSON.parse(read('public/models/resin-head.json'));
    expect(head.threshold).toBe(m.model.threshold);
    expect(report('resin.json').test.accuracy).toBe(m.model.accuracy);
  });
  it('outside photos and chat', () => {
    expect(OUTSIDE.right).toBe(report('outside.json').summary.right);
    const c = report('chat.json');
    expect(CHAT).toEqual({ top1: c.test.top1, questions: c.questions.test, offTopic: c.test.off_topic_turned_away });
  });
  it('the README quotes the same numbers', () => {
    const readme = read('readme.md');
    expect(readme).toContain(`${pct(m.model.accuracy)} right, macro-F1 ${m.model.macro_f1.toFixed(3)}`);
    expect(readme).toContain(`${pct(m.baselines.colour_histogram_logreg.accuracy)} right, macro-F1 ${m.baselines.colour_histogram_logreg.macro_f1.toFixed(3)}`);
    expect(readme).toContain(`${pct(m.baselines.majority_class.accuracy)} right, macro-F1 ${m.baselines.majority_class.macro_f1.toFixed(3)}`);
    expect(readme).toContain(`**${OUTSIDE.right.replace('/', ' of ')} right**`);
  });
});
