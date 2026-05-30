import { Stethoscope, User, Play } from 'lucide-react';

export default function TranscriptTurn({ turn }) {
  const isDoctor = turn.role === 'doctor';

  const playAudio = () => {
    const audio = new Audio(turn.audioUrl);
    audio.play();
  };

  return (
    <div className={`rounded-xl border p-4 ${isDoctor ? 'bg-blue-50/50 border-blue-100' : 'bg-emerald-50/50 border-emerald-100'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center
            ${isDoctor ? 'bg-blue-600' : 'bg-emerald-600'} text-white`}>
            {isDoctor ? <Stethoscope className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
          </div>
          <span className={`text-sm font-semibold ${isDoctor ? 'text-blue-800' : 'text-emerald-800'}`}>
            {isDoctor ? 'Doctor' : 'Patient'}
          </span>
          <span className="text-xs text-slate-400">{turn.timestamp}</span>
        </div>
        <button
          onClick={playAudio}
          className="p-1.5 rounded-md hover:bg-white/60 text-slate-500 hover:text-slate-700 transition"
          title="Play audio"
        >
          <Play className="w-4 h-4" />
        </button>
      </div>

      {/* Dual transcripts */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/70 rounded-lg p-3 border border-slate-100">
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="w-2 h-2 rounded-full bg-purple-500" />
            <span className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Gemini 2.5 Pro</span>
          </div>
          {turn.geminiText?.startsWith('[Error') ? (
            <p className="text-xs text-red-500 bg-red-50 rounded p-2">Quota exceeded — waiting for reset</p>
          ) : (
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {turn.geminiText || <span className="text-slate-400 italic">No transcript</span>}
            </p>
          )}
        </div>

        <div className="bg-white/70 rounded-lg p-3 border border-slate-100">
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="w-2 h-2 rounded-full bg-orange-500" />
            <span className="text-xs font-semibold text-orange-700 uppercase tracking-wide">Sarvam AI</span>
          </div>
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
            {turn.sarvamText || <span className="text-slate-400 italic">No transcript</span>}
          </p>
        </div>
      </div>
    </div>
  );
}
