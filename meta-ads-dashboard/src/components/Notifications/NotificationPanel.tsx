import React, { useState } from 'react';
import { X, Bell, CheckCheck, Clock, ExternalLink, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Notification } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';

interface NotificationPanelProps {
  onClose: () => void;
  onGoToClient: (clientId: string) => void;
}

const PRIORITY_CONFIG = {
  CRITICAL: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50 border-red-200', label: 'CRITIQUE' },
  WARNING: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50 border-amber-200', label: 'ATTENTION' },
  INFO: { icon: Info, color: 'text-green-500', bg: 'bg-green-50 border-green-200', label: 'INFO' },
};

function NotificationItem({ notif, onRead, onSnooze, onResolve, onGoTo }: {
  notif: Notification;
  onRead: () => void;
  onSnooze: (hours: number) => void;
  onResolve: () => void;
  onGoTo: () => void;
}) {
  const [showSnooze, setShowSnooze] = useState(false);
  const config = PRIORITY_CONFIG[notif.priority];
  const Icon = config.icon;
  const isSnoozed = notif.snoozedUntil && new Date(notif.snoozedUntil) > new Date();

  if (isSnoozed) return null;

  return (
    <div className={`border rounded-lg p-3 mb-2 ${config.bg} ${notif.read ? 'opacity-70' : ''}`}>
      <div className="flex items-start gap-2">
        <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${config.color}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className={`text-xs font-bold ${config.color}`}>{config.label}</span>
            <span className="text-xs text-slate-400">{formatRelativeTime(notif.timestamp)}</span>
            {!notif.read && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />}
          </div>
          <p className="text-xs font-semibold text-slate-800 leading-tight">{notif.clientName}</p>
          <p className="text-xs text-slate-700 mt-0.5">{notif.message}</p>
          {notif.detail && <p className="text-xs text-slate-500 mt-0.5">{notif.detail}</p>}

          <div className="flex flex-wrap gap-1.5 mt-2">
            <button onClick={onGoTo} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium">
              <ExternalLink className="w-3 h-3" /> Voir détails
            </button>
            {!notif.read && (
              <button onClick={onRead} className="text-xs text-slate-500 hover:text-slate-700">
                Marquer lu
              </button>
            )}
            <button onClick={() => setShowSnooze(!showSnooze)} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
              <Clock className="w-3 h-3" /> Reporter
            </button>
            {!notif.resolved && (
              <button onClick={onResolve} className="text-xs text-slate-400 hover:text-slate-600">
                Résolu ✓
              </button>
            )}
          </div>

          {showSnooze && (
            <div className="flex gap-1.5 mt-1.5">
              {[1, 3, 24].map(h => (
                <button key={h} onClick={() => { onSnooze(h); setShowSnooze(false); }}
                  className="text-xs px-2 py-0.5 bg-white border border-slate-300 rounded hover:bg-slate-50">
                  {h === 1 ? '1h' : h === 3 ? '3h' : 'Demain'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NotificationPanel({ onClose, onGoToClient }: NotificationPanelProps) {
  const { state, markNotificationRead, markAllRead, snoozeNotification, resolveNotification, unreadCount } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread' | 'critical'>('all');

  const visible = state.notifications.filter(n => {
    if (n.resolved) return false;
    if (filter === 'unread') return !n.read;
    if (filter === 'critical') return n.priority === 'CRITICAL';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative w-96 bg-white shadow-xl flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-slate-50">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-slate-600" />
            <h2 className="font-semibold text-slate-800">Notifications</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full font-bold">
                {unreadCount}
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors">
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex border-b px-4">
          {(['all', 'unread', 'critical'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${filter === f ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {f === 'all' ? 'Toutes' : f === 'unread' ? 'Non lues' : 'Critiques'}
            </button>
          ))}
          <div className="flex-1" />
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 py-2">
              <CheckCheck className="w-3 h-3" /> Tout lire
            </button>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-3">
          {visible.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Aucune notification</p>
            </div>
          ) : (
            visible.map(notif => (
              <NotificationItem
                key={notif.id}
                notif={notif}
                onRead={() => markNotificationRead(notif.id)}
                onSnooze={(h) => snoozeNotification(notif.id, h)}
                onResolve={() => resolveNotification(notif.id)}
                onGoTo={() => { onGoToClient(notif.clientId); onClose(); }}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
