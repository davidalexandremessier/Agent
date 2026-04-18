import React, { useState } from 'react';
import { X, Key, Save, ExternalLink, CheckCircle, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { validateToken } from '../../services/metaAPI';
import { requestDesktopPermission } from '../../services/alertService';
import { formatDate } from '../../utils/formatters';

interface SettingsModalProps {
  onClose: () => void;
}

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const { state, updateSettings } = useApp();
  const [form, setForm] = useState({ ...state.settings });
  const [validating, setValidating] = useState(false);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [tokenError, setTokenError] = useState('');
  const [saved, setSaved] = useState(false);

  async function handleValidateToken() {
    if (!form.metaAccessToken) return;
    setValidating(true);
    setTokenError('');
    try {
      const result = await validateToken(form.metaAccessToken);
      setTokenValid(result.valid);
      if (result.valid) {
        setForm(f => ({ ...f, tokenExpiresAt: result.expiresAt }));
      } else {
        setTokenError('Token invalide ou expiré. Veuillez générer un nouveau token.');
      }
    } catch {
      setTokenError('Erreur de connexion à l\'API Meta. Vérifiez votre connexion internet.');
      setTokenValid(false);
    } finally {
      setValidating(false);
    }
  }

  function handleSave() {
    updateSettings(form);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1000);
  }

  function handleRequestNotifPermission() {
    requestDesktopPermission();
  }

  const tokenExpiringSoon = form.tokenExpiresAt
    ? new Date(form.tokenExpiresAt).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000
    : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="text-lg font-bold text-slate-800">Paramètres</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Meta API Token */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Key className="w-4 h-4 text-slate-600" />
              <h3 className="text-sm font-semibold text-slate-700">Connexion à l'API Meta</h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Access Token</label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={form.metaAccessToken}
                    onChange={e => { setForm(f => ({ ...f, metaAccessToken: e.target.value })); setTokenValid(null); }}
                    placeholder="EAA..."
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <button onClick={handleValidateToken} disabled={validating || !form.metaAccessToken}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap">
                    {validating ? 'Vérification...' : 'Tester'}
                  </button>
                </div>

                {tokenValid === true && (
                  <div className="flex items-center gap-1.5 text-green-600 text-xs mt-1.5">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Token valide {form.tokenExpiresAt && `· Expire le ${formatDate(form.tokenExpiresAt)}`}
                  </div>
                )}
                {tokenValid === false && (
                  <div className="flex items-center gap-1.5 text-red-600 text-xs mt-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {tokenError}
                  </div>
                )}
                {tokenExpiringSoon && form.tokenExpiresAt && (
                  <div className="flex items-center gap-1.5 text-amber-600 text-xs mt-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Token expire bientôt ({formatDate(form.tokenExpiresAt)})
                  </div>
                )}
              </div>

              <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 space-y-1.5">
                <p className="font-medium text-slate-700">Comment obtenir un token:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Créez une application sur developers.facebook.com</li>
                  <li>Ajoutez les permissions: <code className="bg-slate-200 px-1 rounded">ads_read</code> et <code className="bg-slate-200 px-1 rounded">ads_management</code></li>
                  <li>Générez un token utilisateur long-terme via l'Explorateur d'API</li>
                </ol>
                <a href="https://developers.facebook.com/tools/explorer" target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-blue-600 hover:text-blue-800 mt-2">
                  <ExternalLink className="w-3 h-3" /> Ouvrir l'Explorateur Meta
                </a>
              </div>
            </div>
          </section>

          {/* Notifications */}
          <section>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Notifications</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-700">Notifications bureau</p>
                  <p className="text-xs text-slate-400">Alertes critiques même quand l'onglet est en arrière-plan</p>
                </div>
                <button onClick={handleRequestNotifPermission}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600">
                  Activer
                </button>
              </div>
              <label className="flex items-center gap-3">
                <input type="checkbox" checked={form.soundNotifications}
                  onChange={e => setForm(f => ({ ...f, soundNotifications: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 rounded" />
                <div>
                  <p className="text-sm text-slate-700">Son pour alertes critiques</p>
                </div>
              </label>
            </div>
          </section>

          {/* Display */}
          <section>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Affichage</h3>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={form.darkMode}
                onChange={e => setForm(f => ({ ...f, darkMode: e.target.checked }))}
                className="w-4 h-4 text-blue-600 rounded" />
              <span className="text-sm text-slate-700">Mode sombre (à venir)</span>
            </label>
          </section>
        </div>

        <div className="flex justify-end gap-3 p-5 border-t bg-slate-50 rounded-b-2xl">
          <button onClick={onClose} className="px-4 py-2 border border-slate-300 text-sm rounded-lg hover:bg-slate-50">
            Annuler
          </button>
          <button onClick={handleSave} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
            {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Enregistré!' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}
