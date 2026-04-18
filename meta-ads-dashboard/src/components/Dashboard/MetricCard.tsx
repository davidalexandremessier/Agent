import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatVariation } from '../../utils/formatters';

interface MetricCardProps {
  label: string;
  value: string;
  rawValue?: number;
  previousValue?: number;
  thresholdValue?: number;
  thresholdLabel?: string;
  higherIsBetter?: boolean;
  loading?: boolean;
  tooltip?: string;
  color?: 'default' | 'red' | 'green' | 'amber';
}

export default function MetricCard({
  label, value, rawValue, previousValue, thresholdValue, thresholdLabel,
  higherIsBetter = false, loading = false, color = 'default',
}: MetricCardProps) {
  const variation = (rawValue !== undefined && previousValue !== undefined && previousValue > 0)
    ? formatVariation(rawValue, previousValue)
    : null;

  const isGood = variation
    ? (higherIsBetter ? variation.direction === 'up' : variation.direction === 'down')
    : null;

  const thresholdPercent = (rawValue !== undefined && thresholdValue && thresholdValue > 0)
    ? Math.min((rawValue / thresholdValue) * 100, 100)
    : null;

  const thresholdExceeded = rawValue !== undefined && thresholdValue ? rawValue > thresholdValue : false;

  const borderColor = color === 'red' ? 'border-red-400' : color === 'green' ? 'border-green-400' : color === 'amber' ? 'border-amber-400' : 'border-slate-200';
  const topBar = color === 'red' ? 'bg-red-500' : color === 'green' ? 'bg-green-500' : color === 'amber' ? 'bg-amber-500' : 'bg-blue-600';

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-4 animate-pulse">
        <div className="h-3 bg-slate-200 rounded w-24 mb-3" />
        <div className="h-7 bg-slate-200 rounded w-32 mb-2" />
        <div className="h-2 bg-slate-200 rounded w-20" />
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-xl border-2 ${borderColor} p-4 hover:shadow-md transition-shadow relative overflow-hidden`}>
      <div className={`absolute top-0 left-0 right-0 h-1 ${topBar} opacity-80`} />

      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">{label}</p>

      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-bold text-slate-800 leading-none">{value}</p>
        {variation && (
          <div className={`flex items-center gap-0.5 text-sm font-semibold ${isGood ? 'text-green-600' : variation.direction === 'neutral' ? 'text-slate-400' : 'text-red-500'}`}>
            {variation.direction === 'up' ? <TrendingUp className="w-4 h-4" /> : variation.direction === 'down' ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
            <span>{Math.abs(variation.percent).toFixed(1)}%</span>
          </div>
        )}
      </div>

      {variation && (
        <p className={`text-xs mt-1 ${isGood ? 'text-green-600' : variation.direction === 'neutral' ? 'text-slate-400' : 'text-red-500'}`}>
          {variation.direction === 'up' ? '↑' : variation.direction === 'down' ? '↓' : '—'} vs période précédente
        </p>
      )}

      {thresholdPercent !== null && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>{Math.round(thresholdPercent)}% du seuil</span>
            {thresholdLabel && <span className="font-medium text-slate-500">{thresholdLabel}</span>}
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all ${thresholdExceeded ? 'bg-red-500' : thresholdPercent > 80 ? 'bg-amber-400' : 'bg-green-500'}`}
              style={{ width: `${thresholdPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
