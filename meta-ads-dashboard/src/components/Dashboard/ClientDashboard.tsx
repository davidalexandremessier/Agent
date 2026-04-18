import React from 'react';
import { RefreshCw, Download, Settings2, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import MetricCard from './MetricCard';
import TrendChart from './TrendChart';
import CampaignTable from './CampaignTable';
import AlertBanner from '../Alerts/AlertBanner';
import { formatCurrency, formatNumber, formatPercent, formatRelativeTime } from '../../utils/formatters';

interface ClientDashboardProps {
  onExport: () => void;
  onConfigAlerts: () => void;
  onBack: () => void;
}

export default function ClientDashboard({ onExport, onConfigAlerts, onBack }: ClientDashboardProps) {
  const { state, getClientInsights, getPreviousInsights, fetchClientData } = useApp();

  const client = state.clients.find(c => c.id === state.activeClientId);
  if (!client) return null;

  const insights = getClientInsights(client.id);
  const prevInsights = getPreviousInsights(client.id);
  const isLoading = state.loading[client.id] ?? false;
  const error = state.errors[client.id];

  function handleRefresh() {
    fetchClientData(client!.id, state.currentPreset, true);
  }

  const cardColor = (value: number, threshold: number, higherIsBetter: boolean): 'default' | 'red' | 'green' | 'amber' => {
    if (value === 0) return 'default';
    if (higherIsBetter) {
      return value >= threshold ? 'green' : value >= threshold * 0.7 ? 'amber' : 'red';
    } else {
      return value <= threshold ? 'green' : value <= threshold * 1.2 ? 'amber' : 'red';
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-header */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="w-4 h-4" /> Vue d'ensemble
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-slate-800 truncate">{client.name}</h1>
          <p className="text-xs text-slate-400">{client.adAccountId} {client.lastChecked && `· Mis à jour ${formatRelativeTime(client.lastChecked)}`}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onConfigAlerts} className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600">
            <Settings2 className="w-4 h-4" /> Alertes
          </button>
          <button onClick={onExport} className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600">
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button onClick={handleRefresh} disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Chargement...' : 'Actualiser'}
          </button>
        </div>
      </div>

      {/* Alert banner */}
      <AlertBanner clientId={client.id} />

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Metrics grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Coût par lead (CPL)"
          value={insights ? formatCurrency(insights.cpl) : '—'}
          rawValue={insights?.cpl}
          previousValue={prevInsights?.cpl}
          thresholdValue={client.thresholds.cpl}
          thresholdLabel={`Seuil: ${formatCurrency(client.thresholds.cpl)}`}
          higherIsBetter={false}
          loading={isLoading}
          color={insights ? cardColor(insights.cpl, client.thresholds.cpl, false) : 'default'}
        />
        <MetricCard
          label="CPM"
          value={insights ? formatCurrency(insights.cpm) : '—'}
          rawValue={insights?.cpm}
          previousValue={prevInsights?.cpm}
          thresholdValue={client.thresholds.cpm}
          thresholdLabel={`Seuil: ${formatCurrency(client.thresholds.cpm)}`}
          higherIsBetter={false}
          loading={isLoading}
          color={insights ? cardColor(insights.cpm, client.thresholds.cpm, false) : 'default'}
        />
        <MetricCard
          label="Leads"
          value={insights ? formatNumber(insights.leads) : '—'}
          rawValue={insights?.leads}
          previousValue={prevInsights?.leads}
          higherIsBetter={true}
          loading={isLoading}
        />
        <MetricCard
          label="Taux de conversion"
          value={insights ? formatPercent(insights.conversionRate) : '—'}
          rawValue={insights?.conversionRate}
          previousValue={prevInsights?.conversionRate}
          thresholdValue={client.thresholds.conversionRate}
          thresholdLabel={`Min: ${client.thresholds.conversionRate}%`}
          higherIsBetter={true}
          loading={isLoading}
          color={insights ? cardColor(insights.conversionRate, client.thresholds.conversionRate, true) : 'default'}
        />
        <MetricCard
          label="Dépenses totales"
          value={insights ? formatCurrency(insights.spend) : '—'}
          rawValue={insights?.spend}
          previousValue={prevInsights?.spend}
          thresholdValue={client.thresholds.dailyBudget}
          thresholdLabel={`Budget: ${formatCurrency(client.thresholds.dailyBudget)}`}
          higherIsBetter={false}
          loading={isLoading}
        />
        <MetricCard
          label="CTR (lien)"
          value={insights ? formatPercent(insights.linkCtr) : '—'}
          rawValue={insights?.linkCtr}
          previousValue={prevInsights?.linkCtr}
          higherIsBetter={true}
          loading={isLoading}
        />
        <MetricCard
          label="Impressions"
          value={insights ? formatNumber(insights.impressions) : '—'}
          rawValue={insights?.impressions}
          previousValue={prevInsights?.impressions}
          higherIsBetter={true}
          loading={isLoading}
        />
        <MetricCard
          label="Clics (lien)"
          value={insights ? formatNumber(insights.inlineLinkClicks) : '—'}
          rawValue={insights?.inlineLinkClicks}
          previousValue={prevInsights?.inlineLinkClicks}
          higherIsBetter={true}
          loading={isLoading}
        />
      </div>

      {/* Chart */}
      {insights && insights.dailyBreakdown.length > 0 && (
        <TrendChart data={insights.dailyBreakdown} cplThreshold={client.thresholds.cpl} />
      )}

      {isLoading && !insights && (
        <div className="bg-white rounded-xl border border-slate-200 h-72 flex items-center justify-center">
          <div className="text-center text-slate-400">
            <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin" />
            <p className="text-sm">Chargement des données Meta Ads...</p>
          </div>
        </div>
      )}

      {!isLoading && !insights && !error && (
        <div className="bg-white rounded-xl border border-slate-200 h-48 flex items-center justify-center">
          <div className="text-center text-slate-400">
            <p className="text-sm mb-3">Aucune donnée disponible</p>
            <button onClick={handleRefresh} className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
              Charger les données
            </button>
          </div>
        </div>
      )}

      {/* Campaign table */}
      {insights && insights.campaigns.length > 0 && (
        <CampaignTable campaigns={insights.campaigns} client={client} />
      )}
    </div>
  );
}
