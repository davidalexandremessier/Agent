import React, { useState } from 'react';
import { AlertTriangle, ChevronUp, ChevronDown } from 'lucide-react';
import type { CampaignInsights, Client } from '../../types';
import { formatCurrency, formatNumber, formatPercent } from '../../utils/formatters';

interface CampaignTableProps {
  campaigns: CampaignInsights[];
  client: Client;
}

type SortKey = 'campaignName' | 'spend' | 'leads' | 'cpl' | 'linkCtr';

export default function CampaignTable({ campaigns, client }: CampaignTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  function toggleSort(key: SortKey) {
    if (sortKey === key) setDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  }

  function setDir(fn: (d: 'asc' | 'desc') => 'asc' | 'desc') {
    setSortDir(fn);
  }

  const sorted = [...campaigns].sort((a, b) => {
    const av = a[sortKey] as number | string;
    const bv = b[sortKey] as number | string;
    if (typeof av === 'string' && typeof bv === 'string') {
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    }
    return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number);
  });

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronDown className="w-3 h-3 opacity-30" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-blue-600" /> : <ChevronDown className="w-3 h-3 text-blue-600" />;
  }

  function Th({ label, k }: { label: string; k: SortKey }) {
    return (
      <th onClick={() => toggleSort(k)}
        className="text-left px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:text-slate-700 select-none">
        <div className="flex items-center gap-1">{label}<SortIcon k={k} /></div>
      </th>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b">
        <h3 className="text-sm font-semibold text-slate-700">Campagnes ({campaigns.length})</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <Th label="Campagne" k="campaignName" />
              <th className="text-left px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Statut</th>
              <Th label="Dépenses" k="spend" />
              <Th label="Leads" k="leads" />
              <Th label="CPL" k="cpl" />
              <Th label="CTR" k="linkCtr" />
              <th className="px-3 py-2.5 text-xs font-semibold text-slate-500">Alertes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map(c => {
              const cplAlert = c.cpl > client.thresholds.cpl && c.cpl > 0;
              return (
                <tr key={c.campaignId} className="hover:bg-slate-50 transition-colors">
                  <td className="px-3 py-3 text-sm text-slate-800 font-medium max-w-xs">
                    <span className="truncate block" title={c.campaignName}>{c.campaignName}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${c.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {c.status === 'ACTIVE' ? '● Actif' : '○ Pause'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm text-slate-700 font-mono">{formatCurrency(c.spend)}</td>
                  <td className="px-3 py-3 text-sm text-slate-700 font-semibold">{formatNumber(c.leads)}</td>
                  <td className="px-3 py-3 text-sm font-mono">
                    <span className={cplAlert ? 'text-red-600 font-semibold' : 'text-slate-700'}>
                      {c.cpl > 0 ? formatCurrency(c.cpl) : '—'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm text-slate-700 font-mono">{formatPercent(c.linkCtr)}</td>
                  <td className="px-3 py-3 text-center">
                    {cplAlert && <AlertTriangle className="w-4 h-4 text-amber-500 mx-auto" />}
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-400 text-sm">Aucune campagne trouvée</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
