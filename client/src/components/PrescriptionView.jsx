export default function PrescriptionView({ prescription }) {
  if (!prescription) return null;

  const medications = Array.isArray(prescription.medications) ? prescription.medications : [];
  const investigations = Array.isArray(prescription.investigations) ? prescription.investigations : [];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-900">Prescription Draft</h2>
        <p className="text-sm text-slate-500">Gemini prepares a doctor-review draft with medicines and next steps.</p>
      </div>

      <div className="rounded-xl border border-slate-200 p-4 mb-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Diagnosis Label</h3>
        <p className="text-sm text-slate-800">{prescription.diagnosis_label || 'No diagnosis label generated.'}</p>
      </div>

      <div className="rounded-xl border border-slate-200 overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Medications</h3>
        </div>

        {medications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Drug</th>
                  <th className="text-left px-4 py-3 font-semibold">Dosage</th>
                  <th className="text-left px-4 py-3 font-semibold">Frequency</th>
                  <th className="text-left px-4 py-3 font-semibold">Timing</th>
                  <th className="text-left px-4 py-3 font-semibold">Days</th>
                  <th className="text-left px-4 py-3 font-semibold">Qty</th>
                  <th className="text-left px-4 py-3 font-semibold">Route</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medications.map((medication, index) => (
                  <tr key={`${medication.drug_name}-${index}`}>
                    <td className="px-4 py-3 font-medium text-slate-900">{medication.drug_name || 'Unknown'}</td>
                    <td className="px-4 py-3 text-slate-700">{medication.dosage || '-'}</td>
                    <td className="px-4 py-3 text-slate-700">{medication.frequency || '-'}</td>
                    <td className="px-4 py-3 text-slate-700">{medication.timing || '-'}</td>
                    <td className="px-4 py-3 text-slate-700">{medication.duration_days || 0}</td>
                    <td className="px-4 py-3 text-slate-700">{medication.total_quantity || 0}</td>
                    <td className="px-4 py-3 text-slate-700">{medication.route || 'oral'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-4 text-sm text-slate-500">No medications were generated from this transcript.</div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Investigations</h3>
          {investigations.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-800">
              {investigations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No investigations suggested.</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Advice</h3>
          <p className="text-sm text-slate-800 whitespace-pre-wrap">
            {prescription.advice || 'No lifestyle or home-care advice generated.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Follow Up</h3>
          <p className="text-sm text-slate-800 whitespace-pre-wrap">
            {prescription.follow_up || 'No follow-up instruction generated.'}
          </p>
        </div>
      </div>
    </section>
  );
}
