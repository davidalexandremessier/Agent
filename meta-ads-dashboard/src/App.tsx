import { useState, useEffect, useCallback } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/Layout/Header';
import OverviewDashboard from './components/Dashboard/OverviewDashboard';
import ClientDashboard from './components/Dashboard/ClientDashboard';
import ClientForm from './components/Clients/ClientForm';
import SettingsModal from './components/Auth/SettingsModal';
import PDFExport from './components/Export/PDFExport';
import AlertConfigModal from './components/Alerts/AlertConfigModal';
import type { Client } from './types';

type View = 'overview' | 'client';
type Modal = 'none' | 'add-client' | 'edit-client' | 'settings' | 'pdf' | 'alert-config';

function AppInner() {
  const { state, setActiveClient } = useApp();
  const [view, setView] = useState<View>('overview');
  const [modal, setModal] = useState<Modal>('none');
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'n' || e.key === 'N') {
        // N handled by header
      }
      if (e.key >= '1' && e.key <= '9') {
        const idx = parseInt(e.key) - 1;
        if (state.clients[idx]) {
          handleSelectClient(state.clients[idx].id);
        }
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [state.clients]);

  // Show toast on new critical alerts
  const prevNotifCount = useState(0);
  useEffect(() => {
    const critical = state.notifications.filter(n => !n.read && n.priority === 'CRITICAL');
    if (critical.length > 0 && critical.length > (prevNotifCount[0] ?? 0)) {
      toast.error(`${critical.length} alerte(s) critique(s) — vérifiez vos clients`, {
        position: 'top-right',
        autoClose: 5000,
      });
    }
    prevNotifCount[1](critical.length);
  }, [state.notifications]);

  const handleSelectClient = useCallback((clientId: string) => {
    setActiveClient(clientId);
    setView('client');
  }, [setActiveClient]);

  const handleOpenSettings = useCallback(() => setModal('settings'), []);
  const handleAddClient = useCallback(() => { setEditingClient(null); setModal('add-client'); }, []);

  const handleViewChange = useCallback((v: 'overview' | 'client') => {
    if (v === 'client' && !state.activeClientId) return;
    setView(v);
  }, [state.activeClientId]);

  const closeModal = useCallback(() => setModal('none'), []);

  const noToken = !state.settings.metaAccessToken;

  return (
    <div className="min-h-screen bg-slate-100">
      <Header
        onGoToClient={handleSelectClient}
        onOpenSettings={handleOpenSettings}
        currentView={view}
        onViewChange={handleViewChange}
      />

      {/* Token warning banner */}
      {noToken && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between">
          <p className="text-sm text-amber-800">
            ⚠️ Configurez votre Access Token Meta pour charger les données réelles.
          </p>
          <button onClick={handleOpenSettings} className="text-sm text-amber-700 font-semibold underline hover:text-amber-900">
            Configurer
          </button>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-5">
        {view === 'overview' ? (
          <OverviewDashboard
            onSelectClient={handleSelectClient}
            onAddClient={handleAddClient}
          />
        ) : (
          <ClientDashboard
            onExport={() => setModal('pdf')}
            onConfigAlerts={() => setModal('alert-config')}
            onBack={() => setView('overview')}
          />
        )}
      </main>

      {/* Modals */}
      {(modal === 'add-client' || modal === 'edit-client') && (
        <ClientForm client={editingClient ?? undefined} onClose={closeModal} />
      )}
      {modal === 'settings' && <SettingsModal onClose={closeModal} />}
      {modal === 'pdf' && state.activeClientId && (
        <PDFExport clientId={state.activeClientId} onClose={closeModal} />
      )}
      {modal === 'alert-config' && state.activeClientId && (
        <AlertConfigModal clientId={state.activeClientId} onClose={closeModal} />
      )}

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
