function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function getStatusLabel(status) {
  if (status === 'listening') return 'Listening live';
  if (status === 'processing') return 'Generating SOAP note';
  if (status === 'done') return 'SOAP note ready';
  if (status === 'error') return 'Needs attention';
  return 'Ready';
}

export default function LiveTranscriptPanel({ transcript, interimTranscript, duration, status }) {
  const hasTranscript = transcript || interimTranscript;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Live Transcript</h2>
          <p className="text-sm text-slate-500">
            Speech is converted to text in the browser while the mic is active.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold">
            {getStatusLabel(status)}
          </span>
          <span className="text-sm font-mono text-slate-500">{formatTime(duration)}</span>
        </div>
      </div>

      <div className="min-h-[220px] rounded-xl border border-slate-200 bg-slate-50 p-4">
        {hasTranscript ? (
          <p className="text-sm leading-7 text-slate-800 whitespace-pre-wrap">
            {transcript}
            {interimTranscript && (
              <span className="text-slate-400 italic">
                {transcript ? ' ' : ''}
                {interimTranscript}
              </span>
            )}
          </p>
        ) : (
          <div className="h-full flex items-center justify-center text-center text-slate-400 text-sm">
            Start the mic and your consultation transcript will appear here in real time.
          </div>
        )}
      </div>
    </section>
  );
}
