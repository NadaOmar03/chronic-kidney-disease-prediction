import { Users, ShieldAlert, ShieldCheck, TrendingUp } from 'lucide-react';
import type { PredictionResult } from '../utils/ckdPredictor';

interface StatsCardsProps {
  results: PredictionResult[];
}

export default function StatsCards({ results }: StatsCardsProps) {
  const total = results.length;
  const ckdCount = results.filter((r) => r.prediction === 'CKD').length;
  const healthyCount = total - ckdCount;
  const highRisk = results.filter((r) => r.riskLevel === 'High').length;

  const stats = [
    {
      label: 'Total Patients',
      value: total,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      shadow: 'shadow-blue-200',
      bg: 'bg-blue-50 dark:bg-blue-900/30',
      text: 'text-blue-700 dark:text-blue-200',
    },
    {
      label: 'CKD Detected',
      value: ckdCount,
      icon: ShieldAlert,
      color: 'from-rose-500 to-red-600',
      shadow: 'shadow-rose-200',
      bg: 'bg-rose-50 dark:bg-rose-900/30',
      text: 'text-rose-700 dark:text-rose-200',
    },
    {
      label: 'Healthy',
      value: healthyCount,
      icon: ShieldCheck,
      color: 'from-emerald-500 to-green-600',
      shadow: 'shadow-emerald-200',
      bg: 'bg-emerald-50 dark:bg-emerald-900/30',
      text: 'text-emerald-700 dark:text-emerald-200',
    },
    {
      label: 'High Risk',
      value: highRisk,
      icon: TrendingUp,
      color: 'from-amber-500 to-orange-600',
      shadow: 'shadow-amber-200',
      bg: 'bg-amber-50 dark:bg-amber-900/30',
      text: 'text-amber-700 dark:text-amber-200',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="bg-white dark:bg-slate-900/70 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <div
              className={`w-10 h-10 rounded-xl bg-linear-to-br ${stat.color} ${stat.shadow} shadow-lg flex items-center justify-center`}
            >
              <stat.icon className="w-5 h-5 text-white" />
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${stat.bg} ${stat.text}`}>
              {total > 0 ? Math.round((stat.value / total) * 100) : 0}%
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stat.value}</p>
          <p className="text-xs text-slate-400 dark:text-slate-400 font-medium mt-0.5">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
