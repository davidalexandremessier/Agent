import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, AlertCircle, AlertTriangle, TrendingUp, Users, DollarSign } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Client, ClientStatus } from '../../types';
import { formatCurrency, formatNumber, formatVariation, INDUSTRY_LABELS } from '../../utils/formatters';

interface OverviewDashboardProps {
  onSelectClient: (id: string) => void;
  onAddClient: () => void;
}

function StatusDot({ status }: { status: ClientStatus }) {
  const map: Record<ClientStatus, string> = {
    ACTIVE: 'bg-green-500',
    PAUSED: 'bg-amber-400',
    NO_DATA: 'bg-slate-400',
    ERROR: 'bg-red-500',
  };
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${map[status]} flex-shrink-0`} />;
}

function AlertBadge({ count, priority }: { count: number; priority: 'CRITICAL' | 'WARNING' }) {
  if (count === 0) return null;
  return (
    <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-bold ${priority === 'CRITICAL' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
      {priority === 'CRITICAL' ? <AlertCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
      {count}
    </span>
  );
}

function ClientCard({ client, onSelect }: { client: Client; onSelect: () => void }) {
  const { getClientInsights, getPreviousInsights, activeAlerts, state } = useApp();
  const insights = getClientInsights(client.id);
  const prevInsights = getPreviousInsights(client.id);
  const isLoading = state.loading[client.id] ?? false;

  const clientAlerts = activeAlerts.filter(a => a.clientId === client.id);
  const criticalCount = clientAlerts.filter(a => a.priority === 'CRITICAL').length;
  const warningCount = clientAlerts.filter(a => a.priority === 'WARNING').length;

  const cplVariation = insights && prevInsights && prevInsights.cpl > 0
    ? formatVariation(insights.cpl, prevInsights.cpl)
    : null;

  const borderColor = criticalCount > 0 ? 'border-red-300' : warningCount > 0 ? 'border-amber-300' : 'border-slate-200';
  const statusEmoji = criticalCount > 0 ? '🔴' : warningCount > 0 ? '🟡' : insights ? '🟢' : '⚫';

  return (
    <div className={`bg-white rounded-xl border-2 ${borderColor} p-4 hover:shadow-md transition-all cursor-pointer`} onClick={onSelect}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base">{statusEmoji}</span>
          <StatusDot status={client.status} />
          <h3 className="font-semibold text-slate-800 text-sm truncate">{client.name}</h3>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <AlertBadge count={criticalCount} priority="CRITICAL" />
          <AlertBadge count={warningCount} priority="WARNING" />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-4 bg-slate-200 rounded w-3/4" />
          <div className="h-4 bg-slate-200 rounded w-1/2" />
          <div className="h-4 bg-slate-200 rounded w-2/3" />
        </div>
      ) : insights ? (
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-500">CPL</span>
            <div className="flex items-center gap-1.5">
              <span className={`text-sm font-bold ${insights.cpl > client.thresholds.cpl ? 'text-red-600' : 'text-slate-800'}`}>
                {formatCurrency(insights.cpl)}
              </span>
              {cplVariation && (
                <span className={`text-xs font-medium ${!cplVariation ? '' : cplVariation.direction === 'down' ? 'text-green-600' : cplVariation.direction === 'up' ? 'text-red-500' : 'text-slate-400'}`}>
                  {cplVariation.direction === 'up' ? '↑' : cplVariation.direction === 'down' ? '↓' : '—'}
                  {Math.abs(cplVariation.percent).toFixed(0)}%
                </span>
              )}
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-500">Leads</span>
            <span className="text-sm font-semibold text-slate-700">{formatNumber(insights.leads)}</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-500">Dépenses</span>
            <span className="text-sm font-semibold text-slate-700">{formatCurrency(insights.spend)}</span>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-400">Aucune donnée</p>
      )}

      <div className="mt-3 pt-3 border-t border-slate-100">
        <span className="text-xs text-slate-400">{INDUSTRY_LABELS[client.industry]}</span>
      </div>
    </div>
  );
}

type SortOption = 'alerts' | 'spend' | 'cpl' | 'name';

export default function OverviewDashboard({ onSelectClient, onAddClient }: OverviewDashboardProps) {
  const { state, fetchAllClients, activeAlerts, getClientInsights } = useApp();
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<SortOption>('alerts');
  const [filterAlerts, setFilterAlerts] = useState(false);

  async function handleRefreshAll() {
    setLoading(true);
    await fetchAllClients();
    setLoading(false);
  }

  const globalStats = useMemo(() => {
    const totalSpend = state.clients.reduce((acc, c) => {
      const ins = getClientInsights(c.id);
      return acc + (ins?.spend ?? 0);
    }, 0);
    const totalLeads = state.clients.reduce((acc, c) => {
      const ins = getClientInsights(c.id);
      return acc + (ins?.leads ?? 0);
    }, 0);
    return { totalSpend, totalLeads, activeAlerts: activeAlerts.length };
  }, [state.clients, getClientInsights, activeAlerts]);

  const sortedClients = useMemo(() => {
    let clients = [...state.clients];
    if (filterAlerts) {
      clients = clients.filter(c => activeAlerts.some(a => a.clientId === c.id));
    }
    return clients.sort((a, b) => {
      const aAlerts = activeAlerts.filter(n => n.clientId === a.id);
      const bAlerts = activeAlerts.filter(n => n.clientId === b.id);
      switch (sort) {
        case 'alerts':
          return bAlerts.filter(n => n.priority === 'CRITICAL').length - aAlerts.filter(n => n.priority === 'CRITICAL').length
            || bAlerts.length - aAlerts.length;
        case 'spend':
          return (getClientInsights(b.id)?.spend ?? 0) - (getClientInsights(a.id)?.spend ?? 0);
        case 'cpl':
          return (getClientInsights(b.id)?.cpl ?? 0) - (getClientInsights(a.id)?.cpl ?? 0);
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
  }, [state.clients, sort, filterAlerts, activeAlerts, getClientInsights]);

  const criticalAlerts = activeAlerts.filter(a => a.priority === 'CRITICAL' && !a.read);

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Vue d'ensemble — Tous les clients</h1>
          <p className="text-sm text-slate-500">{state.clients.length} client{state.clients.length !== 1 ? 's' : ''} · Vérification automatique activée</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleRefreshAll} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Rafraîchir tout
          </button>
          <button onClick={onAddClient}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Nouveau client
          </button>
        </div>
      </div>

      {/* Global stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg"><Users className="w-4 h-4 text-blue-600" /></div>
          <div>
            <p className="text-xs text-slate-500">Clients actifs</p>
            <p className="text-lg font-bold text-slate-800">{state.clients.filter(c => c.status === 'ACTIVE').length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
          <div className="p-2 bg-red-100 rounded-lg"><AlertCircle className="w-4 h-4 text-red-600" /></div>
          <div>
            <p className="text-xs text-slate-500">Alertes actives</p>
            <p className="text-lg font-bold text-slate-800">{activeAlerts.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg"><TrendingUp className="w-4 h-4 text-green-600" /></div>
          <div>
            <p className="text-xs text-slate-500">Leads (période)</p>
            <p className="text-lg font-bold text-slate-800">{formatNumber(globalStats.totalLeads)}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
          <div className="p-2 bg-orange-100 rounded-lg"><DollarSign className="w-4 h-4 text-orange-600" /></div>
          <div>
            <p className="text-xs text-slate-500">Dépenses totales</p>
            <p className="text-lg font-bold text-slate-800">{formatCurrency(globalStats.totalSpend)}</p>
          </div>
        </div>
      </div>

      {/* Critical alerts summary */}
      {criticalAlerts.length > 0 && (
        <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <h3 className="font-semibold text-red-800">{criticalAlerts.length} alerte{criticalAlerts.length > 1 ? 's' : ''} critique{criticalAlerts.length > 1 ? 's' : ''} requérant action immédiate</h3>
          </div>
          <div className="space-y-1">
            {criticalAlerts.slice(0, 3).map(a => (
              <div key={a.id} className="flex items-center gap-2 text-sm text-red-700">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                <span className="font-medium">{a.clientName}</span>
                <span>—</span>
                <span>{a.message}</span>
              </div>
            ))}
            {criticalAlerts.length > 3 && <p className="text-xs text-red-600">+{criticalAlerts.length - 3} autres alertes...</p>}
          </div>
        </div>
      )}

      {/* Filters & sort */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Trier par:</span>
          {(['alerts', 'spend', 'cpl', 'name'] as SortOption[]).map(s => (
            <button key={s} onClick={() => setSort(s)}
              className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${sort === s ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
              {s === 'alerts' ? 'Alertes' : s === 'spend' ? 'Dépenses' : s === 'cpl' ? 'CPL' : 'Nom'}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
          <input type="checkbox" checked={filterAlerts} onChange={e => setFilterAlerts(e.target.checked)} className="rounded" />
          Seulement avec alertes
        </label>
      </div>

      {/* Client grid */}
      {state.clients.length === 0 ? (
        <div className="bg-white rounded-xl border-2 border-dashed border-slate-300 p-12 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-semibold text-slate-600 mb-2">Aucun client configuré</h3>
          <p className="text-sm text-slate-400 mb-4">Ajoutez votre premier client Meta Ads pour commencer le monitoring</p>
          <button onClick={onAddClient} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
            <Plus className="w-4 h-4 inline mr-1" /> Ajouter un client
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedClients.map(client => (
            <ClientCard key={client.id} client={client} onSelect={() => onSelectClient(client.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
