import React, { useRef, useState } from 'react';
import { X, Download, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatNumber, formatPercent, formatDate, DATE_PRESET_LABELS } from '../../utils/formatters';
import type { AccountInsights, Client } from '../../types';

interface PDFExportProps {
  clientId: string;
  onClose: () => void;
}

function ReportPreview({ client, insights, prevInsights, notes }: {
  client: Client;
  insights: AccountInsights;
  prevInsights: AccountInsights | null;
  notes: string;
}) {
  const cplOk = insights.cpl <= client.thresholds.cpl || insights.cpl === 0;
  const cpmOk = insights.cpm <= client.thresholds.cpm;
  const convOk = insights.conversionRate >= client.thresholds.conversionRate;

  const recommendations = [
    !cplOk && 'CPL élevé: Considérer l\'optimisation des audiences et des créatifs publicitaires.',
    insights.linkCtr < 1 && 'CTR faible: Tester de nouveaux visuels et messages publicitaires.',
    !convOk && 'Taux de conversion faible: Revoir la page de destination et les formulaires.',
    insights.cpm > client.thresholds.cpm && 'CPM élevé: Élargir l\'audience cible ou réduire la pression publicitaire.',
  ].filter(Boolean) as string[];

  return (
    <div className="bg-white" style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#1e293b' }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)', padding: '24px', color: 'white', borderRadius: '8px 8px 0 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Courtier Growth</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>Rapport Meta Ads — {client.name}</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: 11, opacity: 0.8 }}>
            <div>Période: {DATE_PRESET_LABELS[insights.period]}</div>
            <div>Généré le {formatDate(new Date().toISOString())}</div>
          </div>
        </div>
      </div>

      {/* Metrics summary */}
      <div style={{ padding: '20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {[
            { label: 'CPL', value: formatCurrency(insights.cpl), alert: !cplOk },
            { label: 'Leads', value: formatNumber(insights.leads), alert: false },
            { label: 'Dépenses', value: formatCurrency(insights.spend), alert: false },
            { label: 'Conv. Rate', value: formatPercent(insights.conversionRate), alert: !convOk },
          ].map(({ label, value, alert }) => (
            <div key={label} style={{ background: 'white', padding: 12, borderRadius: 8, border: `2px solid ${alert ? '#fca5a5' : '#e2e8f0'}`, textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' }}>{label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: alert ? '#dc2626' : '#1e293b' }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Campaigns table */}
      {insights.campaigns.length > 0 && (
        <div style={{ padding: '20px' }}>
          <div style={{ fontWeight: 600, marginBottom: 12, color: '#374151' }}>Performance par campagne</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                {['Campagne', 'Statut', 'Dépenses', 'Leads', 'CPL', 'CTR'].map(h => (
                  <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 10, textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {insights.campaigns.slice(0, 10).map((c, i) => (
                <tr key={c.campaignId} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 === 0 ? 'white' : '#f8fafc' }}>
                  <td style={{ padding: '7px 10px', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.campaignName}</td>
                  <td style={{ padding: '7px 10px' }}><span style={{ padding: '2px 6px', borderRadius: 4, fontSize: 10, background: c.status === 'ACTIVE' ? '#dcfce7' : '#f1f5f9', color: c.status === 'ACTIVE' ? '#16a34a' : '#64748b' }}>{c.status === 'ACTIVE' ? 'Actif' : 'Pause'}</span></td>
                  <td style={{ padding: '7px 10px', fontFamily: 'monospace' }}>{formatCurrency(c.spend)}</td>
                  <td style={{ padding: '7px 10px', fontWeight: 600 }}>{formatNumber(c.leads)}</td>
                  <td style={{ padding: '7px 10px', fontFamily: 'monospace', color: c.cpl > client.thresholds.cpl ? '#dc2626' : 'inherit' }}>{c.cpl > 0 ? formatCurrency(c.cpl) : '—'}</td>
                  <td style={{ padding: '7px 10px', fontFamily: 'monospace' }}>{formatPercent(c.linkCtr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div style={{ padding: '0 20px 20px' }}>
          <div style={{ fontWeight: 600, marginBottom: 8, color: '#374151' }}>Recommandations</div>
          <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: 12 }}>
            {recommendations.map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: i < recommendations.length - 1 ? 8 : 0 }}>
                <span>•</span><span>{r}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom notes */}
      {notes && (
        <div style={{ padding: '0 20px 20px' }}>
          <div style={{ fontWeight: 600, marginBottom: 8, color: '#374151' }}>Notes personnalisées</div>
          <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: 12, whiteSpace: 'pre-wrap' }}>{notes}</div>
        </div>
      )}

      {/* Footer */}
      <div style={{ padding: 16, background: '#1e3a8a', color: 'white', borderRadius: '0 0 8px 8px', display: 'flex', justifyContent: 'space-between', fontSize: 10, opacity: 0.9 }}>
        <span>Courtier Growth — Rapport confidentiel</span>
        <span>{formatDate(new Date().toISOString())}</span>
      </div>
    </div>
  );
}

export default function PDFExport({ clientId, onClose }: PDFExportProps) {
  const { state, getClientInsights, getPreviousInsights } = useApp();
  const [notes, setNotes] = useState('');
  const [exporting, setExporting] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const client = state.clients.find(c => c.id === clientId);
  const insights = getClientInsights(clientId);
  const prevInsights = getPreviousInsights(clientId);

  if (!client || !insights) return null;

  async function handleExport() {
    setExporting(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');

      if (!previewRef.current) return;
      const canvas = await html2canvas(previewRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`rapport-${client!.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (err) {
      console.error('Erreur export PDF:', err);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-slate-600" />
            <h2 className="text-lg font-bold text-slate-800">Exporter le rapport PDF</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes personnalisées (optionnel)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Ajoutez des commentaires ou recommandations spécifiques à ce rapport..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" />
          </div>

          <div className="border rounded-xl overflow-hidden">
            <div className="bg-slate-100 px-3 py-2 text-xs text-slate-500 font-medium">Aperçu du rapport</div>
            <div className="overflow-auto max-h-96 p-2">
              <div ref={previewRef} className="min-w-[600px]">
                <ReportPreview client={client} insights={insights} prevInsights={prevInsights} notes={notes} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-4 border-t bg-slate-50 rounded-b-2xl">
          <button onClick={onClose} className="px-4 py-2 border border-slate-300 text-sm rounded-lg hover:bg-slate-50">Fermer</button>
          <button onClick={handleExport} disabled={exporting}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50">
            <Download className="w-4 h-4" /> {exporting ? 'Génération...' : 'Télécharger PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
