const SOAP_FIELDS = [
  { key: 'chief_complaint', label: 'Chief Complaint' },
  { key: 'history_of_present_illness', label: 'History Of Present Illness' },
  { key: 'review_of_systems', label: 'Review Of Systems' },
  { key: 'physical_examination', label: 'Physical Examination' },
  { key: 'assessment', label: 'Assessment' },
  { key: 'plan', label: 'Plan' },
];

export default function SoapNoteView({ soapNote, meta }) {
  if (!soapNote) return null;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">SOAP Note</h2>
          <p className="text-sm text-slate-500">Structured clinical summary generated from the live transcript.</p>
        </div>

        {meta?.model && (
          <span className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold">
            {meta.model}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {SOAP_FIELDS.map((field) => (
          <div key={field.key} className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">{field.label}</h3>
            <p className="text-sm leading-6 text-slate-800 whitespace-pre-wrap">
              {soapNote[field.key] || 'Not captured in this consultation.'}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
