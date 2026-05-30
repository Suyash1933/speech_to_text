import { Mic, Square } from 'lucide-react';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function RecordButton({ isRecording, duration, onClick, disabled }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative">
        {isRecording && (
          <div className="absolute inset-0 rounded-full bg-red-400 animate-pulse-ring" />
        )}
        <button
          onClick={onClick}
          disabled={disabled}
          className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-all
            ${isRecording
              ? 'bg-red-500 hover:bg-red-600 text-white scale-110'
              : 'bg-slate-800 hover:bg-slate-900 text-white'}
            ${disabled ? 'opacity-40 cursor-not-allowed' : 'shadow-lg hover:shadow-xl'}`}
        >
          {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>
      <span className={`text-xs font-mono ${isRecording ? 'text-red-600 font-semibold' : 'text-slate-400'}`}>
        {isRecording ? formatTime(duration) : 'Tap to record'}
      </span>
      {duration >= 25 && isRecording && (
        <span className="text-xs text-amber-600 font-medium">Max 30s recommended</span>
      )}
    </div>
  );
}
