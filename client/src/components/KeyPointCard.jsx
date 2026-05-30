import { useState } from 'react';
import {
  Heart, Pill, ClipboardList, Stethoscope,
  Activity, FileSearch, CalendarCheck, Brain
} from 'lucide-react';

const CATEGORY_CONFIG = {
  symptom:       { icon: Heart,          bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-red-700',    badge: 'bg-red-100' },
  diagnosis:     { icon: Brain,          bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', badge: 'bg-purple-100' },
  medication:    { icon: Pill,           bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-700',   badge: 'bg-blue-100' },
  instruction:   { icon: ClipboardList,  bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',  badge: 'bg-amber-100' },
  history:       { icon: FileSearch,     bg: 'bg-slate-50',  border: 'border-slate-200',  text: 'text-slate-700',  badge: 'bg-slate-100' },
  vitals:        { icon: Activity,       bg: 'bg-green-50',  border: 'border-green-200',  text: 'text-green-700',  badge: 'bg-green-100' },
  investigation: { icon: Stethoscope,    bg: 'bg-cyan-50',   border: 'border-cyan-200',   text: 'text-cyan-700',   badge: 'bg-cyan-100' },
  follow_up:     { icon: CalendarCheck,  bg: 'bg-teal-50',   border: 'border-teal-200',   text: 'text-teal-700',   badge: 'bg-teal-100' },
};

export default function KeyPointCard({ point }) {
  const [lang, setLang] = useState('en');
  const config = CATEGORY_CONFIG[point.category] || CATEGORY_CONFIG.history;
  const Icon = config.icon;

  // Support both old (title/description) and new (title_en/title_hi) format
  const title = lang === 'hi'
    ? (point.title_hi || point.title || '')
    : (point.title_en || point.title || '');
  const description = lang === 'hi'
    ? (point.description_hi || point.description || '')
    : (point.description_en || point.description || '');

  const hasBilingual = point.title_hi || point.description_hi;

  return (
    <div className={`rounded-xl border ${config.border} ${config.bg} p-4 hover:shadow-md transition-shadow`}>
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-lg ${config.badge} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-4.5 h-4.5 ${config.text}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className={`text-sm font-semibold ${config.text}`}>{title}</h3>
            {hasBilingual && (
              <button
                onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
                className="text-xs px-1.5 py-0.5 rounded bg-white/60 text-slate-500 hover:text-slate-700 transition flex-shrink-0"
              >
                {lang === 'en' ? 'हिं' : 'EN'}
              </button>
            )}
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
          <span className={`inline-block mt-2 text-xs font-medium px-2 py-0.5 rounded-full ${config.badge} ${config.text}`}>
            {point.category.replace('_', ' ')}
          </span>
        </div>
      </div>
    </div>
  );
}
