import { subscriptionCatalog } from "../data/seed.js";
import { icons } from "./icons.js?v=finance4";
import { money } from "../utils/format.js";

export function subscriptionDialogTemplate(bankCards = []) {
  return `
    <dialog id="subscriptionDialog" class="modal">
      <form id="subscriptionForm" method="dialog">
        <div class="modal-header">
          <h2>Nueva suscripcion</h2>
          <button class="icon-button" type="button" id="closeDialogBtn" aria-label="Cerrar">${icons.close}</button>
        </div>
        <label>
          Catalogo
          <select name="catalogId" id="catalogSelect" required>
            ${subscriptionCatalog
              .map(
                (item) =>
                  `<option value="${item.id}">${item.name} - ${money(item.cost)} / mes</option>`,
              )
              .join("")}
          </select>
        </label>
        <div class="catalog-preview" id="catalogPreview"></div>
        <label>
          Tarjeta vinculada
          <select name="paymentCardId">
            <option value="">Sin tarjeta vinculada</option>
            ${bankCards
              .map((card) => `<option value="${card.id}">${card.nickname} · ${card.brand} ${card.maskedNumber.slice(-4)}</option>`)
              .join("")}
          </select>
        </label>
        <label>
          Vencimiento
          <input name="dueDate" type="date" required />
        </label>
        <label>
          Uso estimado mensual
          <input name="usage" inputmode="numeric" pattern="[0-9]{1,3}" required placeholder="35" value="50" />
        </label>
        <label>
          Ultimo uso
          <select name="lastUsed">
            <option>Hoy</option>
            <option>Ayer</option>
            <option>Hace 7 dias</option>
            <option>Hace 15 dias</option>
            <option>Hace 30 dias</option>
            <option>No recuerdo</option>
          </select>
        </label>
        <button class="primary-button full" type="submit">Guardar desde catalogo</button>
      </form>
    </dialog>
  `;
}
