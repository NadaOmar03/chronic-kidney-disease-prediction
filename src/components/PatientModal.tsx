import { X, AlertTriangle, CheckCircle } from 'lucide-react';
import type { PredictionResult } from '../utils/ckdPredictor';

interface PatientModalProps {
  patient: PredictionResult;
  onClose: () => void;
}

export default function PatientModal({ patient, onClose }: PatientModalProps) {
  const isCKD = patient.prediction === 'CKD';

  // Filter out the 'name' key and show all features
  const features = Object.entries(patient.features).filter(
    ([key]) => key.toLowerCase() !== 'name' && key.toLowerCase() !== 'patient_name' && key.toLowerCase() !== 'patientname'
  );

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-hidden animate-in">
        {/* Header */}
        <div className={`px-6 py-5 ${isCKD ? 'bg-linear-to-r from-red-500 to-rose-600' : 'bg-linear-to-r from-emerald-500 to-green-600'}`}>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
              {isCKD ? (
                <AlertTriangle className="w-6 h-6 text-white" />
              ) : (
                <CheckCircle className="w-6 h-6 text-white" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{patient.name}</h2>
              <p className="text-white/80 text-sm">
                {patient.prediction} — {patient.confidence}% confidence
              </p>
            </div>
          </div>
        </div>

        {/* Risk bar */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Risk Level</span>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                patient.riskLevel === 'High'
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-200'
                  : patient.riskLevel === 'Moderate'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200'
              }`}
            >
              {patient.riskLevel}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isCKD
                  ? patient.riskLevel === 'High'
                    ? 'bg-linear-to-r from-red-400 to-red-600'
                    : 'bg-linear-to-r from-amber-400 to-orange-500'
                  : 'bg-linear-to-r from-emerald-400 to-green-500'
              }`}
              style={{ width: `${patient.confidence}%` }}
            />
          </div>
        </div>

        {/* Features */}
        <div className="px-6 py-4 overflow-y-auto max-h-[45vh]">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            Clinical Features
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {features.map(([key, value]) => (
              <div key={key} className="px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider mb-0.5">
                  {key}
                </p>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">
                  {value === '' || value === '?' ? '—' : String(value)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
          <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
            ⚠️ This prediction is for screening purposes only. Clinical confirmation is required.
          </p>
        </div>
      </div>
    </div>
  );
}
