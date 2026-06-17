import { icons } from "./icons.js?v=finance4";
import { escapeHtml } from "../utils/format.js";

export function shellTemplate({ activeCount, activeView }) {
  return `
    <div class="app-shell">
      <aside class="sidebar" aria-label="Navegacion principal">
        <a class="brand" href="#top" aria-label="SubShield inicio">
          <span class="brand-mark" aria-hidden="true"><img src="assets/subshield_icon_transparent.png" alt="" /></span>
          <span>SubShield</span>
        </a>

        <nav class="nav-list" aria-label="Secciones">
          <button class="nav-item ${activeView === "ai" ? "active" : ""}" type="button" data-view="ai">${icons.headphones} SubShield AI</button>
          <button class="nav-item ${activeView === "subscriptions" ? "active" : ""}" type="button" data-view="subscriptions">${icons.card} Suscripciones</button>
          <button class="nav-item ${activeView === "savings" ? "active" : ""}" type="button" data-view="savings">${icons.dollar} Ahorros</button>
          <button class="nav-item ${activeView === "monitoring" ? "active" : ""}" type="button" data-view="monitoring">${icons.eye} Monitoreo</button>
          <button class="nav-item ${activeView === "banking" ? "active" : ""}" type="button" data-view="banking">${icons.lock} Banca</button>
        </nav>

        <div class="sidebar-card">
          <span class="status-dot"></span>
          <p>Proteccion activa</p>
          <strong>${activeCount} servicios</strong>
        </div>
      </aside>

      <main id="top" class="main"></main>
    </div>
  `;
}

export function headerTemplate(session, title = "Suscripciones actuales", options = {}) {
  return `
    <header class="topbar">
      <div>
        <p class="eyebrow">Control de gastos recurrentes</p>
        <h1>${escapeHtml(title)}</h1>
      </div>
      <div class="topbar-actions">
        <div class="account-chip">
          <span>${escapeHtml(session.name.slice(0, 1))}</span>
          <div>
            <strong>${escapeHtml(session.name)}</strong>
            <small>${escapeHtml(session.role)}</small>
          </div>
        </div>
        ${
          options.showAdd
            ? `<button id="${options.addButtonId ?? "addSubscriptionBtn"}" class="primary-button" type="button">${options.addIcon ?? icons.add} ${escapeHtml(options.addLabel ?? "Agregar")}</button>`
            : ""
        }
        <button id="logoutBtn" class="icon-button" type="button" aria-label="Cerrar sesion" title="Cerrar sesion">${icons.logout}</button>
      </div>
    </header>
  `;
}
