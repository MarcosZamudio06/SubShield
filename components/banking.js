import { escapeHtml } from "../utils/format.js";
import { icons } from "./icons.js?v=finance4";

function formatExpiry(card) {
  return `${card.expiryMonth}/${card.expiryYear.slice(-2)}`;
}

function cardNetworkClass(brand) {
  return brand.toLowerCase().replace(/\s+/g, "-");
}

export function bankingTemplate(cards, revealedCard = null, authStatus = "") {
  return `
    <section class="banking-view view-window">
      <article class="panel banking-hero">
        <div>
          <p class="eyebrow">Boveda bancaria</p>
          <h2>Tarjetas del perfil</h2>
          <p>Guardamos los datos sensibles cifrados localmente. La huella nunca se almacena: Touch ID se valida con el sistema operativo.</p>
        </div>
        <div class="security-stack" aria-label="Controles de seguridad">
          <span>${icons.fingerprint} Touch ID</span>
          <span>${icons.lock} Cifrado local</span>
          <span>${icons.eye} Datos censurados</span>
        </div>
      </article>

      <article class="panel banking-panel">
        <div class="panel-header">
          <div>
            <h2>Credenciales bancarias</h2>
            <p>Tarjetas asociadas a este perfil.</p>
          </div>
        </div>
        <div class="bank-card-grid" aria-live="polite">
          ${
            cards.length
              ? cards.map(bankCardTemplate).join("")
              : `<div class="empty-state secure-empty">
                  <p>No hay tarjetas agregadas todavia.</p>
                  <small>Agrega una tarjeta para verla censurada y proteger el acceso con contrasena + Touch ID.</small>
                </div>`
          }
        </div>
      </article>

      ${revealedCard ? revealedCardTemplate(revealedCard, authStatus) : ""}
    </section>
  `;
}

function bankCardTemplate(card) {
  return `
    <article class="bank-card ${cardNetworkClass(card.brand)}">
      <div class="bank-card-topline">
        <span class="bank-chip" aria-hidden="true"></span>
        <span class="badge">${escapeHtml(card.brand)}</span>
      </div>
      <strong class="bank-card-number">${escapeHtml(card.maskedNumber)}</strong>
      <div class="bank-card-meta">
        <span>
          Titular
          <strong>${escapeHtml(card.holderName)}</strong>
        </span>
        <span>
          Vence
          <strong>${escapeHtml(formatExpiry(card))}</strong>
        </span>
        <span>
          CVV
          <strong>•••</strong>
        </span>
      </div>
      <div class="bank-card-footer">
        <small>${escapeHtml(card.nickname)}</small>
        <div class="bank-card-actions"><button class="secondary-button" type="button" data-bank-action="reveal" data-card-id="${card.id}">${icons.fingerprint} Verificar / ver</button><button class="secondary-button subtle" type="button" data-bank-action="delete" data-card-id="${card.id}">${icons.close} Eliminar</button></div>
      </div>
    </article>
  `;
}

function revealedCardTemplate(card, authStatus) {
  return `
    <article class="panel revealed-card-panel" aria-live="polite">
      <div>
        <p class="eyebrow">Acceso verificado</p>
        <h2>${escapeHtml(card.nickname)}</h2>
        <p>${escapeHtml(authStatus)}</p>
      </div>
      <div class="revealed-grid">
        <span>Numero completo <strong>${escapeHtml(card.sensitive.number.replace(/(.{4})/g, "$1 ").trim())}</strong></span>
        <span>CVV <strong>${escapeHtml(card.sensitive.cvv)}</strong></span>
        <span>Titular <strong>${escapeHtml(card.sensitive.holderName)}</strong></span>
        <span>Vencimiento <strong>${escapeHtml(card.sensitive.expiryMonth)}/${escapeHtml(card.sensitive.expiryYear)}</strong></span>
      </div>
      <small>Estos datos se muestran solo en memoria de la sesion actual. No se guarda tu huella dactilar.</small>
    </article>
  `;
}

export function bankCardDialogTemplate() {
  return `
    <dialog id="bankCardDialog" class="modal secure-modal">
      <form id="bankCardForm" method="dialog">
        <div class="modal-header">
          <h2>Agregar tarjeta</h2>
          <button class="icon-button" type="button" id="closeBankCardDialogBtn" aria-label="Cerrar">${icons.close}</button>
        </div>
        <label>
          Alias
          <input name="nickname" required placeholder="Personal, Nomina, Emergencias" />
        </label>
        <label>
          Titular
          <input name="holderName" required placeholder="Nombre como aparece en la tarjeta" />
        </label>
        <label>
          Numero de tarjeta
          <input name="cardNumber" inputmode="numeric" autocomplete="cc-number" required minlength="12" maxlength="23" placeholder="4242 4242 4242 4242" />
        </label>
        <div class="form-row">
          <label>
            Mes
            <input name="expiryMonth" inputmode="numeric" autocomplete="cc-exp-month" required minlength="1" maxlength="2" placeholder="08" />
          </label>
          <label>
            Ano
            <input name="expiryYear" inputmode="numeric" autocomplete="cc-exp-year" required minlength="2" maxlength="4" placeholder="2029" />
          </label>
          <label>
            CVV
            <input name="cvv" inputmode="numeric" autocomplete="cc-csc" required minlength="3" maxlength="4" placeholder="123" />
          </label>
        </div>
        <label>
          Contrasena del perfil
          <input name="password" type="password" required placeholder="Necesaria para cifrar la tarjeta" />
        </label>
        <p id="bankCardError" class="form-error" role="alert"></p>
        <button class="primary-button full" type="submit">${icons.lock} Guardar cifrada</button>
      </form>
    </dialog>

    <dialog id="revealCardDialog" class="modal secure-modal">
      <form id="revealCardForm" method="dialog">
        <div class="modal-header">
          <h2>Verificar identidad</h2>
          <button class="icon-button" type="button" id="closeRevealCardDialogBtn" aria-label="Cerrar">${icons.close}</button>
        </div>
        <p class="secure-copy">Para ver datos completos se solicita Touch ID en Mac y contrasena del perfil. SubShield no guarda tu huella.</p>
        <input type="hidden" name="cardId" />
        <label>
          Contrasena del perfil
          <input name="password" type="password" required placeholder="Tu contrasena" />
        </label>
        <p id="revealCardError" class="form-error" role="alert"></p>
        <button class="primary-button full" type="submit">${icons.fingerprint} Verificar con Touch ID</button>
      </form>
    </dialog>
  `;
}
