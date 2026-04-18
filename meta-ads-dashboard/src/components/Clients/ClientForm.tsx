import React, { useState } from 'react';
import { X, Save, Trash2, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Client, Industry, CheckFrequency } from '../../types';
import { THRESHOLD_TEMPLATES } from '../../utils/thresholdTemplates';
import { INDUSTRY_LABELS, FREQUENCY_LABELS } from '../../utils/formatters';

interface ClientFormProps {
  client?: Client;
  onClose: () => void;
}

const DEFAULT_THRESHOLDS = {
  cpl: 15,
  cpm: 25,
  conversionRate: 15,
  dailyBudget: 200,
  minLeadsPerDay: null,
  ctrDropPercent: 40,
  spendSpikeMultiplier: 2,
};

const DEFAULT_ALERT_CONFIG = {
  cplEnabled: true,
  cpmEnabled: true,
  conversionEnabled: true,
  budgetEnabled: true,
  leadsEnabled: false,
  desktopNotifications: true,
  soundEnabled: false,
};

export default function ClientForm({ client, onClose }: ClientFormProps) {
  const { addClient, updateClient, deleteClient } = useApp();
  const isEdit = !!client;

  const [form, setForm] = useState({
    name: client?.name ?? '',
    adAccountId: client?.adAccountId ?? '',
    industry: (client?.industry ?? 'real_estate') as Industry,
    checkFrequency: (client?.checkFrequency ?? 180) as CheckFrequency,
    emergencyContact: client?.emergencyContact ?? '',
    notes: client?.notes ?? '',
    currency: client?.currency ?? 'CAD',
    thresholds: client?.thresholds ?? { ...DEFAULT_THRESHOLDS },
    alertConfig: client?.alertConfig ?? { ...DEFAULT_ALERT_CONFIG },
  });

  const [activeTab, setActiveTab] = useState<'general' | 'thresholds' | 'alerts'>('general');
  const [confirmDelete, setConfirmDelete] = useState(false);

  function applyTemplate(templateId: string) {
    const tmpl = THRESHOLD_TEMPLATES.find(t => t.id === templateId);
    if (tmpl) {
      setForm(f => ({ ...f, thresholds: { ...tmpl.thresholds }, industry: tmpl.industry }));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const accountId = form.adAccountId.startsWith('act_') ? form.adAccountId : `act_${form.adAccountId}`;
    if (isEdit && client) {
      updateClient({ ...client, ...form, adAccountId: accountId });
    } else {
      addClient({ ...form, adAccountId: accountId });
    }
    onClose();
  }

  function handleDelete() {
    if (client) {
      deleteClient(client.id);
      onClose();
    }
  }

  const industries: Industry[] = ['real_estate', 'services_b2b', 'ecommerce', 'healthcare', 'finance', 'education', 'other'];
  const frequencies: CheckFrequency[] = [60, 180, 360, 720, 1440];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="text-lg font-bold text-slate-800">
            {isEdit ? `Modifier ${client.name}` : 'Nouveau client'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b px-5">
          {(['general', 'thresholds', 'alerts'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {tab === 'general' ? 'Informations' : tab === 'thresholds' ? 'Seuils d\'alerte' : 'Notifications'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-4">

            {activeTab === 'general' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nom du client *</label>
                  <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Agence Dupont" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">ID du compte publicitaire Meta *</label>
                  <div className="flex gap-2">
                    <span className="flex items-center px-3 py-2 bg-slate-100 border border-slate-300 rounded-l-lg text-sm text-slate-500 border-r-0">act_</span>
                    <input required value={form.adAccountId.replace(/^act_/, '')}
                      onChange={e => setForm(f => ({ ...f, adAccountId: e.target.value }))}
                      placeholder="123456789" className="flex-1 px-3 py-2 border border-slate-300 rounded-r-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Trouvez l'ID dans Business Manager → Paramètres → Comptes publicitaires</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Industrie</label>
                    <select value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value as Industry }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                      {industries.map(i => <option key={i} value={i}>{INDUSTRY_LABELS[i]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Vérification automatique</label>
                    <select value={form.checkFrequency} onChange={e => setForm(f => ({ ...f, checkFrequency: Number(e.target.value) as CheckFrequency }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                      {frequencies.map(f => <option key={f} value={f}>{FREQUENCY_LABELS[f]}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact d'urgence</label>
                  <input value={form.emergencyContact} onChange={e => setForm(f => ({ ...f, emergencyContact: e.target.value }))}
                    placeholder="email@exemple.com ou +1 514 555 0000" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                  <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    rows={3} placeholder="Informations utiles sur ce client..." className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" />
                </div>
              </>
            )}

            {activeTab === 'thresholds' && (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-blue-700 mb-2">Templates de seuils</p>
                  <div className="flex flex-wrap gap-2">
                    {THRESHOLD_TEMPLATES.map(t => (
                      <button key={t.id} type="button" onClick={() => applyTemplate(t.id)}
                        className="px-3 py-1.5 text-xs bg-white border border-blue-300 text-blue-700 rounded-lg hover:bg-blue-100 font-medium">
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { key: 'cpl', label: 'CPL maximum ($)', suffix: '$', type: 'number' },
                    { key: 'cpm', label: 'CPM maximum ($)', suffix: '$', type: 'number' },
                    { key: 'conversionRate', label: 'Taux de conversion min. (%)', suffix: '%', type: 'number' },
                    { key: 'dailyBudget', label: 'Budget quotidien max. ($)', suffix: '$', type: 'number' },
                  ].map(({ key, label, suffix }) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.thresholds[key as keyof typeof form.thresholds] ?? ''}
                          onChange={e => setForm(f => ({ ...f, thresholds: { ...f.thresholds, [key]: Number(e.target.value) } }))}
                          className="w-full pl-3 pr-8 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{suffix}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeTab === 'alerts' && (
              <>
                <div className="space-y-3">
                  <p className="text-sm font-medium text-slate-700">Activer les alertes pour:</p>
                  {[
                    { key: 'cplEnabled', label: `CPL supérieur à $${form.thresholds.cpl}` },
                    { key: 'cpmEnabled', label: `CPM supérieur à $${form.thresholds.cpm}` },
                    { key: 'conversionEnabled', label: `Taux de conversion sous ${form.thresholds.conversionRate}%` },
                    { key: 'budgetEnabled', label: `Budget quotidien ($${form.thresholds.dailyBudget}) dépassé` },
                    { key: 'leadsEnabled', label: 'Alerte si peu de leads' },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox"
                        checked={form.alertConfig[key as keyof typeof form.alertConfig] as boolean}
                        onChange={e => setForm(f => ({ ...f, alertConfig: { ...f.alertConfig, [key]: e.target.checked } }))}
                        className="w-4 h-4 text-blue-600 rounded" />
                      <span className="text-sm text-slate-700">{label}</span>
                    </label>
                  ))}

                  <div className="border-t pt-3 mt-3">
                    <p className="text-sm font-medium text-slate-700 mb-3">Mode de notification:</p>
                    {[
                      { key: 'desktopNotifications', label: 'Notifications bureau (navigateur)' },
                      { key: 'soundEnabled', label: 'Son pour alertes critiques' },
                    ].map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-3 cursor-pointer mb-2">
                        <input type="checkbox"
                          checked={form.alertConfig[key as keyof typeof form.alertConfig] as boolean}
                          onChange={e => setForm(f => ({ ...f, alertConfig: { ...f.alertConfig, [key]: e.target.checked } }))}
                          className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700">Les notifications par email (Phase 2) nécessitent une configuration serveur. Contactez l'équipe technique.</p>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-5 border-t bg-slate-50 rounded-b-2xl">
            {isEdit ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-red-600">Confirmer la suppression?</span>
                  <button type="button" onClick={handleDelete} className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700">Supprimer</button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 border border-slate-300 text-sm rounded-lg hover:bg-slate-50">Annuler</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-700">
                  <Trash2 className="w-4 h-4" /> Supprimer le client
                </button>
              )
            ) : <div />}

            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 text-sm rounded-lg hover:bg-slate-50">
                Annuler
              </button>
              <button type="submit" className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
                <Save className="w-4 h-4" /> {isEdit ? 'Enregistrer' : 'Créer le client'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
