import { useRef } from 'react';
import { Upload } from 'lucide-react';

const ACCEPTED = '.mp3,.wav,.m4a,.ogg,.webm,.flac,.mp4,.aac';

export default function FileUpload({ onFileSelect, disabled }) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={disabled ? undefined : handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all
        ${disabled
          ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed'
          : 'border-brand-300 bg-brand-50/30 hover:bg-brand-50 hover:border-brand-400'}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        onChange={handleChange}
        className="hidden"
      />
      <Upload className={`w-8 h-8 mx-auto mb-2 ${disabled ? 'text-slate-300' : 'text-brand-500'}`} />
      <p className="text-sm font-medium text-slate-700">Upload audio file</p>
      <p className="text-xs text-slate-400 mt-1">
        MP3, WAV, M4A, OGG, WebM, FLAC — drag & drop or click
      </p>
    </div>
  );
}
