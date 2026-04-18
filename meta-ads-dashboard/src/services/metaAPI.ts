import type { AccountInsights, CampaignInsights, DatePreset, DailyInsight } from '../types';

const GRAPH_BASE = 'https://graph.facebook.com/v19.0';

export class MetaAPIError extends Error {
  code: number;
  constructor(message: string, code: number) {
    super(message);
    this.code = code;
    this.name = 'MetaAPIError';
  }
}

function dateRangeForPreset(preset: DatePreset): { since: string; until: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split('T')[0];

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  const last7 = new Date(now); last7.setDate(now.getDate() - 6);
  const last30 = new Date(now); last30.setDate(now.getDate() - 29);
  const last3m = new Date(now); last3m.setDate(now.getDate() - 89);

  const map: Record<DatePreset, { since: string; until: string }> = {
    today: { since: fmt(now), until: fmt(now) },
    yesterday: { since: fmt(yesterday), until: fmt(yesterday) },
    last_7d: { since: fmt(last7), until: fmt(now) },
    last_30d: { since: fmt(last30), until: fmt(now) },
    this_month: { since: fmt(startOfMonth), until: fmt(now) },
    last_month: { since: fmt(startOfLastMonth), until: fmt(endOfLastMonth) },
    last_3_months: { since: fmt(last3m), until: fmt(now) },
    custom: { since: fmt(last7), until: fmt(now) },
  };
  return map[preset];
}

function previousPeriodRange(preset: DatePreset): { since: string; until: string } {
  const { since, until } = dateRangeForPreset(preset);
  const sinceDate = new Date(since);
  const untilDate = new Date(until);
  const days = Math.round((untilDate.getTime() - sinceDate.getTime()) / 86400000) + 1;
  const prevUntil = new Date(sinceDate); prevUntil.setDate(sinceDate.getDate() - 1);
  const prevSince = new Date(prevUntil); prevSince.setDate(prevUntil.getDate() - days + 1);
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { since: fmt(prevSince), until: fmt(prevUntil) };
}

function extractLeads(actions: Array<{ action_type: string; value: string }> = []): number {
  const lead = actions.find(a => a.action_type === 'lead' || a.action_type === 'onsite_conversion.lead_grouped');
  return lead ? parseFloat(lead.value) : 0;
}

async function fetchInsights(
  adAccountId: string,
  token: string,
  dateRange: { since: string; until: string },
  timeIncrement?: number
): Promise<{ data: Record<string, unknown>[]; summary?: Record<string, unknown> }> {
  const fields = [
    'campaign_name',
    'campaign_id',
    'objective',
    'spend',
    'impressions',
    'clicks',
    'inline_link_clicks',
    'actions',
    'cost_per_action_type',
    'cpm',
    'ctr',
    'inline_link_click_ctr',
    'date_start',
    'date_stop',
  ].join(',');

  const params = new URLSearchParams({
    fields,
    time_range: JSON.stringify(dateRange),
    level: 'campaign',
    access_token: token,
    limit: '100',
  });

  if (timeIncrement) {
    params.set('time_increment', String(timeIncrement));
  }

  const url = `${GRAPH_BASE}/${adAccountId}/insights?${params}`;
  const res = await fetch(url);
  const json = await res.json();

  if (json.error) {
    throw new MetaAPIError(json.error.message, json.error.code);
  }

  return json;
}

function parseCampaignInsights(raw: Record<string, unknown>): CampaignInsights {
  const spend = parseFloat(String(raw.spend || 0));
  const impressions = parseFloat(String(raw.impressions || 0));
  const clicks = parseFloat(String(raw.clicks || 0));
  const inlineLinkClicks = parseFloat(String(raw.inline_link_clicks || 0));
  const leads = extractLeads(raw.actions as Array<{ action_type: string; value: string }> || []);
  const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0;
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const linkCtr = impressions > 0 ? (inlineLinkClicks / impressions) * 100 : 0;
  const cpl = leads > 0 ? spend / leads : 0;
  const conversionRate = inlineLinkClicks > 0 ? (leads / inlineLinkClicks) * 100 : 0;

  return {
    campaignId: String(raw.campaign_id || ''),
    campaignName: String(raw.campaign_name || ''),
    status: String(raw.status || 'ACTIVE'),
    spend,
    impressions,
    clicks,
    inlineLinkClicks,
    leads,
    cpm,
    ctr,
    linkCtr,
    cpl,
    conversionRate,
    dateStart: String(raw.date_start || ''),
    dateStop: String(raw.date_stop || ''),
  };
}

export async function fetchAccountInsights(
  adAccountId: string,
  token: string,
  preset: DatePreset,
  customRange?: { since: string; until: string }
): Promise<AccountInsights> {
  const dateRange = customRange ?? dateRangeForPreset(preset);
  const response = await fetchInsights(adAccountId, token, dateRange);
  const campaigns = (response.data || []).map(parseCampaignInsights);

  // Aggregate
  const totals = campaigns.reduce(
    (acc, c) => ({
      spend: acc.spend + c.spend,
      impressions: acc.impressions + c.impressions,
      clicks: acc.clicks + c.clicks,
      inlineLinkClicks: acc.inlineLinkClicks + c.inlineLinkClicks,
      leads: acc.leads + c.leads,
    }),
    { spend: 0, impressions: 0, clicks: 0, inlineLinkClicks: 0, leads: 0 }
  );

  const cpm = totals.impressions > 0 ? (totals.spend / totals.impressions) * 1000 : 0;
  const ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  const linkCtr = totals.impressions > 0 ? (totals.inlineLinkClicks / totals.impressions) * 100 : 0;
  const cpl = totals.leads > 0 ? totals.spend / totals.leads : 0;
  const conversionRate = totals.inlineLinkClicks > 0 ? (totals.leads / totals.inlineLinkClicks) * 100 : 0;

  // Daily breakdown
  const dailyResp = await fetchInsights(adAccountId, token, dateRange, 1);
  const dailyMap: Record<string, DailyInsight> = {};

  for (const row of dailyResp.data || []) {
    const r = row as Record<string, unknown>;
    const date = String(r.date_start || '');
    if (!dailyMap[date]) {
      dailyMap[date] = { date, spend: 0, leads: 0, cpl: 0, impressions: 0, clicks: 0 };
    }
    const spend = parseFloat(String(r.spend || 0));
    const leads = extractLeads(r.actions as Array<{ action_type: string; value: string }> || []);
    const impressions = parseFloat(String(r.impressions || 0));
    const clicks = parseFloat(String(r.clicks || 0));
    dailyMap[date].spend += spend;
    dailyMap[date].leads += leads;
    dailyMap[date].impressions += impressions;
    dailyMap[date].clicks += clicks;
  }

  const dailyBreakdown: DailyInsight[] = Object.values(dailyMap)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => ({
      ...d,
      cpl: d.leads > 0 ? d.spend / d.leads : 0,
    }));

  return {
    adAccountId,
    period: preset,
    ...totals,
    cpm,
    ctr,
    linkCtr,
    cpl,
    conversionRate,
    campaigns,
    dailyBreakdown,
    fetchedAt: new Date().toISOString(),
  };
}

export async function validateToken(token: string): Promise<{ valid: boolean; expiresAt: string | null; userId: string }> {
  const res = await fetch(`${GRAPH_BASE}/me?access_token=${token}&fields=id,name`);
  const json = await res.json();
  if (json.error) {
    return { valid: false, expiresAt: null, userId: '' };
  }
  const debugRes = await fetch(`${GRAPH_BASE}/debug_token?input_token=${token}&access_token=${token}`);
  const debugJson = await debugRes.json();
  const expiresAt = debugJson.data?.expires_at
    ? new Date(debugJson.data.expires_at * 1000).toISOString()
    : null;
  return { valid: true, expiresAt, userId: json.id };
}

export { previousPeriodRange, dateRangeForPreset };
