import { describe, expect, it } from 'vitest';
import { GREETING, LOCAL, NOT_SURE, NOTES } from '../data/notes';
import { FUN_FACTS } from '../data/facts';
import { intentOf, placeIn, reply, resinIn, retrieve, viewIn } from '../services/chat';

const answer = (id: string) => NOTES.find(n => n.id === id)!.answer;

describe('recycling assistant', () => {
  it('routes short talk, navigation, local questions, facts, rules and guides', () => {
    expect(intentOf('Hello!')).toBe('greeting');
    expect(intentOf('thanks a lot')).toBe('thanks');
    expect(viewIn('take me to the scanner')).toBe('scanner');
    expect(intentOf('where is the nearest recycling centre')).toBe('local');
    expect(intentOf('what day is my bin collected')).toBe('local');
    expect(intentOf('Give me a fun fact about plastic.')).toBe('fact');
    expect(intentOf('Can I recycle PET in London, UK?')).toBe('rules');
    expect(intentOf('how do I reuse a plastic bottle')).toBe('diy');
    expect(intentOf('what are microplastics?')).toBe('notes');
  });

  it('finds the plastic and the place in a message', () => {
    expect(resinIn('can I recycle number 5 plastic')).toBe('PP');
    expect(resinIn('what about hdpe')).toBe('HDPE');
    expect(resinIn('reuse an old milk jug')).toBe('HDPE');
    expect(placeIn('Can I recycle PP in New Delhi?')).toBe('New Delhi');
    expect(placeIn('can I recycle PP in summer')).toBeNull();
  });

  it('answers the suggestion buttons', async () => {
    expect((await reply('How do I recycle PET bottles?')).text).toContain(answer('pet'));
    expect((await reply('What are microplastics?')).text).toContain(answer('microplastics'));
    expect(Object.values(FUN_FACTS).flat().map(f => f.text)).toContain((await reply('Give me a fun fact about plastic.')).text);
  });

  it('opens screens, gives guides with a video search link, and rules with a caution', async () => {
    expect((await reply('open the dashboard')).view).toBe('dashboard');
    const diy = (await reply('DIY video for a plastic bottle')).text;
    expect(diy).toContain('1. ');
    expect(diy).toContain('https://www.youtube.com/results?search_query=');
    const rules = (await reply('Can I recycle PS in Berlin, Germany?')).text;
    expect(rules).toContain('generally not recyclable');
    expect(rules).toContain('check your local council');
  });

  it('never claims local knowledge and turns off-topic messages away', async () => {
    expect((await reply('where is the nearest recycling centre to me')).text).toBe(LOCAL);
    expect((await reply('what is the stock price of Apple')).text).toBe(NOT_SURE);
    expect((await reply('hi')).text).toBe(GREETING);
  });

  it('still works with word matching when the sentence model is unavailable', async () => {
    const [top] = await retrieve('what are microplastics', 'tfidf');
    expect(top.note.id).toBe('microplastics');
    expect(top.score).toBeGreaterThanOrEqual(top.threshold);
  });
});
