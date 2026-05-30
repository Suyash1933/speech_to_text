import { User, Stethoscope } from 'lucide-react';

export default function RoleToggle({ currentRole, onChange, disabled }) {
  return (
    <div className="flex bg-slate-100 rounded-lg p-1 gap-1">
      <button
        onClick={() => onChange('doctor')}
        disabled={disabled}
        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all
          ${currentRole === 'doctor'
            ? 'bg-blue-600 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-800'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <Stethoscope className="w-4 h-4" />
        Doctor
      </button>
      <button
        onClick={() => onChange('patient')}
        disabled={disabled}
        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all
          ${currentRole === 'patient'
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-800'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <User className="w-4 h-4" />
        Patient
      </button>
    </div>
  );
}
