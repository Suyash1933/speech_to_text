import { Stethoscope } from 'lucide-react';

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Gemini Clinical Scribe</h1>
            <p className="text-xs text-slate-500">Live mic transcription to SOAP note and prescription draft</p>
          </div>
        </div>
        <div className="text-xs text-slate-400">Live Mic Mode</div>
      </div>
    </header>
  );
}
