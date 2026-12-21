import { describe, expect, it } from 'vitest';
import { NOT_SURE, NOTES } from '../data/notes';
import { reply } from '../services/chat';
import { HELP_OFF, HELP_Q } from '../scripts/help_questions';

const noteOf = (text: string) => (text === NOT_SURE ? 'not-sure' : NOTES.find(n => text.startsWith(n.answer))?.id);

describe('help about the app (chat)', () => {
  it('answers the 20 app questions with the right note', async () => {
    const wrong = [];
    for (const [q, want] of HELP_Q) { const got = noteOf((await reply(q)).text); if (got !== want) wrong.push(`${q}: ${got}`); }
    expect(wrong).toEqual([]);
  });
  it('turns away questions that are not about plastic or the app, and offers a way to report a problem', async () => {
    for (const q of HELP_OFF) expect((await reply(q)).text).toBe(NOT_SURE);
    expect(NOT_SURE).toContain('(https://github.com/nikshith-nooka/Plastivize-AI/issues/new)');
  });
});
