import React, { useState } from 'react';
import { Bell, RefreshCw, Search, Settings, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import NotificationPanel from '../Notifications/NotificationPanel';
import { DATE_PRESET_LABELS } from '../../utils/formatters';
import type { DatePreset } from '../../types';

interface HeaderProps {
  onGoToClient: (clientId: string) => void;
  onOpenSettings: () => void;
  currentView: 'overview' | 'client' | 'settings';
  onViewChange: (view: 'overview' | 'client') => void;
}

const PRESETS: DatePreset[] = ['today', 'yesterday', 'last_7d', 'last_30d', 'this_month', 'last_month', 'last_3_months'];

export default function Header({ onGoToClient, onOpenSettings, currentView, onViewChange }: HeaderProps) {
  const { state, setPreset, fetchAllClients, unreadCount } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const activeClient = state.clients.find(c => c.id === state.activeClientId);

  async function handleRefreshAll() {
    setLoading(true);
    await fetchAllClients();
    setLoading(false);
  }

  const criticalCount = state.notifications.filter(n => !n.read && !n.resolved && n.priority === 'CRITICAL').length;

  const filteredClients = search.length > 1
    ? state.clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.adAccountId.includes(search))
    : [];

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-40 shadow-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 mr-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center">
            <LayoutDashboard className="w-4 h-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-bold text-blue-900">Courtier Growth</div>
            <div className="text-xs text-slate-400">Meta Ads</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex items-center gap-1">
          <button
            onClick={() => onViewChange('overview')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${currentView === 'overview' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Vue d'ensemble
          </button>
          {activeClient && (
            <button
              onClick={() => onViewChange('client')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors max-w-36 truncate ${currentView === 'client' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {activeClient.name}
            </button>
          )}
        </nav>

        <div className="flex-1" />

        {/* Search */}
        <div className="relative">
          {showSearch ? (
            <div className="relative">
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                onBlur={() => { setShowSearch(false); setSearch(''); }}
                placeholder="Rechercher un client..."
                className="w-56 pl-3 pr-8 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              {filteredClients.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                  {filteredClients.map(c => (
                    <button key={c.id} onMouseDown={() => { onGoToClient(c.id); setShowSearch(false); setSearch(''); }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 truncate">
                      {c.name}
                      <span className="text-xs text-slate-400 ml-2">{c.adAccountId}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => setShowSearch(true)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
              <Search className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Period selector */}
        <div className="relative">
          <button onClick={() => setShowPresets(!showPresets)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600">
            <span>{DATE_PRESET_LABELS[state.currentPreset]}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {showPresets && (
            <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 min-w-48">
              {PRESETS.map(p => (
                <button key={p} onClick={() => { setPreset(p); setShowPresets(false); }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 ${state.currentPreset === p ? 'text-blue-600 font-medium' : 'text-slate-700'}`}>
                  {DATE_PRESET_LABELS[p]}
                </button>
              ))}
              <div className="absolute inset-0 hidden" onClick={() => setShowPresets(false)} />
            </div>
          )}
        </div>

        {/* Refresh */}
        <button onClick={handleRefreshAll} disabled={loading}
          className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-50 transition-colors"
          title="Rafraîchir tous les clients">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>

        {/* Notifications */}
        <button onClick={() => setShowNotifications(true)}
          className="relative p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full text-white text-[10px] font-bold px-1 ${criticalCount > 0 ? 'bg-red-500 animate-pulse' : 'bg-orange-400'}`}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Settings */}
        <button onClick={onOpenSettings} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
          <Settings className="w-4 h-4" />
        </button>
      </header>

      {showNotifications && (
        <NotificationPanel
          onClose={() => setShowNotifications(false)}
          onGoToClient={onGoToClient}
        />
      )}
    </>
  );
}
