import { useState } from 'react';
import { Stethoscope, User, Play, Loader2, Mic, Upload } from 'lucide-react';

function LangTabs({ active, onChange }) {
  const tabs = [
    { key: 'original', label: 'Original' },
    { key: 'hindi', label: 'हिंदी' },
    { key: 'english', label: 'English' },
  ];
  return (
    <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all
            ${active === t.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function DiarizedView({ text }) {
  const lines = text.split('\n').filter(Boolean);
  const turns = [];
  for (const line of lines) {
    const match = line.match(/^(Doctor|Patient|डॉक्टर|मरीज़?)\s*:\s*(.+)/i);
    if (match) {
      const role = (match[1].toLowerCase() === 'doctor' || match[1] === 'डॉक्टर') ? 'doctor' : 'patient';
      turns.push({ role, text: match[2].trim() });
    } else if (turns.length > 0) {
      turns[turns.length - 1].text += ' ' + line.trim();
    } else {
      turns.push({ role: 'unknown', text: line.trim() });
    }
  }

  if (turns.length === 0) return <p className="text-sm text-slate-400 italic">No transcript</p>;

  return (
    <div className="space-y-2.5">
      {turns.map((turn, i) => (
        <div key={i} className="flex gap-2.5">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5
            ${turn.role === 'doctor' ? 'bg-blue-600' : turn.role === 'patient' ? 'bg-emerald-600' : 'bg-slate-400'} text-white`}>
            {turn.role === 'doctor'
              ? <Stethoscope className="w-3 h-3" />
              : <User className="w-3 h-3" />}
          </div>
          <div>
            <span className={`text-xs font-semibold
              ${turn.role === 'doctor' ? 'text-blue-700' : turn.role === 'patient' ? 'text-emerald-700' : 'text-slate-500'}`}>
              {turn.role === 'doctor' ? 'Doctor' : turn.role === 'patient' ? 'Patient' : 'Speaker'}
            </span>
            <p className="text-sm text-slate-800 leading-relaxed">{turn.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TranscriptView({ geminiSections, sarvamHindi, sarvamEnglish, geminiTurns, audioUrl, status }) {
  const [geminiLang, setGeminiLang] = useState('original');
  const [sarvamLang, setSarvamLang] = useState('hindi');

  const hasContent = geminiSections?.original || sarvamHindi || sarvamEnglish;

  if (!hasContent && status === 'idle') {
    return (
      <div className="flex items-center justify-center gap-4 py-4">
        <div className="flex gap-4 items-center">
          <Mic className="w-6 h-6 text-slate-300" />
          <Upload className="w-6 h-6 text-slate-300" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Record or upload a doctor-patient conversation</p>
          <p className="text-xs text-slate-400">Hindi, English, or mixed — bilingual transcription by Gemini & Sarvam</p>
        </div>
      </div>
    );
  }

  if (status === 'transcribing') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-20">
        <Loader2 className="w-10 h-10 animate-spin text-brand-600" />
        <p className="text-sm font-medium text-brand-700">Transcribing with Gemini & Sarvam...</p>
        <p className="text-xs text-slate-400">Generating bilingual output (Hindi + English) with speaker detection</p>
      </div>
    );
  }

  const geminiContent = geminiSections?.[geminiLang] || geminiSections?.original || '';
  const isGeminiError = geminiContent.startsWith('[Error');
  const sarvamContent = sarvamLang === 'english' ? sarvamEnglish : sarvamHindi;
  const isSarvamError = sarvamContent?.startsWith('[Error');

  return (
    <div className="flex-1 space-y-4">
      {/* Audio playback */}
      {audioUrl && (
        <div className="flex items-center gap-3 bg-white rounded-lg border border-slate-200 px-4 py-2">
          <button
            onClick={() => new Audio(audioUrl).play()}
            className="p-2 rounded-full bg-brand-100 text-brand-700 hover:bg-brand-200 transition"
          >
            <Play className="w-4 h-4" />
          </button>
          <span className="text-sm text-slate-600">Play recorded/uploaded audio</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {/* Gemini — bilingual with diarization */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
              <span className="text-sm font-bold text-purple-700">Gemini 2.5 Flash</span>
            </div>
            <LangTabs active={geminiLang} onChange={setGeminiLang} />
          </div>

          <div className="max-h-[500px] overflow-y-auto scrollbar-thin">
            {isGeminiError ? (
              <p className="text-xs text-red-500 bg-red-50 rounded p-2">{geminiContent}</p>
            ) : (
              <DiarizedView text={geminiContent} />
            )}
          </div>
        </div>

        {/* Sarvam — bilingual */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span className="text-sm font-bold text-orange-700">Sarvam AI</span>
            </div>
            <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
              {[{ key: 'hindi', label: 'हिंदी' }, { key: 'english', label: 'English' }].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setSarvamLang(t.key)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-all
                    ${sarvamLang === t.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[500px] overflow-y-auto scrollbar-thin">
            {isSarvamError ? (
              <p className="text-xs text-red-500 bg-red-50 rounded p-2">{sarvamContent}</p>
            ) : sarvamContent ? (
              <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{sarvamContent}</p>
            ) : (
              <p className="text-sm text-slate-400 italic">
                {sarvamLang === 'english' ? 'No English transcript available' : 'No Hindi transcript available'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
