import React from 'react';
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import type { DailyInsight } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface TrendChartProps {
  data: DailyInsight[];
  cplThreshold?: number;
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{name: string; value: number; color: string}>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-slate-600">{p.name}:</span>
          <span className="font-semibold text-slate-800">
            {p.name === 'CPL' ? formatCurrency(p.value) : p.name === 'Dépenses' ? formatCurrency(p.value) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function TrendChart({ data, cplThreshold }: TrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center justify-center h-64 text-slate-400">
        <p className="text-sm">Aucune donnée pour ce graphique</p>
      </div>
    );
  }

  const chartData = data.map(d => ({
    date: new Date(d.date).toLocaleDateString('fr-CA', { month: 'short', day: 'numeric' }),
    CPL: Number(d.cpl.toFixed(2)),
    Leads: d.leads,
    Dépenses: Number(d.spend.toFixed(2)),
  }));

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Tendances CPL et Leads</h3>
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
          <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false}
            tickFormatter={v => `$${v}`} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />

          {cplThreshold && (
            <ReferenceLine yAxisId="left" y={cplThreshold} stroke="#ef4444" strokeDasharray="5 5"
              label={{ value: `Seuil $${cplThreshold}`, position: 'right', fontSize: 10, fill: '#ef4444' }} />
          )}

          <Bar yAxisId="right" dataKey="Leads" fill="#bfdbfe" name="Leads" radius={[3, 3, 0, 0]} />
          <Line yAxisId="left" type="monotone" dataKey="CPL" stroke="#1e3a8a" strokeWidth={2.5}
            dot={{ r: 3, fill: '#1e3a8a' }} activeDot={{ r: 5 }} name="CPL" />
          <Line yAxisId="left" type="monotone" dataKey="Dépenses" stroke="#f97316" strokeWidth={1.5}
            dot={false} strokeDasharray="4 2" name="Dépenses" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
