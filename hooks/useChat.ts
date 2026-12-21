import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage, LanguageCode } from '../contexts/LanguageContext';
import { useNavigation } from '../contexts/NavigationContext';
import { reply } from '../services/chat';
import { useToast } from '../contexts/ToastContext';
import { canRecord, loadTranscriber, transcribe } from '../services/speech';

export interface Message {
  sender: 'user' | 'bot';
  text: string;
}

const langToBcp47: Record<LanguageCode, string> = {
    en: 'en-US', hi: 'hi-IN', te: 'te-IN', ta: 'ta-IN', bn: 'bn-IN',
    mr: 'mr-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', or: 'or-IN',
    pa: 'pa-IN', as: 'as-IN',
};

export const useChat = (greetingMessage: string) => {
    const { language } = useLanguage();
    const { navigateTo } = useNavigation();
    const { addToast } = useToast();

    const [messages, setMessages] = useState<Message[]>([{ sender: 'bot', text: greetingMessage }]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

    const hasUserInteracted = useRef(false);
    const recorderRef = useRef<MediaRecorder | null>(null);

    useEffect(() => {
        if (!('speechSynthesis' in window)) return;

        const getAndSetVoices = () => {
            const availableVoices = window.speechSynthesis.getVoices();
            if (availableVoices.length > 0) {
                setVoices(availableVoices);
            }
        };
        
        window.speechSynthesis.addEventListener('voiceschanged', getAndSetVoices);
        getAndSetVoices();

        return () => {
            window.speechSynthesis.removeEventListener('voiceschanged', getAndSetVoices);
            window.speechSynthesis.cancel();
        };
    }, []);

    const cleanTextForSpeech = (rawText: string): string => {
        return rawText
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/https?:\/\/\S+/g, '')
            .replace(/[*_#`~>]/g, '')
            .replace(/\{[^}]+\}/g, '')
            .replace(/\n+/g, '. ')
            .replace(/\s+/g, ' ')
            .trim();
    };

    const getBestNaturalVoice = useCallback((
        allVoices: SpeechSynthesisVoice[],
        lang: LanguageCode,
        bcp47: string
    ): SpeechSynthesisVoice | null => {
        if (!allVoices || allVoices.length === 0) return null;

        const exactMatches = allVoices.filter(v => v.lang.toLowerCase() === bcp47.toLowerCase());
        const langPrefixMatches = allVoices.filter(v => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
        const candidates = exactMatches.length > 0 ? exactMatches : (langPrefixMatches.length > 0 ? langPrefixMatches : allVoices);

        const naturalKeywords = [
            'natural', 'neural', 'google', 'premium', 'enhanced', 'samantha', 'jenny', 'guy',
            'aria', 'sonia', 'serena', 'oliver', 'george', 'online', 'zira'
        ];
        const roboticKeywords = ['espeak', 'whisper', 'croak', 'klatt', 'synth'];

        let bestVoice: SpeechSynthesisVoice | null = null;
        let highestScore = -100;

        for (const voice of candidates) {
            let score = 0;
            const nameLower = voice.name.toLowerCase();

            if (voice.lang.toLowerCase() === bcp47.toLowerCase()) score += 20;
            else if (voice.lang.toLowerCase().startsWith(lang.toLowerCase())) score += 10;

            if (!voice.localService) score += 15;

            for (const kw of naturalKeywords) {
                if (nameLower.includes(kw)) {
                    score += 12;
                    break;
                }
            }

            for (const rk of roboticKeywords) {
                if (nameLower.includes(rk)) {
                    score -= 30;
                    break;
                }
            }

            if (score > highestScore) {
                highestScore = score;
                bestVoice = voice;
            }
        }

        return bestVoice || candidates[0] || null;
    }, []);

    const stopSpeaking = useCallback(() => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        setIsSpeaking(false);
    }, []);

    const speak = useCallback((text: string, lang: LanguageCode) => {
        if (!('speechSynthesis' in window) || isMuted) {
            return;
        }

        const cleaned = cleanTextForSpeech(text);
        if (!cleaned) return;

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(cleaned);
        const bcp47Lang = langToBcp47[lang];
        utterance.lang = bcp47Lang;

        const currentVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
        const bestVoice = getBestNaturalVoice(currentVoices, lang, bcp47Lang);

        if (bestVoice) {
            utterance.voice = bestVoice;
        }

        utterance.rate = 0.96;
        utterance.pitch = 1.02;
        utterance.volume = 1.0;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
    }, [voices, isMuted, getBestNaturalVoice]);

    const speakMessage = useCallback((text: string) => {
        hasUserInteracted.current = true;
        if (!('speechSynthesis' in window) || (voices.length === 0 && window.speechSynthesis.getVoices().length === 0)) {
            addToast({ type: 'error', title: 'No voice to read aloud', message: 'This browser or device has no text-to-speech voice installed, so answers can only be shown as text.' });
            return;
        }
        speak(text, language);
    }, [speak, language, addToast, voices]);

    const toggleMute = useCallback(() => {
        setIsMuted(prev => {
            const next = !prev;
            if (next) {
                stopSpeaking();
            }
            return next;
        });
    }, [stopSpeaking]);

    useEffect(() => {
        setMessages([{ sender: 'bot', text: greetingMessage }]);
    }, [language, greetingMessage]);

    useEffect(() => {
        // Only auto-speak if user has actively interacted (do not auto-speak greeting on initial load)
        if (!hasUserInteracted.current || isMuted) {
            return;
        }

        const lastMessage = messages[messages.length - 1];
        if (lastMessage && lastMessage.sender === 'bot') {
            speak(lastMessage.text, language);
        }
    }, [messages, language, speak, isMuted]);

    const sendMessage = useCallback(async (messageText: string) => {
        if (!messageText.trim()) return;

        hasUserInteracted.current = true;
        setIsLoading(true);
        const userMessage: Message = { sender: 'user', text: messageText };
        setMessages(prev => [...prev, userMessage]);
        setInput('');

        try {
            const answer = await reply(messageText);
            if (answer.view) navigateTo(answer.view);
            setMessages(prev => [...prev, { sender: 'bot', text: answer.text }]);
        } catch (error) {
            console.error("Error sending message:", error);
            const errorMessage: Message = { sender: 'bot', text: 'Sorry, I encountered an error. Please try again.' };
            setMessages(prev => [...prev, errorMessage]);
            addToast({type: 'error', title: 'Chat Error', message: 'Something went wrong. Please try again.'});
        } finally {
            setIsLoading(false);
        }
    }, [addToast, navigateTo]);
    
    // Voice input: record until the button is pressed again, then Whisper tiny turns it into text on this device.
    const toggleListening = useCallback(async () => {
        if (isListening) {
            recorderRef.current?.stop();
            return;
        }
        if (!canRecord()) {
            addToast({ type: 'error', title: 'Voice input unavailable', message: 'This browser cannot record audio. Please type your question instead.' });
            return;
        }
        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch {
            addToast({ type: 'error', title: 'Microphone blocked', message: 'Allow the microphone for this site, or type your question instead.' });
            return;
        }
        // Start fetching the speech model (about 41 MB, once) while the person speaks.
        loadTranscriber().catch(() => { /* reported when transcribing */ });
        const chunks: Blob[] = [];
        const recorder = new MediaRecorder(stream);
        recorderRef.current = recorder;
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        recorder.onstop = async () => {
            stream.getTracks().forEach(t => t.stop());
            setIsListening(false);
            setIsLoading(true);
            try {
                const text = await transcribe(new Blob(chunks, { type: recorder.mimeType }), language);
                setIsLoading(false);
                if (text) sendMessage(text);
                else addToast({ type: 'info', title: 'Nothing heard', message: 'No words were picked up. Try again a little closer to the microphone.' });
            } catch (e) {
                console.error('Voice input failed:', e);
                setIsLoading(false);
                addToast({ type: 'error', title: 'Voice input failed', message: navigator.onLine ? 'The speech model could not run. Please type your question.' : 'The first use of voice input needs the internet to download the speech model (about 41 MB).' });
            }
        };
        recorder.start();
        setIsListening(true);
    }, [isListening, language, addToast, sendMessage]);

    return {
        messages,
        input,
        setInput,
        isLoading,
        isListening,
        isSpeaking,
        isMuted,
        toggleMute,
        speakMessage,
        stopSpeaking,
        sendMessage,
        toggleListening,
    };
};