import { useRef, useEffect } from 'react';
import TranscriptTurn from './TranscriptTurn.jsx';
import { Loader2, MessageSquare } from 'lucide-react';

export default function ConversationPanel({ turns, status }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length, status]);

  if (turns.length === 0 && status === 'idle') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-3 py-16">
        <MessageSquare className="w-12 h-12 text-slate-300" />
        <p className="text-lg font-medium text-slate-500">Start a conversation</p>
        <p className="text-sm max-w-md text-center">
          Select Doctor or Patient role, then tap the mic to record.
          Each segment is transcribed by both Gemini 2.5 Pro and Sarvam AI for comparison.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin space-y-4 min-h-[300px]">
      {turns.map((turn) => (
        <TranscriptTurn key={turn.id} turn={turn} />
      ))}

      {status === 'transcribing' && (
        <div className="flex items-center gap-3 text-brand-600 px-4 py-3 bg-brand-50 rounded-lg">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm font-medium">Transcribing with Gemini & Sarvam...</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
