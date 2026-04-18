import { v4 as uuidv4 } from 'uuid';
import type { Client, AccountInsights, Notification, AlertPriority, AlertType } from '../types';

function makeNotification(
  client: Client,
  type: AlertType,
  priority: AlertPriority,
  message: string,
  detail: string,
  extra: Partial<Notification> = {}
): Notification {
  return {
    id: uuidv4(),
    clientId: client.id,
    clientName: client.name,
    type,
    priority,
    message,
    detail,
    timestamp: new Date().toISOString(),
    read: false,
    snoozedUntil: null,
    resolved: false,
    ...extra,
  };
}

export function detectAlerts(
  client: Client,
  current: AccountInsights,
  previous: AccountInsights | null,
  existingNotifications: Notification[]
): Notification[] {
  const newAlerts: Notification[] = [];
  const { thresholds, alertConfig } = client;

  const recentTypes = new Set(
    existingNotifications
      .filter(n => !n.resolved && n.clientId === client.id)
      .filter(n => {
        const age = Date.now() - new Date(n.timestamp).getTime();
        return age < 3 * 60 * 60 * 1000; // 3h dedup window
      })
      .map(n => n.type)
  );

  // CPL alert
  if (alertConfig.cplEnabled && current.cpl > 0) {
    if (current.cpl > thresholds.cpl * 2 && !recentTypes.has('CPL_HIGH')) {
      newAlerts.push(makeNotification(
        client, 'CPL_HIGH', 'CRITICAL',
        `CPL critique: ${formatCurrency(current.cpl)}`,
        `Seuil: ${formatCurrency(thresholds.cpl)} | Dépassement de ${Math.round((current.cpl / thresholds.cpl - 1) * 100)}%`,
        { metricValue: current.cpl, thresholdValue: thresholds.cpl }
      ));
    } else if (current.cpl > thresholds.cpl && !recentTypes.has('CPL_HIGH')) {
      newAlerts.push(makeNotification(
        client, 'CPL_HIGH', 'WARNING',
        `CPL élevé: ${formatCurrency(current.cpl)}`,
        `Seuil: ${formatCurrency(thresholds.cpl)} | ${Math.round((current.cpl / thresholds.cpl - 1) * 100)}% au-dessus du seuil`,
        { metricValue: current.cpl, thresholdValue: thresholds.cpl }
      ));
    }
  }

  // CPM alert
  if (alertConfig.cpmEnabled && current.cpm > 0) {
    if (current.cpm > thresholds.cpm && !recentTypes.has('CPM_HIGH')) {
      newAlerts.push(makeNotification(
        client, 'CPM_HIGH', 'WARNING',
        `CPM élevé: ${formatCurrency(current.cpm)}`,
        `Seuil: ${formatCurrency(thresholds.cpm)}`,
        { metricValue: current.cpm, thresholdValue: thresholds.cpm }
      ));
    }

    if (previous && previous.cpm > 0) {
      const cpmIncrease = (current.cpm - previous.cpm) / previous.cpm;
      if (cpmIncrease > 0.3 && !recentTypes.has('CPM_SPIKE')) {
        newAlerts.push(makeNotification(
          client, 'CPM_SPIKE', 'WARNING',
          `Hausse soudaine du CPM: +${Math.round(cpmIncrease * 100)}%`,
          `CPM actuel: ${formatCurrency(current.cpm)} vs ${formatCurrency(previous.cpm)}`,
          { metricValue: current.cpm, thresholdValue: previous.cpm }
        ));
      }
    }
  }

  // Conversion rate alert
  if (alertConfig.conversionEnabled && current.conversionRate > 0) {
    if (current.conversionRate < thresholds.conversionRate && !recentTypes.has('CONVERSION_LOW')) {
      newAlerts.push(makeNotification(
        client, 'CONVERSION_LOW', 'WARNING',
        `Taux de conversion faible: ${current.conversionRate.toFixed(1)}%`,
        `Seuil minimum: ${thresholds.conversionRate}%`,
        { metricValue: current.conversionRate, thresholdValue: thresholds.conversionRate }
      ));
    }
  }

  // CTR drop
  if (previous && previous.linkCtr > 0 && current.linkCtr > 0) {
    const ctrDrop = (previous.linkCtr - current.linkCtr) / previous.linkCtr * 100;
    if (ctrDrop > thresholds.ctrDropPercent && !recentTypes.has('CTR_DROP')) {
      newAlerts.push(makeNotification(
        client, 'CTR_DROP', 'WARNING',
        `CTR en chute: -${Math.round(ctrDrop)}% vs période précédente`,
        `CTR actuel: ${current.linkCtr.toFixed(2)}% vs ${previous.linkCtr.toFixed(2)}%`,
        { metricValue: current.linkCtr, thresholdValue: previous.linkCtr }
      ));
    }
  }

  // Budget alert
  if (alertConfig.budgetEnabled && thresholds.dailyBudget > 0) {
    const budgetPercent = (current.spend / thresholds.dailyBudget) * 100;
    if (budgetPercent >= 100 && !recentTypes.has('BUDGET_EXCEEDED')) {
      newAlerts.push(makeNotification(
        client, 'BUDGET_EXCEEDED', 'CRITICAL',
        `Budget quotidien épuisé: ${formatCurrency(current.spend)}`,
        `Budget: ${formatCurrency(thresholds.dailyBudget)}`,
        { metricValue: current.spend, thresholdValue: thresholds.dailyBudget }
      ));
    } else if (budgetPercent >= 80 && budgetPercent < 100 && !recentTypes.has('BUDGET_EXCEEDED')) {
      newAlerts.push(makeNotification(
        client, 'BUDGET_EXCEEDED', 'WARNING',
        `Budget quotidien à ${Math.round(budgetPercent)}%: ${formatCurrency(current.spend)}/${formatCurrency(thresholds.dailyBudget)}`,
        `Il reste ${formatCurrency(thresholds.dailyBudget - current.spend)}`,
        { metricValue: current.spend, thresholdValue: thresholds.dailyBudget }
      ));
    }
  }

  // Spend spike
  if (previous && previous.spend > 0) {
    const spendRatio = current.spend / previous.spend;
    if (spendRatio > thresholds.spendSpikeMultiplier && !recentTypes.has('SPEND_SPIKE')) {
      newAlerts.push(makeNotification(
        client, 'SPEND_SPIKE', 'WARNING',
        `Pic de dépenses: ${formatCurrency(current.spend)} (${spendRatio.toFixed(1)}x la normale)`,
        `Période précédente: ${formatCurrency(previous.spend)}`,
        { metricValue: current.spend, thresholdValue: previous.spend }
      ));
    }
  }

  // Positive performance
  if (previous && previous.leads > 0) {
    const leadsIncrease = (current.leads - previous.leads) / previous.leads;
    if (leadsIncrease >= 0.5 && !recentTypes.has('PERFORMANCE_EXCELLENT')) {
      newAlerts.push(makeNotification(
        client, 'PERFORMANCE_EXCELLENT', 'INFO',
        `Performance exceptionnelle! +${Math.round(leadsIncrease * 100)}% de leads`,
        `${current.leads} leads vs ${previous.leads} (période précédente)`,
        { metricValue: current.leads, thresholdValue: previous.leads }
      ));
    }
  }

  return newAlerts;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function requestDesktopPermission(): void {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

export function sendDesktopNotification(title: string, body: string): void {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/vite.svg' });
  }
}
