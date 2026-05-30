import { useCallback, useEffect, useRef, useState } from 'react';
import { generateSoapFromTranscript } from '../lib/api.js';

function getSpeechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useLiveScribe() {
  const [status, setStatus] = useState('idle');
  const [duration, setDuration] = useState(0);
  const [language, setLanguage] = useState('en-IN');
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const isActiveRef = useRef(false);
  const transcriptRef = useRef('');
  const interimRef = useRef('');

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetSession = useCallback(() => {
    isActiveRef.current = false;
    stopTimer();

    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    transcriptRef.current = '';
    interimRef.current = '';
    setStatus('idle');
    setDuration(0);
    setTranscript('');
    setInterimTranscript('');
    setResult(null);
    setError(null);
  }, [stopTimer]);

  const startListening = useCallback(async () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      setError('Live speech recognition is only supported in Chrome or Edge right now.');
      setStatus('error');
      return;
    }

    transcriptRef.current = '';
    interimRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setResult(null);
    setError(null);
    setDuration(0);
    setStatus('listening');

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalChunk += `${chunk} `;
        } else {
          interimChunk = chunk;
        }
      }

      if (finalChunk) {
        transcriptRef.current = `${transcriptRef.current} ${finalChunk}`.trim();
        setTranscript(transcriptRef.current);
      }

      interimRef.current = interimChunk.trim();
      setInterimTranscript(interimRef.current);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setError('Microphone access was denied. Please allow microphone access in your browser.');
        setStatus('error');
        isActiveRef.current = false;
        stopTimer();
      }
    };

    recognition.onend = () => {
      if (isActiveRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {
          // Ignore restart errors when the browser is already restarting recognition.
        }
      }
    };

    recognitionRef.current = recognition;
    isActiveRef.current = true;
    recognition.start();

    timerRef.current = setInterval(() => {
      setDuration((value) => value + 1);
    }, 1000);
  }, [language, stopTimer]);

  const stopListening = useCallback(async () => {
    isActiveRef.current = false;
    stopTimer();

    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    const fullTranscript = `${transcriptRef.current} ${interimRef.current}`.trim();
    interimRef.current = '';
    setInterimTranscript('');

    if (fullTranscript.length < 20) {
      setError('Transcript is too short. Please speak for a few sentences before stopping.');
      setStatus('error');
      return;
    }

    transcriptRef.current = fullTranscript;
    setTranscript(fullTranscript);
    setStatus('processing');
    setError(null);

    try {
      const response = await generateSoapFromTranscript(fullTranscript);
      setResult(response);
      setStatus('done');
    } catch (err) {
      setError(err.message || 'Failed to generate SOAP note.');
      setStatus('error');
    }
  }, [stopTimer]);

  useEffect(() => () => {
    isActiveRef.current = false;
    stopTimer();

    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
  }, [stopTimer]);

  return {
    status,
    duration,
    language,
    transcript,
    interimTranscript,
    result,
    error,
    isListening: status === 'listening',
    isSupported: Boolean(getSpeechRecognition()),
    setLanguage,
    startListening,
    stopListening,
    resetSession,
  };
}
