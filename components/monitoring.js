import { getMonitoringInsights } from "../utils/subscriptions.js?v=finance4";

export function monitoringTemplate(subscriptions, expanded = false, bankCards = []) {
  const alerts = getMonitoringInsights(subscriptions, bankCards);
  const critical = alerts.filter((alert) => alert.severity === "critical").length;
  const warning = alerts.filter((alert) => alert.severity === "warning").length;

  return `
    <article id="monitoring" class="panel ${expanded ? "feature-panel" : ""}">
      <div class="panel-header compact">
        <div>
          <h2>Monitoreo inteligente</h2>
          <p>Alertas en tiempo real por bajo uso, cobros cercanos y suscripciones sin tarjeta vinculada.</p>
        </div>
      </div>
      ${
        expanded
          ? `
            <div class="monitor-rules">
              <div>
                <strong>Criticas</strong>
                <span>${critical} alertas requieren accion directa.</span>
              </div>
              <div>
                <strong>Advertencias</strong>
                <span>${warning} cobros o patrones conviene revisar.</span>
              </div>
              <div>
                <strong>Estado</strong>
                <span>${alerts.length ? `${alerts.length} alertas abiertas` : "Todo estable"}</span>
              </div>
            </div>
          `
          : ""
      }
      <div class="monitoring-list">
        ${
          alerts.length
            ? alerts.map(monitoringItemTemplate).join("")
            : `
              <div class="monitoring-item">
                <span class="monitoring-score">OK</span>
                <div>
                  <p>Sin alertas activas</p>
                  <small>Tus servicios tienen uso suficiente, cobros controlados y tarjetas vinculadas.</small>
                </div>
                <span class="badge">Estable</span>
              </div>
            `
        }
      </div>
    </article>
  `;
}

function monitoringItemTemplate(alert) {
  const actionLabel = {
    cancel: "Cortar",
    remind: "Recordar",
    linkCard: "Vincular tarjeta",
  }[alert.action];
  const action = alert.action === "linkCard" ? "openBanking" : alert.action;

  return `
    <div class="monitoring-item ${alert.severity}">
      <span class="monitoring-score">${alert.score}%</span>
      <div>
        <p>${alert.subscription.name} · ${alert.title}</p>
        <small>${alert.detail}</small>
      </div>
      <button class="mini-action" type="button" data-action="${action}" data-id="${alert.subscription.id}">${actionLabel}</button>
    </div>
  `;
}
