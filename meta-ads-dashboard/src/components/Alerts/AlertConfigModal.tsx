import { useState } from 'react';
import { X, Save, Bell } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FREQUENCY_LABELS } from '../../utils/formatters';
import type { CheckFrequency, Client } from '../../types';

interface AlertConfigModalProps {
  clientId: string;
  onClose: () => void;
}

function AlertConfigInner({ client, onClose }: { client: Client; onClose: () => void }) {
  const { updateClient } = useApp();
  const [thresholds, setThresholds] = useState({ ...client.thresholds });
  const [alertConfig, setAlertConfig] = useState({ ...client.alertConfig });
  const [checkFrequency, setCheckFrequency] = useState<CheckFrequency>(client.checkFrequency);

  function handleSave() {
    updateClient({ ...client, thresholds, alertConfig, checkFrequency });
    onClose();
  }

  const frequencies: CheckFrequency[] = [60, 180, 360, 720, 1440];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-slate-600" />
            <h2 className="text-base font-bold text-slate-800">Alertes — {client.name}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Seuils d'alerte</h3>
            <div className="space-y-3">
              {[
                { key: 'cpl', label: 'CPL maximum ($)', enabled: 'cplEnabled', suffix: '$' },
                { key: 'cpm', label: 'CPM maximum ($)', enabled: 'cpmEnabled', suffix: '$' },
                { key: 'conversionRate', label: 'Taux de conversion minimum (%)', enabled: 'conversionEnabled', suffix: '%' },
                { key: 'dailyBudget', label: 'Budget quotidien ($)', enabled: 'budgetEnabled', suffix: '$' },
              ].map(({ key, label, enabled, suffix }) => (
                <div key={key} className="flex items-center gap-3">
                  <input type="checkbox"
                    checked={alertConfig[enabled as keyof typeof alertConfig] as boolean}
                    onChange={e => setAlertConfig(a => ({ ...a, [enabled]: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded flex-shrink-0" />
                  <label className="text-sm text-slate-700 flex-1">{label}</label>
                  <div className="relative w-28">
                    <input type="number" step="0.01" min="0"
                      value={thresholds[key as keyof typeof thresholds] ?? ''}
                      onChange={e => setThresholds(t => ({ ...t, [key]: Number(e.target.value) }))}
                      className="w-full pl-3 pr-6 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">{suffix}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Fréquence de vérification</h3>
            <div className="grid grid-cols-1 gap-2">
              {frequencies.map(f => (
                <label key={f} className="flex items-center gap-3 cursor-pointer">
                  <input type="radio" name="freq" value={f} checked={checkFrequency === f}
                    onChange={() => setCheckFrequency(f)} className="text-blue-600" />
                  <span className="text-sm text-slate-700">{FREQUENCY_LABELS[f]}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Mode de notification</h3>
            <div className="space-y-2">
              {[
                { key: 'desktopNotifications', label: 'Notifications bureau' },
                { key: 'soundEnabled', label: 'Son pour alertes critiques' },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox"
                    checked={alertConfig[key as keyof typeof alertConfig] as boolean}
                    onChange={e => setAlertConfig(a => ({ ...a, [key]: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded" />
                  <span className="text-sm text-slate-700">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-4 border-t bg-slate-50 rounded-b-2xl">
          <button onClick={onClose} className="px-4 py-2 border border-slate-300 text-sm rounded-lg hover:bg-slate-50">Annuler</button>
          <button onClick={handleSave} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
            <Save className="w-4 h-4" /> Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AlertConfigModal({ clientId, onClose }: AlertConfigModalProps) {
  const { state } = useApp();
  const client = state.clients.find(c => c.id === clientId);
  if (!client) return null;
  return <AlertConfigInner client={client} onClose={onClose} />;
}
