import { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import type { PredictionResult } from '../utils/ckdPredictor';

interface PatientTableProps {
  results: PredictionResult[];
  featureColumns: string[];
  onSelectPatient: (patient: PredictionResult) => void;
}

type SortKey = 'name' | 'prediction' | 'confidence' | 'riskLevel';
type FilterType = 'all' | 'CKD' | 'Not CKD';

export default function PatientTable({ results, featureColumns, onSelectPatient }: PatientTableProps) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('confidence');
  const [sortAsc, setSortAsc] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const filtered = useMemo(() => {
    let data = [...results];

    if (search) {
      const q = search.toLowerCase();
      data = data.filter((r) => r.name.toLowerCase().includes(q));
    }

    if (filter !== 'all') {
      data = data.filter((r) => r.prediction === filter);
    }

    data.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'prediction') cmp = a.prediction.localeCompare(b.prediction);
      else if (sortKey === 'confidence') cmp = a.confidence - b.confidence;
      else if (sortKey === 'riskLevel') {
        const order = { Low: 0, Moderate: 1, High: 2 };
        cmp = order[a.riskLevel] - order[b.riskLevel];
      }
      return sortAsc ? cmp : -cmp;
    });

    return data;
  }, [results, search, filter, sortKey, sortAsc]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageData = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const SortIcon = ({ columnKey }: { columnKey: SortKey }) => {
    if (sortKey !== columnKey) return <ChevronDown className="w-3 h-3 opacity-30" />;
    return sortAsc ? (
      <ChevronUp className="w-3 h-3 text-teal-600" />
    ) : (
      <ChevronDown className="w-3 h-3 text-teal-600" />
    );
  };

  const riskBadge = (risk: string) => {
    const classes =
      risk === 'High'
        ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-200 dark:border-red-800'
        : risk === 'Moderate'
        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800';
    return (
      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${classes}`}>
        {risk}
      </span>
    );
  };

  const predictionBadge = (pred: string) => {
    const isCKD = pred === 'CKD';
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
          isCKD
            ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${isCKD ? 'bg-red-500' : 'bg-emerald-500'}`} />
        {pred}
      </span>
    );
  };

  // Show up to 3 feature columns in the table
  const visibleFeatures = featureColumns.slice(0, 3);

  return (
    <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search patient name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900/70 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:focus:ring-teal-400/30 focus:border-teal-400 dark:focus:border-teal-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'CKD', 'Not CKD'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setPage(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                filter === f
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/60">
              <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wider">
                #
              </th>
              <th
                onClick={() => handleSort('name')}
                className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider cursor-pointer hover:text-teal-600 dark:hover:text-teal-300"
              >
                <span className="inline-flex items-center gap-1">
                  Patient Name <SortIcon columnKey="name" />
                </span>
              </th>
              {visibleFeatures.map((col) => (
                <th
                  key={col}
                  className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider hidden lg:table-cell"
                >
                  {col}
                </th>
              ))}
              <th
                onClick={() => handleSort('prediction')}
                className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider cursor-pointer hover:text-teal-600 dark:hover:text-teal-300"
              >
                <span className="inline-flex items-center gap-1">
                  Prediction <SortIcon columnKey="prediction" />
                </span>
              </th>
              <th
                onClick={() => handleSort('confidence')}
                className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider cursor-pointer hover:text-teal-600 dark:hover:text-teal-300"
              >
                <span className="inline-flex items-center gap-1">
                  Confidence <SortIcon columnKey="confidence" />
                </span>
              </th>
              <th
                onClick={() => handleSort('riskLevel')}
                className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider cursor-pointer hover:text-teal-600 dark:hover:text-teal-300"
              >
                <span className="inline-flex items-center gap-1">
                  Risk <SortIcon columnKey="riskLevel" />
                </span>
              </th>
              <th className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pageData.map((patient, idx) => (
              <tr
                key={idx}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-4 py-3 text-slate-400 dark:text-slate-500 font-mono text-xs">
                  {page * pageSize + idx + 1}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                  {patient.name}
                </td>
                {visibleFeatures.map((col) => (
                  <td key={col} className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden lg:table-cell">
                    {patient.features[col] !== undefined ? String(patient.features[col]) : '—'}
                  </td>
                ))}
                <td className="px-4 py-3">{predictionBadge(patient.prediction)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          patient.prediction === 'CKD' ? 'bg-red-400' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${patient.confidence}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {patient.confidence}%
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">{riskBadge(patient.riskLevel)}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => onSelectPatient(patient)}
                    className="p-1.5 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-900/30 text-slate-400 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {pageData.length === 0 && (
              <tr>
                <td colSpan={7 + visibleFeatures.length} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                  No patients found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, filtered.length)} of{' '}
            {filtered.length} patients
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Previous
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
              const pageNum = totalPages <= 5 ? i : Math.max(0, Math.min(page - 2, totalPages - 5)) + i;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-8 h-8 text-xs font-medium rounded-lg transition-all ${
                    page === pageNum
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {pageNum + 1}
                </button>
              );
            })}
            <button
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
