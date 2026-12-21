import { describe, expect, it } from 'vitest';
import { cleanTranscript } from '../services/speech';

describe('voice input transcript', () => {
  it("drops Whisper's markers for silence and noise", () => {
    expect(cleanTranscript(' [BLANK_AUDIO] ')).toBe('');
    expect(cleanTranscript('(music)  How do I recycle  a bottle? [NOISE]')).toBe('How do I recycle a bottle?');
  });
});
