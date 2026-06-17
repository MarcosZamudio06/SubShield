import { money } from "../utils/format.js?v=finance4";
import {
  getPotentialMonthlySavings,
  getRealizedMonthlySavings,
  getSavingsTimeline,
  getTotalSaved,
} from "../utils/subscriptions.js?v=finance4";

export function savingsTemplate(subscriptions, expanded = false) {
  const saved = getTotalSaved(subscriptions);
  const realizedMonthly = getRealizedMonthlySavings(subscriptions);
  const potentialMonthly = getPotentialMonthlySavings(subscriptions);
  const months = getSavingsTimeline(subscriptions);
  const max = Math.max(...months.map((item) => item.value), 1);
  const hasSavingsHistory = months.some((item) => item.value > 0) || saved > 0 || realizedMonthly > 0;

  return `
    <article id="savings" class="panel ${expanded ? "feature-panel" : ""}">
      <div class="panel-header compact">
        <div>
          <h2>Ahorros en tiempo real</h2>
          <p>${hasSavingsHistory ? "Calculado con tus cancelaciones reales y bajo uso actual." : "Sin historial previo: todos los indicadores empiezan en cero."}</p>
        </div>
      </div>
      <div class="savings-live-grid">
        <div class="insight-card live-saving">
          <span>Ahorro mensual activo</span>
          <strong>${money(realizedMonthly)}</strong>
          <small>Servicios ya cortados que dejaron de cobrar cada mes.</small>
        </div>
        <div class="insight-card">
          <span>Ahorro acumulado</span>
          <strong>${money(saved)}</strong>
          <small>Impacto estimado de cancelaciones registradas.</small>
        </div>
        <div class="insight-card">
          <span>Potencial inmediato</span>
          <strong>${money(potentialMonthly)}</strong>
          <small>Lo que podrias ahorrar al mes cortando bajo uso.</small>
        </div>
      </div>
      <div class="bar-chart ${hasSavingsHistory ? "" : "is-empty"}" aria-label="Grafica de ahorros por mes">
        ${months
          .map(
            (item) =>
              `<div style="--height: ${hasSavingsHistory ? Math.max(10, (item.value / max) * 92) : 0}%"><span>${money(item.value)}</span></div>`,
          )
          .join("")}
      </div>
      <div class="chart-labels" aria-hidden="true">
        ${months.map((item) => `<span>${item.label}</span>`).join("")}
      </div>
      ${
        expanded
          ? `
            <div class="insight-grid">
              <div class="insight-card">
                <span>Proyeccion 12 meses</span>
                <strong>${money(realizedMonthly * 12)}</strong>
                <small>Si mantienes las cancelaciones actuales.</small>
              </div>
              <div class="insight-card">
                <span>Escenario optimizado</span>
                <strong>${money((realizedMonthly + potentialMonthly) * 12)}</strong>
                <small>Realizado + posible bajo uso durante 12 meses.</small>
              </div>
              <div class="insight-card">
                <span>Estado</span>
                <strong>${hasSavingsHistory ? "Activo" : "$0"}</strong>
                <small>${hasSavingsHistory ? "Tu historial ya alimenta la grafica en tiempo real." : "Aun no hay cancelaciones ni ahorro registrado."}</small>
              </div>
            </div>
          `
          : ""
      }
    </article>
  `;
}
