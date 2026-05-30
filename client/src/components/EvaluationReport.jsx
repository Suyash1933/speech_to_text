import { useState } from 'react';
import { BarChart3, Languages, Pill, ArrowRightLeft, Zap, Target, Brain } from 'lucide-react';

function ScoreRing({ score, label, color = 'brand' }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const colorMap = {
    brand: { stroke: '#0d9488', text: 'text-brand-700', bg: 'text-brand-100' },
    orange: { stroke: '#ea580c', text: 'text-orange-700', bg: 'text-orange-100' },
    purple: { stroke: '#7c3aed', text: 'text-purple-700', bg: 'text-purple-100' },
    blue: { stroke: '#2563eb', text: 'text-blue-700', bg: 'text-blue-100' },
  };
  const c = colorMap[color] || colorMap.brand;

  return (
    <div className="flex flex-col items-center">
      <svg width="88" height="88" className="-rotate-90">
        <circle cx="44" cy="44" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle cx="44" cy="44" r={radius} fill="none" stroke={c.stroke} strokeWidth="6"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <span className={`-mt-14 text-xl font-bold ${c.text}`}>{score}%</span>
      <span className="mt-3 text-xs text-slate-500 font-medium text-center">{label}</span>
    </div>
  );
}

function StatRow({ icon: Icon, label, geminiVal, sarvamVal }) {
  return (
    <tr>
      <td className="px-4 py-2.5 text-slate-600 flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" /> {label}
      </td>
      <td className="px-4 py-2.5 text-center font-medium">{geminiVal}</td>
      <td className="px-4 py-2.5 text-center font-medium">{sarvamVal}</td>
    </tr>
  );
}

export default function EvaluationReport({ scores, geminiSections, sarvamHindi, sarvamEnglish }) {
  const [transcriptLang, setTranscriptLang] = useState('original');
  if (!scores) return null;

  const sa = scores.sarvamAccuracy;
  const geminiText = geminiSections?.[transcriptLang] || geminiSections?.original || '';
  const sarvamText = transcriptLang === 'english' ? (sarvamEnglish || sarvamHindi) : sarvamHindi;

  return (
    <div className="space-y-5">
      {/* Report Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="w-5 h-5 text-brand-700" />
          <h2 className="text-lg font-bold text-slate-800">Evaluation Report</h2>
        </div>
        <p className="text-xs text-slate-400">
          Gemini 2.5 Pro multilingual audio understanding — Indian clinical speech patterns, Hindi-English code-switching
        </p>
      </div>

      {/* ── Section 1: Sarvam Accuracy Score ── */}
      {sa && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-orange-700 uppercase tracking-wide mb-4 flex items-center gap-2">
            <Target className="w-4 h-4" /> Sarvam AI Accuracy Score
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Measured against Gemini output as reference. Weighted: Word Accuracy 40%, Medical Terms 25%, Code-Switching 15%, Hindi 10%, English 10%.
          </p>

          <div className="flex justify-center gap-6 mb-5">
            <ScoreRing score={sa.overall} label="Overall Score" color="orange" />
            <ScoreRing score={sa.wordAccuracy} label="Word Accuracy" color="brand" />
            <ScoreRing score={sa.medicalTermOverlap} label="Medical Terms" color="purple" />
            <ScoreRing score={sa.codeSwitchScore} label="Code-Switch" color="blue" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-orange-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-orange-700">{sa.hindiAccuracy}%</p>
              <p className="text-xs text-orange-600">Hindi Accuracy</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{sa.englishAccuracy}%</p>
              <p className="text-xs text-blue-600">English Accuracy</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-red-700">{sa.wer}%</p>
              <p className="text-xs text-red-600">Word Error Rate</p>
            </div>
            <div className="bg-brand-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-brand-700">{scores.agreementScore}%</p>
              <p className="text-xs text-brand-600">Cross-Engine Agreement</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Section 2: Indian Clinical Speech Patterns ── */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4 flex items-center gap-2">
          <Brain className="w-4 h-4" /> Indian Clinical Speech Patterns
        </h3>

        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Metric</th>
                <th className="text-center px-4 py-3 font-semibold text-purple-700">Gemini 2.5</th>
                <th className="text-center px-4 py-3 font-semibold text-orange-700">Sarvam AI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <StatRow icon={Languages} label="Hindi Words Detected" geminiVal={scores.gemini.hindiWords} sarvamVal={scores.sarvam.hindiWords} />
              <StatRow icon={Languages} label="English Words Detected" geminiVal={scores.gemini.englishWords} sarvamVal={scores.sarvam.englishWords} />
              <StatRow icon={Languages} label="Total Words" geminiVal={scores.gemini.totalWords} sarvamVal={scores.sarvam.totalWords} />
              <StatRow icon={Languages} label="Hindi %" geminiVal={`${scores.gemini.hindiPercent}%`} sarvamVal={`${scores.sarvam.hindiPercent}%`} />
              <StatRow icon={ArrowRightLeft} label="Code-Switch Transitions" geminiVal={scores.gemini.codeSwitches} sarvamVal={scores.sarvam.codeSwitches} />
              <StatRow icon={Pill} label="Medical Terms Found" geminiVal={scores.gemini.medicalTermCount} sarvamVal={scores.sarvam.medicalTermCount} />
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Section 3: Medical Terminology Accuracy ── */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4 flex items-center gap-2">
          <Pill className="w-4 h-4" /> Medical Terminology Accuracy
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide mb-2">
              Gemini — {scores.gemini.medicalTermCount} terms detected
            </p>
            <div className="flex flex-wrap gap-1.5">
              {scores.gemini.medicalTermsFound.length > 0
                ? scores.gemini.medicalTermsFound.map((t, i) => (
                    <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-md border border-purple-100">{t}</span>
                  ))
                : <span className="text-xs text-slate-400">None detected</span>}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide mb-2">
              Sarvam — {scores.sarvam.medicalTermCount} terms detected
            </p>
            <div className="flex flex-wrap gap-1.5">
              {scores.sarvam.medicalTermsFound.length > 0
                ? scores.sarvam.medicalTermsFound.map((t, i) => (
                    <span key={i} className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded-md border border-orange-100">{t}</span>
                  ))
                : <span className="text-xs text-slate-400">None detected</span>}
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 4: Capabilities Summary ── */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4" /> Capabilities Summary
        </h3>

        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Capability</th>
                <th className="text-center px-4 py-3 font-semibold text-purple-700">Gemini 2.5</th>
                <th className="text-center px-4 py-3 font-semibold text-orange-700">Sarvam AI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-center">
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Hindi Transcription</td>
                <td className="px-4 py-2 text-green-600">Yes</td>
                <td className="px-4 py-2 text-green-600">Yes (native)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">English Transcription</td>
                <td className="px-4 py-2 text-green-600">Yes</td>
                <td className="px-4 py-2 text-green-600">Yes</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Hindi-English Code-Switch</td>
                <td className="px-4 py-2 text-green-600">Native</td>
                <td className="px-4 py-2 text-amber-600">Per-language only</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Speaker Diarization</td>
                <td className="px-4 py-2 text-green-600">Yes (prompt-based)</td>
                <td className="px-4 py-2 text-red-500">No</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Medical Term Recognition</td>
                <td className="px-4 py-2">{scores.gemini.medicalTermCount} found</td>
                <td className="px-4 py-2">{scores.sarvam.medicalTermCount} found</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Bilingual Output</td>
                <td className="px-4 py-2 text-green-600">Yes (single call)</td>
                <td className="px-4 py-2 text-amber-600">Needs 2 API calls</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Clinical Summarization</td>
                <td className="px-4 py-2 text-green-600">Yes (same model)</td>
                <td className="px-4 py-2 text-red-500">Not available</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-left text-slate-600">Indic Language Optimized</td>
                <td className="px-4 py-2 text-amber-600">General multilingual</td>
                <td className="px-4 py-2 text-green-600">Purpose-built for India</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Section 6: Full Transcript Comparison ── */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Full Transcript Comparison</p>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
            {[
              { key: 'original', label: 'Original' },
              { key: 'hindi', label: 'हिंदी' },
              { key: 'english', label: 'English' },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTranscriptLang(t.key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all
                  ${transcriptLang === t.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm max-h-60 overflow-y-auto scrollbar-thin">
          <div>
            <span className="text-xs font-semibold text-purple-600">Gemini</span>
            <p className="text-slate-700 mt-1 whitespace-pre-wrap">{geminiText}</p>
          </div>
          <div>
            <span className="text-xs font-semibold text-orange-600">Sarvam</span>
            <p className="text-slate-700 mt-1 whitespace-pre-wrap">{sarvamText}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
