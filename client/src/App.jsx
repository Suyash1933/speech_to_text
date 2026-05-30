import { Mic, Sparkles, Square } from 'lucide-react';
import { useLiveScribe } from './hooks/useLiveScribe.js';
import Header from './components/Header.jsx';
import LiveTranscriptPanel from './components/LiveTranscriptPanel.jsx';
import SoapNoteView from './components/SoapNoteView.jsx';
import PrescriptionView from './components/PrescriptionView.jsx';

export default function App() {
  const {
    status,
    duration,
    language,
    transcript,
    interimTranscript,
    result,
    error,
    isListening,
    isSupported,
    setLanguage,
    startListening,
    stopListening,
    resetSession,
  } = useLiveScribe();

  const handleMicToggle = async () => {
    if (isListening) {
      await stopListening();
    } else {
      await startListening();
    }
  };

  const isProcessing = status === 'processing';
  const hasSession = transcript || interimTranscript || result;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-brand-50">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 flex flex-col gap-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-brand-700 mb-2">
                <Sparkles className="w-5 h-5" />
                <span className="text-sm font-semibold uppercase tracking-wide">Gemini Live Workflow</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900">
                Capture the consultation live, then generate SOAP plus prescription.
              </h2>
              <p className="text-sm text-slate-500 mt-2">
                The mic transcribes in real time in the browser. When you stop, the full consultation transcript is
                sent to Gemini to create a structured SOAP note and prescription draft.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex flex-col gap-1 text-sm text-slate-600">
                Recognition Language
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  disabled={isListening || isProcessing}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">Hindi (India)</option>
                </select>
              </label>

              <button
                onClick={handleMicToggle}
                disabled={!isSupported || isProcessing}
                className={`px-5 py-3 rounded-xl font-medium text-sm text-white transition-all inline-flex items-center justify-center gap-2 ${
                  isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-600 hover:bg-brand-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isListening ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {isListening ? 'Stop And Generate SOAP' : 'Start Live Mic'}
              </button>

              {hasSession && (
                <button
                  onClick={resetSession}
                  disabled={isListening || isProcessing}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Reset Session
                </button>
              )}
            </div>
          </div>

          {!isSupported && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Live speech recognition needs Chrome or Edge because the browser Web Speech API is required for
              real-time transcript updates.
            </div>
          )}
        </section>

        <LiveTranscriptPanel
          transcript={transcript}
          interimTranscript={interimTranscript}
          duration={duration}
          status={status}
        />

        {isProcessing && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full border-4 border-brand-100 border-t-brand-600 animate-spin" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">Generating SOAP note and prescription</h3>
                <p className="text-sm text-slate-500">Gemini is structuring the live transcript into a clinical draft.</p>
              </div>
            </div>
          </section>
        )}

        {result && (
          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <SoapNoteView soapNote={result.soap_note} meta={result.meta} />
            <PrescriptionView prescription={result.prescription_document} />
          </div>
        )}
      </main>
    </div>
  );
}
