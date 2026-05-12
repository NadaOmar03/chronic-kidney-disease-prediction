import { useState, useCallback, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import Papa from 'papaparse';
import { FileText, Download, RotateCcw } from 'lucide-react';
import Header from './components/Header';
import FileUpload from './components/FileUpload';
import StatsCards from './components/StatsCards';
import PatientTable from './components/PatientTable';
import PatientModal from './components/PatientModal';
import ResultsCharts from './components/ResultsCharts';
import { getFeatureColumns, type PredictionResult } from './utils/ckdPredictor';

export default function App() {
  const [results, setResults] = useState<PredictionResult[]>([]);
  const [featureColumns, setFeatureColumns] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PredictionResult | null>(null);
  const [hasUploaded, setHasUploaded] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = window.localStorage.getItem('ckd-theme');
    if (stored) return stored === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    window.localStorage.setItem('ckd-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const handleFileLoaded = useCallback((file: File) => {
    setError(null);
    setIsProcessing(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parseResult) => {
        try {
          const data = parseResult.data as Record<string, string>[];
          if (!data.length) {
            setError('The CSV file appears to be empty.');
            setIsProcessing(false);
            return;
          }

          const headers = Object.keys(data[0]);

          const features = getFeatureColumns(headers);
          setFeatureColumns(features);

          // Send the file to our Python backend
          const formData = new FormData();
          formData.append('file', file);

          fetch(`${apiBaseUrl}/api/predict`, {
            method: 'POST',
            body: formData,
          })
            .then(async res => {
              if (!res.ok) {
                const payload = await res.json().catch(() => ({}));
                throw new Error(payload.detail || 'Failed to process data securely on the server.');
              }
              return res.json();
            })
            .then(data => {
              setResults(data.predictions);
              setHasUploaded(true);
              setIsProcessing(false);
            })
            .catch(err => {
              setError(err.message || 'Failed to communicate with the ML model backend.');
              setIsProcessing(false);
            });
        } catch {
          setError('Failed to process the CSV file. Please check the format.');
          setIsProcessing(false);
        }
      },
      error: () => {
        setError('Failed to parse the CSV file.');
        setIsProcessing(false);
      },
    });
  }, []);

  const handleReset = () => {
    setResults([]);
    setFeatureColumns([]);
    setError(null);
    setHasUploaded(false);
    setSelectedPatient(null);
  };

  const handleExportPDF = () => {
    if (!results.length) return;

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const marginX = 40;
    const pageHeight = doc.internal.pageSize.getHeight();
    const reportDate = new Date().toLocaleString();

    const getField = (
      features: Record<string, string | number> | undefined,
      keys: string[],
    ) => {
      if (!features) return null;
      const normalizedEntries = Object.entries(features).map(([key, value]) => [
        key.toLowerCase().replace(/[\s_-]+/g, ''),
        value,
      ] as const);

      for (const key of keys) {
        const match = normalizedEntries.find(([normalized]) => normalized === key);
        if (match) {
          const value = match[1];
          if (value === '' || value === '?') return null;
          return String(value);
        }
      }
      return null;
    };

    const buildNotice = (prediction: string, risk: string) => {
      if (prediction === 'CKD' || risk === 'High') {
        return 'Notice: High-risk screening result. Recommend prompt clinical review, confirmatory lab tests, and renal function follow-up.';
      }
      if (risk === 'Moderate') {
        return 'Notice: Moderate-risk screening result. Recommend follow-up screening and routine monitoring with a clinician.';
      }
      return 'Notice: Low-risk screening result. Maintain healthy lifestyle and continue routine health checkups.';
    };

    results.forEach((patient, index) => {
      if (index > 0) doc.addPage();

      let y = 50;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('CKD Patient Report', marginX, y);

      y += 22;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`Generated: ${reportDate}`, marginX, y);

      y += 20;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('Patient Summary', marginX, y);

      y += 18;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`Name: ${patient.name}`, marginX, y);

      y += 16;
      const age = getField(patient.features, ['age']);
      doc.text(`Age: ${age ?? 'Not provided'}`, marginX, y);

      y += 16;
      const gender = getField(patient.features, ['gender', 'sex']);
      doc.text(`Gender: ${gender ?? 'Not provided'}`, marginX, y);

      y += 16;
      doc.text(`Prediction: ${patient.prediction}`, marginX, y);
      y += 16;
      doc.text(`Confidence: ${patient.confidence}%`, marginX, y);
      y += 16;
      doc.text(`Risk Level: ${patient.riskLevel}`, marginX, y);

      y += 20;
      doc.setFont('helvetica', 'bold');
      doc.text('Clinical Note', marginX, y);
      y += 16;
      doc.setFont('helvetica', 'normal');

      const notice = buildNotice(patient.prediction, patient.riskLevel);
      const wrapped = doc.splitTextToSize(notice, 520);
      if (y + wrapped.length * 14 > pageHeight - 40) {
        doc.addPage();
        y = 50;
      }
      doc.text(wrapped, marginX, y);
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`ckd_patient_report_${dateStamp}.pdf`);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-teal-50/30 text-slate-900 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900/40 dark:text-slate-100">
      <Header isDark={isDark} onToggleDark={() => setIsDark((prev) => !prev)} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload state */}
        {!hasUploaded && !isProcessing && (
          <div className="py-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                Upload Patient Data
              </h2>
              <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto text-sm">
                Upload a CSV file containing patient records with clinical features to screen for
                Chronic Kidney Disease.
              </p>
            </div>
            <FileUpload onFileLoaded={handleFileLoaded} error={error} />

            {/* Sample format hint */}
            <div className="mt-8 max-w-2xl mx-auto">
              <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-teal-600" />
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Expected CSV Format</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                        <th className="text-left px-3 py-2 rounded-l-lg font-medium">name</th>
                        <th className="text-left px-3 py-2 font-medium">age</th>
                        <th className="text-left px-3 py-2 font-medium">bp</th>
                        <th className="text-left px-3 py-2 font-medium">sg</th>
                        <th className="text-left px-3 py-2 font-medium">al</th>
                        <th className="text-left px-3 py-2 font-medium">sc</th>
                        <th className="text-left px-3 py-2 font-medium">hemo</th>
                        <th className="text-left px-3 py-2 font-medium">htn</th>
                        <th className="text-left px-3 py-2 rounded-r-lg font-medium">dm</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-600 dark:text-slate-300">
                      <tr className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2">John Doe</td>
                        <td className="px-3 py-2">48</td>
                        <td className="px-3 py-2">80</td>
                        <td className="px-3 py-2">1.020</td>
                        <td className="px-3 py-2">1</td>
                        <td className="px-3 py-2">1.2</td>
                        <td className="px-3 py-2">15.4</td>
                        <td className="px-3 py-2">yes</td>
                        <td className="px-3 py-2">no</td>
                      </tr>
                      <tr className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2">Jane Smith</td>
                        <td className="px-3 py-2">62</td>
                        <td className="px-3 py-2">90</td>
                        <td className="px-3 py-2">1.010</td>
                        <td className="px-3 py-2">4</td>
                        <td className="px-3 py-2">3.8</td>
                        <td className="px-3 py-2">9.6</td>
                        <td className="px-3 py-2">yes</td>
                        <td className="px-3 py-2">yes</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-3">
                  Supported features: age, bp, sg, al, su, rbc, pc, pcc, ba, bgr, bu, sc, sod, pot,
                  hemo, pcv, wc, rc, htn, dm, cad, appet, pe, ane. A "name" column is used for patient
                  identification.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Processing state */}
        {isProcessing && (
          <div className="py-24 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-teal-500 to-emerald-600 flex items-center justify-center mb-6 animate-pulse shadow-lg shadow-teal-200">
              <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Analyzing Patient Data</h3>
            <p className="text-sm text-slate-400 dark:text-slate-400">Running CKD prediction model…</p>
          </div>
        )}

        {/* Results state */}
        {hasUploaded && !isProcessing && results.length > 0 && (
          <div className="space-y-6">
            {/* Actions bar */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Prediction Results</h2>
                <p className="text-sm text-slate-400 dark:text-slate-400">
                  {results.length} patient{results.length !== 1 ? 's' : ''} analyzed
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportPDF}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Export PDF
                </button>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-teal-600 rounded-xl text-white hover:bg-teal-700 transition-all shadow-sm shadow-teal-200"
                >
                  <RotateCcw className="w-4 h-4" />
                  New Upload
                </button>
              </div>
            </div>

            <StatsCards results={results} />
            <PatientTable
              results={results}
              featureColumns={featureColumns}
              onSelectPatient={setSelectedPatient}
            />
            <ResultsCharts results={results} />

            {/* Disclaimer */}
            <div className="text-center py-4">
              <p className="text-xs text-slate-400 dark:text-slate-500">
                ⚠️ This tool is intended for clinical screening assistance only. Results should be
                confirmed with laboratory tests and clinical evaluation.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <PatientModal
          patient={selectedPatient}
          onClose={() => setSelectedPatient(null)}
        />
      )}
    </div>
  );
}
