import type { Client, Notification, AppSettings, InsightsCache } from '../types';

const KEYS = {
  CLIENTS: 'meta_ads_clients',
  NOTIFICATIONS: 'meta_ads_notifications',
  SETTINGS: 'meta_ads_settings',
  CACHE: 'meta_ads_cache',
};

export const storage = {
  getClients(): Client[] {
    try {
      return JSON.parse(localStorage.getItem(KEYS.CLIENTS) || '[]');
    } catch {
      return [];
    }
  },
  saveClients(clients: Client[]): void {
    localStorage.setItem(KEYS.CLIENTS, JSON.stringify(clients));
  },

  getNotifications(): Notification[] {
    try {
      return JSON.parse(localStorage.getItem(KEYS.NOTIFICATIONS) || '[]');
    } catch {
      return [];
    }
  },
  saveNotifications(notifications: Notification[]): void {
    const trimmed = notifications.slice(0, 200);
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(trimmed));
  },

  getSettings(): AppSettings {
    try {
      const stored = JSON.parse(localStorage.getItem(KEYS.SETTINGS) || '{}');
      return {
        metaAccessToken: '',
        metaAppId: '',
        tokenExpiresAt: null,
        darkMode: false,
        soundNotifications: true,
        ...stored,
      };
    } catch {
      return {
        metaAccessToken: '',
        metaAppId: '',
        tokenExpiresAt: null,
        darkMode: false,
        soundNotifications: true,
      };
    }
  },
  saveSettings(settings: AppSettings): void {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  getCache(): InsightsCache {
    try {
      return JSON.parse(localStorage.getItem(KEYS.CACHE) || '{}');
    } catch {
      return {};
    }
  },
  saveCache(cache: InsightsCache): void {
    localStorage.setItem(KEYS.CACHE, JSON.stringify(cache));
  },
  clearCache(): void {
    localStorage.removeItem(KEYS.CACHE);
  },
};
