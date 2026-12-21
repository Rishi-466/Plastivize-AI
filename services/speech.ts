// Voice input for the chat: Whisper tiny (public/models/whisper-tiny, 8-bit ONNX, about 41 MB) run in the browser with
// transformers.js. Nothing is sent to a speech service. The model is downloaded the first time the microphone is used
// and kept by the service worker (vite.config.ts), so later use works offline.
import type { LanguageCode } from '../contexts/LanguageContext';

type Transcriber = (audio: Float32Array, options: Record<string, unknown>) => Promise<{ text: string } | { text: string }[]>;
let loading: Promise<Transcriber> | null = null;

/** True where the browser can record audio at all. */
export const canRecord = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export function loadTranscriber(): Promise<Transcriber> {
  loading ??= (async () => {
    await import('./runtime');
    const { pipeline } = await import('@huggingface/transformers');
    return (await pipeline('automatic-speech-recognition', 'whisper-tiny', { dtype: 'q8', device: 'wasm' })) as unknown as Transcriber;
  })();
  loading.catch(() => { loading = null; }); // a failed download can be tried again
  return loading;
}

/** Recorded audio (any format the browser recorded) as 16 kHz mono samples, what Whisper reads. */
export async function toSamples(blob: Blob): Promise<Float32Array> {
  const ctx = new AudioContext({ sampleRate: 16_000 });
  try {
    return (await ctx.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
  } finally {
    void ctx.close();
  }
}

// Whisper has no Odia; for it the model guesses the language.
const WHISPER_LANGUAGE: Partial<Record<LanguageCode, string>> = {
  en: 'en', hi: 'hi', te: 'te', ta: 'ta', bn: 'bn', mr: 'mr', gu: 'gu', kn: 'kn', ml: 'ml', pa: 'pa', as: 'as',
};

/** Whisper's words for silence or noise, which should not become a question. */
export const cleanTranscript = (text: string) =>
  text.replace(/\[(?:BLANK_AUDIO|MUSIC|NOISE|SILENCE)\]|\((?:silence|music|noise)\)/gi, '').replace(/\s+/g, ' ').trim();

export async function transcribe(audio: Blob, language: LanguageCode): Promise<string> {
  const [asr, samples] = await Promise.all([loadTranscriber(), toSamples(audio)]);
  const out = await asr(samples, { language: WHISPER_LANGUAGE[language], task: 'transcribe' });
  return cleanTranscript((Array.isArray(out) ? out[0] : out).text);
}
