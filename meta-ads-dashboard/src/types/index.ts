export type AlertPriority = 'CRITICAL' | 'WARNING' | 'INFO';
export type AlertType =
  | 'CPL_HIGH'
  | 'CPM_HIGH'
  | 'CPM_SPIKE'
  | 'CONVERSION_LOW'
  | 'CTR_DROP'
  | 'LEADS_LOW'
  | 'BUDGET_EXCEEDED'
  | 'CAMPAIGN_PAUSED'
  | 'BUDGET_DEPLETED'
  | 'AD_REJECTED'
  | 'TOKEN_EXPIRED'
  | 'CPL_TREND_UP'
  | 'SPEND_SPIKE'
  | 'PERFORMANCE_EXCELLENT';

export type ClientStatus = 'ACTIVE' | 'PAUSED' | 'NO_DATA' | 'ERROR';
export type CheckFrequency = 60 | 180 | 360 | 720 | 1440;
export type Industry =
  | 'real_estate'
  | 'services_b2b'
  | 'ecommerce'
  | 'healthcare'
  | 'finance'
  | 'education'
  | 'other';

export interface AlertThresholds {
  cpl: number;
  cpm: number;
  conversionRate: number;
  dailyBudget: number;
  minLeadsPerDay: number | null;
  ctrDropPercent: number;
  spendSpikeMultiplier: number;
}

export interface AlertConfig {
  cplEnabled: boolean;
  cpmEnabled: boolean;
  conversionEnabled: boolean;
  budgetEnabled: boolean;
  leadsEnabled: boolean;
  desktopNotifications: boolean;
  soundEnabled: boolean;
}

export interface Client {
  id: string;
  name: string;
  adAccountId: string;
  industry: Industry;
  thresholds: AlertThresholds;
  alertConfig: AlertConfig;
  checkFrequency: CheckFrequency;
  lastChecked: string | null;
  nextCheck: string | null;
  emergencyContact: string;
  notes: string;
  createdAt: string;
  status: ClientStatus;
  currency: string;
}

export interface Notification {
  id: string;
  clientId: string;
  clientName: string;
  type: AlertType;
  priority: AlertPriority;
  message: string;
  detail: string;
  timestamp: string;
  read: boolean;
  snoozedUntil: string | null;
  resolved: boolean;
  campaignId?: string;
  campaignName?: string;
  metricValue?: number;
  thresholdValue?: number;
}

export interface AppSettings {
  metaAccessToken: string;
  metaAppId: string;
  tokenExpiresAt: string | null;
  darkMode: boolean;
  soundNotifications: boolean;
}

export interface CampaignInsights {
  campaignId: string;
  campaignName: string;
  status: string;
  spend: number;
  impressions: number;
  clicks: number;
  inlineLinkClicks: number;
  leads: number;
  cpm: number;
  ctr: number;
  linkCtr: number;
  cpl: number;
  conversionRate: number;
  dateStart: string;
  dateStop: string;
}

export interface AccountInsights {
  adAccountId: string;
  period: DatePreset;
  spend: number;
  impressions: number;
  clicks: number;
  inlineLinkClicks: number;
  leads: number;
  cpm: number;
  ctr: number;
  linkCtr: number;
  cpl: number;
  conversionRate: number;
  campaigns: CampaignInsights[];
  dailyBreakdown: DailyInsight[];
  fetchedAt: string;
}

export interface DailyInsight {
  date: string;
  spend: number;
  leads: number;
  cpl: number;
  impressions: number;
  clicks: number;
}

export interface InsightsCache {
  [clientId: string]: {
    [preset: string]: AccountInsights;
  };
}

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7d'
  | 'last_30d'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'custom';

export interface DateRange {
  start: string;
  end: string;
}

export interface ThresholdTemplate {
  id: string;
  name: string;
  industry: Industry;
  thresholds: AlertThresholds;
}

export interface ClientSummary {
  client: Client;
  insights: AccountInsights | null;
  previousInsights: AccountInsights | null;
  activeAlerts: Notification[];
  status: ClientStatus;
}
