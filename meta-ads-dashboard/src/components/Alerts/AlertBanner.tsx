import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, ChevronDown, ChevronUp, X, Clock } from 'lucide-react';
import type { Notification } from '../../types';
import { useApp } from '../../context/AppContext';

interface AlertBannerProps {
  clientId: string;
}

export default function AlertBanner({ clientId }: AlertBannerProps) {
  const { activeAlerts, snoozeNotification, resolveNotification } = useApp();
  const [expanded, setExpanded] = useState(true);

  const clientAlerts = activeAlerts.filter(a => a.clientId === clientId && !a.read);
  const critical = clientAlerts.filter(a => a.priority === 'CRITICAL');
  const warnings = clientAlerts.filter(a => a.priority === 'WARNING');

  if (clientAlerts.length === 0) return null;

  const hasCritical = critical.length > 0;

  return (
    <div className={`rounded-xl border-2 mb-4 overflow-hidden ${hasCritical ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50'}`}>
      <button
        className="w-full flex items-center gap-3 px-4 py-3"
        onClick={() => setExpanded(!expanded)}
      >
        {hasCritical
          ? <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          : <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
        }
        <span className={`font-semibold text-sm ${hasCritical ? 'text-red-800' : 'text-amber-800'}`}>
          {critical.length > 0 && `${critical.length} alerte${critical.length > 1 ? 's' : ''} critique${critical.length > 1 ? 's' : ''}`}
          {critical.length > 0 && warnings.length > 0 && ' · '}
          {warnings.length > 0 && `${warnings.length} avertissement${warnings.length > 1 ? 's' : ''}`}
        </span>
        <div className="flex-1" />
        {expanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
      </button>

      {expanded && (
        <div className="border-t border-slate-200 divide-y divide-slate-200">
          {[...critical, ...warnings].map(alert => (
            <div key={alert.id} className="px-4 py-3 flex items-start gap-3">
              {alert.priority === 'CRITICAL'
                ? <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                : <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              }
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800">{alert.message}</p>
                {alert.detail && <p className="text-xs text-slate-600 mt-0.5">{alert.detail}</p>}
                {alert.campaignName && <p className="text-xs text-slate-500 mt-0.5">Campagne: {alert.campaignName}</p>}
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => snoozeNotification(alert.id, 1)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 px-2 py-1 rounded border border-slate-300 bg-white">
                  <Clock className="w-3 h-3" /> 1h
                </button>
                <button onClick={() => resolveNotification(alert.id)}
                  className="text-xs text-slate-500 hover:text-slate-700 px-2 py-1 rounded border border-slate-300 bg-white">
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
