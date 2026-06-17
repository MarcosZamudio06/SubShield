import { daysUntil, formatDate, money } from "../utils/format.js";
import {
  getActiveSubscriptions,
  getAtRiskSubscriptions,
  getMonthlySpend,
  getNextDue,
  getTotalSaved,
} from "../utils/subscriptions.js";

export function metricsTemplate(subscriptions) {
  const active = getActiveSubscriptions(subscriptions);
  const atRisk = getAtRiskSubscriptions(subscriptions);
  const next = getNextDue(subscriptions);

  return `
    <section class="summary-grid" aria-label="Resumen de SubShield">
      <article class="metric-card">
        <span>Ahorro total</span>
        <strong>${money(getTotalSaved(subscriptions))}</strong>
        <small>Cancelaciones y renegociaciones</small>
      </article>
      <article class="metric-card">
        <span>Gasto mensual</span>
        <strong>${money(getMonthlySpend(subscriptions))}</strong>
        <small>${active.length} suscripciones activas</small>
      </article>
      <article class="metric-card">
        <span>Riesgo detectado</span>
        <strong>${atRisk.length}</strong>
        <small>Servicios con bajo uso</small>
      </article>
      <article class="metric-card accent">
        <span>Proximo vencimiento</span>
        <strong>${next ? formatDate(next.dueDate) : "--"}</strong>
        <small>${next ? `${next.name} en ${daysUntil(next.dueDate)} dias` : "Sin alertas"}</small>
      </article>
    </section>
  `;
}
