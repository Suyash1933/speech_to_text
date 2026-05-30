import { useState, useCallback } from 'react';
import { transcribeWithGemini, transcribeWithSarvam, summarizeConversation } from '../lib/api.js';
import { computeScores } from '../lib/scoring.js';

// Parse Gemini's bilingual output into sections
function parseGeminiSections(text) {
  const sections = { original: '', hindi: '', english: '' };
  let current = 'original';

  for (const line of text.split('\n')) {
    if (line.includes('ORIGINAL TRANSCRIPT') || line.includes('=== ORIGINAL')) {
      current = 'original';
      continue;
    } else if (line.includes('HINDI VERSION') || line.includes('हिंदी')) {
      current = 'hindi';
      continue;
    } else if (line.includes('ENGLISH VERSION')) {
      current = 'english';
      continue;
    }
    if (line.startsWith('===')) continue;
    sections[current] += (sections[current] ? '\n' : '') + line;
  }

  return sections;
}

// Parse "Doctor: text\nPatient: text" into structured turns
function parseDiarizedTranscript(text) {
  const lines = text.split('\n').filter(Boolean);
  const turns = [];
  for (const line of lines) {
    const match = line.match(/^(Doctor|Patient|डॉक्टर|मरीज़?)\s*:\s*(.+)/i);
    if (match) {
      const role = (match[1].toLowerCase() === 'doctor' || match[1] === 'डॉक्टर') ? 'doctor' : 'patient';
      turns.push({ role, text: match[2].trim() });
    } else if (turns.length > 0) {
      turns[turns.length - 1].text += ' ' + line.trim();
    }
  }
  return turns;
}

export function useConversation() {
  const [geminiTranscript, setGeminiTranscript] = useState('');
  const [geminiSections, setGeminiSections] = useState({ original: '', hindi: '', english: '' });
  const [sarvamHindi, setSarvamHindi] = useState('');
  const [sarvamEnglish, setSarvamEnglish] = useState('');
  const [geminiTurns, setGeminiTurns] = useState([]);
  const [status, setStatus] = useState('idle');
  const [summaryPoints, setSummaryPoints] = useState([]);
  const [scores, setScores] = useState(null);
  const [error, setError] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);

  const transcribe = useCallback(async (audioBlob, filename) => {
    setStatus('transcribing');
    setError(null);
    setAudioUrl(URL.createObjectURL(audioBlob));

    try {
      const [geminiResult, sarvamResult] = await Promise.allSettled([
        transcribeWithGemini(audioBlob, filename),
        transcribeWithSarvam(audioBlob, filename),
      ]);

      const geminiText =
        geminiResult.status === 'fulfilled' ? geminiResult.value.transcript : `[Error: ${geminiResult.reason?.message}]`;

      setGeminiTranscript(geminiText);

      // Parse bilingual sections from Gemini
      const sections = parseGeminiSections(geminiText);
      setGeminiSections(sections);

      // Parse diarized turns from the original section
      const parsed = parseDiarizedTranscript(sections.original || geminiText);
      setGeminiTurns(parsed);

      // Sarvam bilingual
      if (sarvamResult.status === 'fulfilled') {
        setSarvamHindi(sarvamResult.value.hindi || sarvamResult.value.transcript || '');
        setSarvamEnglish(sarvamResult.value.english || '');
      } else {
        setSarvamHindi(`[Error: ${sarvamResult.reason?.message}]`);
        setSarvamEnglish('');
      }

      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }, []);

  const endConversation = useCallback(async () => {
    if (!geminiTranscript && !sarvamHindi) return;

    setStatus('summarizing');
    setError(null);

    try {
      const textForSummary = geminiTranscript?.startsWith('[Error')
        ? sarvamHindi
        : geminiSections.original || geminiTranscript;

      const conversation = geminiTurns.length > 0
        ? geminiTurns.map((t) => ({ role: t.role, text: t.text }))
        : [{ role: 'conversation', text: textForSummary }];

      let keyPoints;
      try {
        const result = await summarizeConversation(conversation);
        keyPoints = result.keyPoints;
      } catch {
        // Fallback: no summary available
        keyPoints = [];
      }
      setSummaryPoints(keyPoints);

      const turns = [{
        id: 1,
        geminiText: geminiSections.original || geminiTranscript,
        sarvamText: sarvamHindi,
      }];
      const computed = computeScores(turns);
      setScores(computed);

      setStatus('done');
    } catch (err) {
      setError(err.message);
      setStatus('done');
    }
  }, [geminiTranscript, geminiSections, sarvamHindi, geminiTurns]);

  const resetConversation = useCallback(() => {
    setGeminiTranscript('');
    setGeminiSections({ original: '', hindi: '', english: '' });
    setSarvamHindi('');
    setSarvamEnglish('');
    setGeminiTurns([]);
    setSummaryPoints([]);
    setScores(null);
    setStatus('idle');
    setError(null);
    setAudioUrl(null);
  }, []);

  return {
    geminiTranscript, geminiSections, sarvamHindi, sarvamEnglish,
    geminiTurns, audioUrl, status, summaryPoints, scores, error,
    transcribe, endConversation, resetConversation,
  };
}
