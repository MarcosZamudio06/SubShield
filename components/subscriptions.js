import { logoCatalog } from "../data/seed.js";
import { escapeHtml, formatDate, initials, money } from "../utils/format.js";

function statusBadge(subscription) {
  if (subscription.status === "cancelled") {
    return '<span class="badge cancelled">Cortada</span>';
  }
  if (subscription.status === "watch") {
    return '<span class="badge warning">Bajo uso</span>';
  }
  return '<span class="badge">Activa</span>';
}

function logoMarkup(subscription) {
  const logo = subscription.logo || logoCatalog[subscription.name];

  if (!logo) {
    return `<span class="service-logo fallback">${initials(subscription.name)}</span>`;
  }

  return `
    <span class="service-logo image-logo">
      <img src="${escapeHtml(logo)}" alt="Logo de ${escapeHtml(subscription.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.removeAttribute('src')" />
      <span>${initials(subscription.name)}</span>
    </span>
  `;
}

function visibleSubscriptions(subscriptions, filter) {
  if (filter === "all") {
    return subscriptions;
  }
  return subscriptions.filter((subscription) => subscription.status === filter);
}

function cardLabel(card) {
  return `${card.nickname} · ${card.brand} ${card.maskedNumber.slice(-4)}`;
}

export function subscriptionsTemplate(subscriptions, filter, bankCards = []) {
  const visible = visibleSubscriptions(subscriptions, filter);

  return `
    <div class="panel subscriptions-panel">
      <div class="panel-header">
        <div>
          <h2>Servicios registrados</h2>
          <p>Costos, vencimientos, uso reciente, tarjeta vinculada y estado.</p>
        </div>
        <div class="segmented" role="tablist" aria-label="Filtro de suscripciones">
          <button class="filter-button ${filter === "all" ? "active" : ""}" type="button" data-filter="all">Todas</button>
          <button class="filter-button ${filter === "watch" ? "active" : ""}" type="button" data-filter="watch">Bajo uso</button>
          <button class="filter-button ${filter === "cancelled" ? "active" : ""}" type="button" data-filter="cancelled">Cortadas</button>
        </div>
      </div>
      <div class="subscription-list" aria-live="polite">
        ${
          visible.length
            ? visible.map((subscription) => subscriptionCardTemplate(subscription, bankCards)).join("")
            : '<div class="empty-state"><p>No hay suscripciones en este filtro.</p></div>'
        }
      </div>
    </div>
  `;
}

function subscriptionCardTemplate(subscription, bankCards) {
  const isCancelled = subscription.status === "cancelled";
  const hasAutoCancel = !isCancelled && subscription.autoCancelEnabled && subscription.autoCancelDate;
  const linkedCard = bankCards.find((card) => card.id === subscription.paymentCardId);

  return `
    <article class="subscription-card">
      <div class="service-cell">
        ${logoMarkup(subscription)}
        <div>
          <strong>${escapeHtml(subscription.name)}</strong>
          <small>${escapeHtml(subscription.category)}</small>
        </div>
      </div>
      <div class="subscription-data">
        <span>Costo</span>
        <strong>${money(subscription.cost)}</strong>
      </div>
      <div class="subscription-data">
        <span>Vencimiento</span>
        <strong>${formatDate(subscription.dueDate)}</strong>
      </div>
      <div class="subscription-data">
        <span>Uso</span>
        <strong>${subscription.usage}%</strong>
        <div class="usage-track"><span style="--usage: ${subscription.usage}%"></span></div>
      </div>
      <div class="subscription-data">
        <span>Ultimo uso</span>
        <strong>${escapeHtml(subscription.lastUsed)}</strong>
      </div>
      <div class="subscription-data payment-card-cell">
        <span>Tarjeta</span>
        <strong>${linkedCard ? escapeHtml(`${linkedCard.brand} ${linkedCard.maskedNumber.slice(-4)}`) : "Sin vincular"}</strong>
        <select class="card-link-select" data-card-link-id="${subscription.id}" ${isCancelled ? "disabled" : ""} aria-label="Tarjeta para ${escapeHtml(subscription.name)}">
          <option value="">Sin tarjeta</option>
          ${bankCards
            .map(
              (card) =>
                `<option value="${card.id}" ${card.id === subscription.paymentCardId ? "selected" : ""}>${escapeHtml(cardLabel(card))}</option>`,
            )
            .join("")}
        </select>
      </div>
      ${
        hasAutoCancel
          ? `<div class="subscription-data">
              <span>Corte auto</span>
              <strong>${formatDate(subscription.autoCancelDate)}</strong>
            </div>`
          : ""
      }
      <div class="row-actions">
        ${statusBadge(subscription)}
        <button class="icon-button ${subscription.reminder ? "is-active" : ""}" type="button" data-action="remind" data-id="${subscription.id}" aria-label="Alternar recordatorio para ${escapeHtml(subscription.name)}" title="Recordatorio">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>
        </button>
        <button class="icon-button" type="button" data-action="${isCancelled ? "restore" : "cancel"}" data-id="${subscription.id}" aria-label="${isCancelled ? "Restaurar" : "Cancelar"} ${escapeHtml(subscription.name)}" title="${isCancelled ? "Restaurar" : "Cancelar"}">
          ${
            isCancelled
              ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v6h6"/></svg>'
              : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
          }
        </button>
      </div>
    </article>
  `;
}
