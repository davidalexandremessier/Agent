export function formatCurrency(value: number, currency = 'CAD'): string {
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('fr-CA').format(value);
}

export function formatPercent(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatVariation(current: number, previous: number): {
  value: number;
  percent: number;
  direction: 'up' | 'down' | 'neutral';
} {
  if (previous === 0) return { value: 0, percent: 0, direction: 'neutral' };
  const diff = current - previous;
  const percent = (diff / previous) * 100;
  return {
    value: diff,
    percent,
    direction: percent > 0 ? 'up' : percent < 0 ? 'down' : 'neutral',
  };
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Il y a ${diffDays}j`;
}

export function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('fr-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('fr-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const DATE_PRESET_LABELS: Record<string, string> = {
  today: "Aujourd'hui",
  yesterday: 'Hier',
  last_7d: '7 derniers jours',
  last_30d: '30 derniers jours',
  this_month: 'Ce mois',
  last_month: 'Mois dernier',
  last_3_months: '3 derniers mois',
  custom: 'Période personnalisée',
};

export const INDUSTRY_LABELS: Record<string, string> = {
  real_estate: 'Immobilier',
  services_b2b: 'Services B2B',
  ecommerce: 'Commerce en ligne',
  healthcare: 'Santé',
  finance: 'Finance',
  education: 'Éducation',
  other: 'Autre',
};

export const FREQUENCY_LABELS: Record<number, string> = {
  60: 'Toutes les heures',
  180: 'Toutes les 3 heures',
  360: 'Toutes les 6 heures',
  720: 'Toutes les 12 heures',
  1440: 'Une fois par jour',
};
