import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type {
  Client, Notification, AppSettings, InsightsCache,
  AccountInsights, DatePreset, ClientStatus
} from '../types';
import { storage } from '../utils/storage';
import { fetchAccountInsights, previousPeriodRange } from '../services/metaAPI';
import { detectAlerts, sendDesktopNotification } from '../services/alertService';

interface AppState {
  clients: Client[];
  notifications: Notification[];
  settings: AppSettings;
  cache: InsightsCache;
  activeClientId: string | null;
  currentPreset: DatePreset;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
}

type Action =
  | { type: 'SET_CLIENTS'; payload: Client[] }
  | { type: 'ADD_CLIENT'; payload: Client }
  | { type: 'UPDATE_CLIENT'; payload: Client }
  | { type: 'DELETE_CLIENT'; payload: string }
  | { type: 'SET_ACTIVE_CLIENT'; payload: string | null }
  | { type: 'SET_NOTIFICATIONS'; payload: Notification[] }
  | { type: 'ADD_NOTIFICATIONS'; payload: Notification[] }
  | { type: 'MARK_READ'; payload: string }
  | { type: 'MARK_ALL_READ' }
  | { type: 'SNOOZE'; payload: { id: string; until: string } }
  | { type: 'RESOLVE'; payload: string }
  | { type: 'SET_SETTINGS'; payload: AppSettings }
  | { type: 'SET_CACHE'; payload: { clientId: string; preset: string; insights: AccountInsights } }
  | { type: 'SET_PRESET'; payload: DatePreset }
  | { type: 'SET_LOADING'; payload: { key: string; value: boolean } }
  | { type: 'SET_ERROR'; payload: { key: string; value: string } }
  | { type: 'UPDATE_CLIENT_STATUS'; payload: { id: string; status: ClientStatus } };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_CLIENTS':
      return { ...state, clients: action.payload };
    case 'ADD_CLIENT':
      return { ...state, clients: [...state.clients, action.payload] };
    case 'UPDATE_CLIENT':
      return { ...state, clients: state.clients.map(c => c.id === action.payload.id ? action.payload : c) };
    case 'DELETE_CLIENT':
      return { ...state, clients: state.clients.filter(c => c.id !== action.payload), activeClientId: state.activeClientId === action.payload ? null : state.activeClientId };
    case 'SET_ACTIVE_CLIENT':
      return { ...state, activeClientId: action.payload };
    case 'SET_NOTIFICATIONS':
      return { ...state, notifications: action.payload };
    case 'ADD_NOTIFICATIONS':
      return { ...state, notifications: [...action.payload, ...state.notifications] };
    case 'MARK_READ':
      return { ...state, notifications: state.notifications.map(n => n.id === action.payload ? { ...n, read: true } : n) };
    case 'MARK_ALL_READ':
      return { ...state, notifications: state.notifications.map(n => ({ ...n, read: true })) };
    case 'SNOOZE':
      return { ...state, notifications: state.notifications.map(n => n.id === action.payload.id ? { ...n, snoozedUntil: action.payload.until, read: true } : n) };
    case 'RESOLVE':
      return { ...state, notifications: state.notifications.map(n => n.id === action.payload ? { ...n, resolved: true, read: true } : n) };
    case 'SET_SETTINGS':
      return { ...state, settings: action.payload };
    case 'SET_CACHE': {
      const newCache = {
        ...state.cache,
        [action.payload.clientId]: {
          ...(state.cache[action.payload.clientId] || {}),
          [action.payload.preset]: action.payload.insights,
        },
      };
      return { ...state, cache: newCache };
    }
    case 'SET_PRESET':
      return { ...state, currentPreset: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: { ...state.loading, [action.payload.key]: action.payload.value } };
    case 'SET_ERROR':
      return { ...state, errors: { ...state.errors, [action.payload.key]: action.payload.value } };
    case 'UPDATE_CLIENT_STATUS':
      return { ...state, clients: state.clients.map(c => c.id === action.payload.id ? { ...c, status: action.payload.status } : c) };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  addClient: (client: Omit<Client, 'id' | 'createdAt' | 'status' | 'lastChecked' | 'nextCheck'>) => void;
  updateClient: (client: Client) => void;
  deleteClient: (id: string) => void;
  setActiveClient: (id: string | null) => void;
  updateSettings: (settings: AppSettings) => void;
  setPreset: (preset: DatePreset) => void;
  fetchClientData: (clientId: string, preset: DatePreset, force?: boolean) => Promise<void>;
  fetchAllClients: () => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
  snoozeNotification: (id: string, hours: number) => void;
  resolveNotification: (id: string) => void;
  getClientInsights: (clientId: string, preset?: DatePreset) => AccountInsights | null;
  getPreviousInsights: (clientId: string, preset?: DatePreset) => AccountInsights | null;
  unreadCount: number;
  activeAlerts: Notification[];
}

const AppContext = createContext<AppContextValue | null>(null);

const CACHE_TTL_MS = 15 * 60 * 1000;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    clients: storage.getClients(),
    notifications: storage.getNotifications(),
    settings: storage.getSettings(),
    cache: storage.getCache(),
    activeClientId: null,
    currentPreset: 'last_30d',
    loading: {},
    errors: {},
  });

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Persist to localStorage
  useEffect(() => { storage.saveClients(state.clients); }, [state.clients]);
  useEffect(() => { storage.saveNotifications(state.notifications); }, [state.notifications]);
  useEffect(() => { storage.saveSettings(state.settings); }, [state.settings]);
  useEffect(() => { storage.saveCache(state.cache); }, [state.cache]);

  const getClientInsights = useCallback((clientId: string, preset?: DatePreset): AccountInsights | null => {
    const p = preset || state.currentPreset;
    return state.cache[clientId]?.[p] ?? null;
  }, [state.cache, state.currentPreset]);

  const getPreviousInsights = useCallback((clientId: string, preset?: DatePreset): AccountInsights | null => {
    const p = preset || state.currentPreset;
    const prevKey = `prev_${p}`;
    return state.cache[clientId]?.[prevKey] ?? null;
  }, [state.cache, state.currentPreset]);

  const fetchClientData = useCallback(async (clientId: string, preset: DatePreset, force = false) => {
    const { settings, cache, clients, notifications } = state;
    if (!settings.metaAccessToken) return;

    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const cached = cache[clientId]?.[preset];
    if (!force && cached) {
      const age = Date.now() - new Date(cached.fetchedAt).getTime();
      if (age < CACHE_TTL_MS) return;
    }

    dispatch({ type: 'SET_LOADING', payload: { key: clientId, value: true } });
    dispatch({ type: 'SET_ERROR', payload: { key: clientId, value: '' } });

    try {
      const insights = await fetchAccountInsights(client.adAccountId, settings.metaAccessToken, preset);
      dispatch({ type: 'SET_CACHE', payload: { clientId, preset, insights } });

      const prevRange = previousPeriodRange(preset);
      const prevInsights = await fetchAccountInsights(client.adAccountId, settings.metaAccessToken, preset, prevRange);
      dispatch({ type: 'SET_CACHE', payload: { clientId, preset: `prev_${preset}`, insights: prevInsights } });

      const newAlerts = detectAlerts(client, insights, prevInsights, notifications);
      if (newAlerts.length > 0) {
        dispatch({ type: 'ADD_NOTIFICATIONS', payload: newAlerts });
        if (client.alertConfig.desktopNotifications) {
          const critical = newAlerts.filter(a => a.priority === 'CRITICAL');
          if (critical.length > 0) {
            sendDesktopNotification(
              `⚠️ Alertes critiques - ${client.name}`,
              critical.map(a => a.message).join('\n')
            );
          }
        }
      }

      dispatch({ type: 'UPDATE_CLIENT', payload: { ...client, lastChecked: new Date().toISOString(), status: 'ACTIVE' } });
    } catch {
      dispatch({ type: 'SET_ERROR', payload: { key: clientId, value: 'Erreur lors du chargement des données Meta' } });
      dispatch({ type: 'UPDATE_CLIENT_STATUS', payload: { id: clientId, status: 'ERROR' } });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: { key: clientId, value: false } });
    }
  }, [state]);

  const fetchAllClients = useCallback(async () => {
    const { clients, currentPreset } = state;
    await Promise.allSettled(clients.map(c => fetchClientData(c.id, currentPreset, true)));
  }, [state, fetchClientData]);

  // Polling
  useEffect(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(() => {
      const { clients, currentPreset, settings } = state;
      if (!settings.metaAccessToken) return;
      const now = Date.now();
      clients.forEach(client => {
        const lastChecked = client.lastChecked ? new Date(client.lastChecked).getTime() : 0;
        const freqMs = client.checkFrequency * 60 * 1000;
        if (now - lastChecked >= freqMs) {
          fetchClientData(client.id, currentPreset);
        }
      });
    }, 60 * 1000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [state.clients, state.currentPreset, state.settings.metaAccessToken]);

  const addClient = useCallback((data: Omit<Client, 'id' | 'createdAt' | 'status' | 'lastChecked' | 'nextCheck'>) => {
    const client: Client = {
      ...data,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      status: 'NO_DATA',
      lastChecked: null,
      nextCheck: null,
    };
    dispatch({ type: 'ADD_CLIENT', payload: client });
    dispatch({ type: 'SET_ACTIVE_CLIENT', payload: client.id });
    if (state.settings.metaAccessToken) {
      fetchClientData(client.id, state.currentPreset, true);
    }
  }, [state.settings.metaAccessToken, state.currentPreset, fetchClientData]);

  const updateClient = useCallback((client: Client) => {
    dispatch({ type: 'UPDATE_CLIENT', payload: client });
  }, []);

  const deleteClient = useCallback((id: string) => {
    dispatch({ type: 'DELETE_CLIENT', payload: id });
  }, []);

  const setActiveClient = useCallback((id: string | null) => {
    dispatch({ type: 'SET_ACTIVE_CLIENT', payload: id });
    if (id && state.settings.metaAccessToken) {
      fetchClientData(id, state.currentPreset);
    }
  }, [state.settings.metaAccessToken, state.currentPreset, fetchClientData]);

  const updateSettings = useCallback((settings: AppSettings) => {
    dispatch({ type: 'SET_SETTINGS', payload: settings });
  }, []);

  const setPreset = useCallback((preset: DatePreset) => {
    dispatch({ type: 'SET_PRESET', payload: preset });
    if (state.activeClientId && state.settings.metaAccessToken) {
      fetchClientData(state.activeClientId, preset, true);
    }
  }, [state.activeClientId, state.settings.metaAccessToken, fetchClientData]);

  const markNotificationRead = useCallback((id: string) => {
    dispatch({ type: 'MARK_READ', payload: id });
  }, []);

  const markAllRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_READ' });
  }, []);

  const snoozeNotification = useCallback((id: string, hours: number) => {
    const until = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    dispatch({ type: 'SNOOZE', payload: { id, until } });
  }, []);

  const resolveNotification = useCallback((id: string) => {
    dispatch({ type: 'RESOLVE', payload: id });
  }, []);

  const unreadCount = state.notifications.filter(n => !n.read && !n.resolved && (!n.snoozedUntil || new Date(n.snoozedUntil) < new Date())).length;
  const activeAlerts = state.notifications.filter(n => !n.resolved && (!n.snoozedUntil || new Date(n.snoozedUntil) < new Date()));

  return (
    <AppContext.Provider value={{
      state,
      addClient,
      updateClient,
      deleteClient,
      setActiveClient,
      updateSettings,
      setPreset,
      fetchClientData,
      fetchAllClients,
      markNotificationRead,
      markAllRead,
      snoozeNotification,
      resolveNotification,
      getClientInsights,
      getPreviousInsights,
      unreadCount,
      activeAlerts,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
