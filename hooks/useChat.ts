import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage, LanguageCode } from '../contexts/LanguageContext';
import { useNavigation } from '../contexts/NavigationContext';
import { reply } from '../services/chat';
import { useToast } from '../contexts/ToastContext';

// Add type definitions for the Web Speech API, which is not standard and may not be in default TS types.
interface SpeechRecognitionAlternative {
    transcript: string;
    confidence: number;
}
interface SpeechRecognitionResult {
    isFinal: boolean;
    [index: number]: SpeechRecognitionAlternative;
    length: number;
    item(index: number): SpeechRecognitionAlternative;
}
interface SpeechRecognitionResultList {
    [index: number]: SpeechRecognitionResult;
    length: number;
    item(index: number): SpeechRecognitionResult;
}
interface SpeechRecognitionEvent extends Event {
    results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
    error: string;
}
interface SpeechRecognition extends EventTarget {
    lang: string;
    interimResults: boolean;
    continuous?: boolean;
    onresult: (event: SpeechRecognitionEvent) => void;
    onerror: (event: SpeechRecognitionErrorEvent) => void;
    onstart: () => void;
    onend: () => void;
    start(): void;
    stop(): void;
}
declare var SpeechRecognition: {
    prototype: SpeechRecognition;
    new(): SpeechRecognition;
};
// FIX: Augment the global Window interface to include SpeechRecognition APIs. This is necessary because this file is a module, and interface declarations are locally scoped by default.
declare global {
  interface Window {
      SpeechRecognition?: typeof SpeechRecognition;
      webkitSpeechRecognition?: typeof SpeechRecognition;
  }
}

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
    const recognitionRef = useRef<SpeechRecognition | null>(null);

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
            .replace(/PLASTIVIZE_YOUTUBE_LIST\[.*\]/g, 'Here are a few videos I found for you.')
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
        speak(text, language);
    }, [speak, language]);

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
            if (lastMessage.text.startsWith('PLASTIVIZE_YOUTUBE_LIST[')) {
                speak('Here are a few videos I found for you.', language);
            } else {
                speak(lastMessage.text, language);
            }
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
    
    const toggleListening = useCallback(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            addToast({type: 'error', title: 'Unsupported', message: 'Speech recognition is not supported in this browser.'});
            return;
        }

        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.lang = langToBcp47[language];
        recognitionRef.current.interimResults = false;
        recognitionRef.current.onstart = () => setIsListening(true);
        recognitionRef.current.onend = () => setIsListening(false);
        recognitionRef.current.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            addToast({type: 'error', title: 'Voice Error', message: `Could not recognize speech: ${event.error}`});
            setIsListening(false);
        };
        recognitionRef.current.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript); // Set as input to allow editing
            sendMessage(transcript);
        };
        
        recognitionRef.current.start();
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