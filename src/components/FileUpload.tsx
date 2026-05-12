import { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';

interface FileUploadProps {
  onFileLoaded: (file: File) => void;
  error: string | null;
}

export default function FileUpload({ onFileLoaded, error }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.name.endsWith('.csv')) {
        return;
      }
      setFileName(file.name);
      onFileLoaded(file);
    },
    [onFileLoaded]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div className="w-full max-w-2xl mx-auto">
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative flex flex-col items-center justify-center 
          w-full h-56 rounded-2xl border-2 border-dashed cursor-pointer
          transition-all duration-300 ease-out group
          ${
            isDragging
              ? 'border-teal-400 bg-teal-50/80 scale-[1.02] dark:border-teal-400 dark:bg-teal-900/25'
              : 'border-slate-300 bg-white hover:border-teal-300 hover:bg-teal-50/30 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:border-teal-400 dark:hover:bg-teal-900/20'
          }
        `}
      >
        <input
          type="file"
          accept=".csv"
          onChange={handleInputChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-all duration-300 ${
            isDragging
              ? 'bg-teal-100 scale-110 dark:bg-teal-900/40'
              : 'bg-slate-100 group-hover:bg-teal-100 dark:bg-slate-800 dark:group-hover:bg-teal-900/40'
          }`}
        >
          {fileName ? (
            <FileSpreadsheet
              className={`w-7 h-7 transition-colors ${
                isDragging
                  ? 'text-teal-600'
                  : 'text-slate-400 group-hover:text-teal-500 dark:text-slate-300 dark:group-hover:text-teal-300'
              }`}
            />
          ) : (
            <Upload
              className={`w-7 h-7 transition-colors ${
                isDragging
                  ? 'text-teal-600'
                  : 'text-slate-400 group-hover:text-teal-500 dark:text-slate-300 dark:group-hover:text-teal-300'
              }`}
            />
          )}
        </div>
        {fileName ? (
          <>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">{fileName}</p>
            <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">Drop a new file or click to replace</p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">
              Drop your CSV file here, or{' '}
              <span className="text-teal-600 dark:text-teal-300 underline underline-offset-2">browse</span>
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">
              Supports .csv files with patient data and CKD features
            </p>
          </>
        )}
      </label>

      {error && (
        <div className="mt-3 flex items-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
