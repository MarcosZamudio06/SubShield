import { icons } from "./icons.js";
import { subscriptionCatalog } from "../data/seed.js";
import { daysUntil, formatDate, money } from "../utils/format.js?v=finance4";
import {
  getActiveSubscriptions,
  getAtRiskSubscriptions,
  getMonthlySpend,
  getNextDue,
  getTotalSaved,
  getPotentialMonthlySavings,
  getRealizedMonthlySavings,
  getMonitoringInsights,
} from "../utils/subscriptions.js?v=finance4";

export function assistantTemplate(messages, isTyping = false, options = {}) {
  const isFull = options.variant === "full";
  const subscriptions = options.subscriptions ?? [];
  const active = getActiveSubscriptions(subscriptions);
  const atRisk = getAtRiskSubscriptions(subscriptions);
  const monthlySpend = getMonthlySpend(subscriptions);
  const next = getNextDue(subscriptions);
  const visibleMessages = isFull && messages.length === 1 ? [] : messages;
  const hasConversation = visibleMessages.length > 0 || isTyping;

  if (isFull) {
    return `
      <aside id="assistant" class="assistant-panel assistant-command-center ${hasConversation ? "has-conversation" : ""}">
        <button id="logoutBtn" class="icon-button assistant-logout" type="button" aria-label="Cerrar sesion" title="Cerrar sesion">${icons.logout}</button>
        <section class="ai-hero ai-blueprint" aria-label="Motor financiero animado de SubShield">
          <div class="blueprint-copy">
            <span class="ai-orb" aria-hidden="true"><img src="assets/subshield_icon_transparent.png" alt="" /></span>
            <p class="eyebrow">SubShield financial engine</p>
            <h2>Controla tus cobros antes de que se muevan solos.</h2>
            <p class="blueprint-summary">${money(monthlySpend)} al mes · ${atRisk.length} alertas · ${active.length} activas · siguiente: ${next ? next.name : "sin cobros"}</p>
          </div>

          <div class="blueprint-tags blueprint-tags-left" aria-hidden="true">
            <span>realtime savings -</span>
            <span>card links -</span>
            <span>risk monitor -</span>
            <span>auto cutoffs /</span>
          </div>

          <svg class="blueprint-illustration" viewBox="0 0 920 520" aria-hidden="true">
            <g class="blueprint-machine" transform="rotate(-13 470 260)">
              <g class="blueprint-card">
                <rect class="blueprint-line" x="86" y="245" width="190" height="118" rx="22" />
                <rect class="blueprint-line" x="112" y="272" width="42" height="30" rx="7" />
                <path class="blueprint-line" d="M112 326h122M112 345h88" />
                <path class="blueprint-line" d="M276 304h58" />
              </g>

              <g class="blueprint-gear blueprint-ring-left" transform="translate(318 304)">
                <circle class="blueprint-line" r="62" />
                <circle class="blueprint-line" r="42" />
                <path class="blueprint-line" d="M0-77v24M0 53v24M77 0H53M-53 0h-24M54-54 37-37M-37 37-54 54M54 54 37 37M-37-37-54-54" />
              </g>

              <g class="blueprint-core">
                <rect class="blueprint-line" x="360" y="185" width="245" height="190" rx="34" />
                <rect class="blueprint-line" x="392" y="214" width="181" height="132" rx="23" />
                <path class="blueprint-line" d="M423 286h120M424 309h78" />
                <path class="blueprint-line" d="M455 252a32 32 0 0 1 64 0v28h-64z" />
                <rect class="blueprint-line" x="441" y="280" width="92" height="72" rx="18" />
                <circle class="blueprint-line" cx="487" cy="313" r="10" />
                <path class="blueprint-line" d="M487 323v13" />
              </g>

              <g class="blueprint-gear blueprint-ring-right" transform="translate(650 282)">
                <circle class="blueprint-line" r="86" />
                <circle class="blueprint-line" r="67" />
                <circle class="blueprint-line" r="48" />
                <path class="blueprint-line" d="M-86 0h-45M86 0h62M0-86v-34M0 86v34M61-61l27-27M61 61l27 27M-61 61l-27 27M-61-61l-27-27" />
              </g>

              <g class="blueprint-card blueprint-card-back">
                <rect class="blueprint-line" x="720" y="198" width="138" height="84" rx="18" />
                <path class="blueprint-line" d="M746 232h80M746 252h48" />
                <rect class="blueprint-line" x="743" y="210" width="28" height="18" rx="5" />
              </g>

              <path class="blueprint-line" d="M275 304h84M605 282h45M735 240h-18" />
              <path class="blueprint-line blueprint-orbit" d="M182 178C312 92 577 87 742 178" />
              <path class="blueprint-line blueprint-orbit" d="M190 406C350 480 585 470 758 350" />
            </g>

            <g class="blueprint-signals">
              <circle class="blueprint-signal" cx="406" cy="170" r="3" />
              <circle class="blueprint-signal" cx="620" cy="132" r="2" />
              <circle class="blueprint-signal" cx="733" cy="315" r="2.5" />
              <circle class="blueprint-signal" cx="510" cy="430" r="2" />
            </g>
          </svg>

          <div class="blueprint-tags blueprint-tags-right" aria-hidden="true">
            <span>timeline</span>
            <span>stagger</span>
            <span>svg draw</span>
            <span>anime.js</span>
          </div>

          <div class="blueprint-timeline" aria-hidden="true">
            <div class="timeline-ticks">
              ${Array.from({ length: 74 }, (_, index) => `<span class="${index % 9 === 0 ? "is-major" : ""}"></span>`).join("")}
            </div>
            <span class="timeline-cursor"></span>
          </div>
        </section>

        <div id="chatLog" class="chat-log" aria-live="polite">
          ${visibleMessages.map((message) => `<div class="message ${message.author}">${message.text}</div>`).join("")}
          ${
            isTyping
              ? '<div class="message ai typing-message"><span></span><span></span><span></span></div>'
              : ""
          }
        </div>

        <form id="chatForm" class="chat-form ai-compose">
          <textarea id="chatInput" autocomplete="off" placeholder="Pídele a SubShield AI que revise, active o cancele algo..." aria-label="Pregunta a SubShield AI"></textarea>
          <button type="submit" aria-label="Enviar pregunta">${icons.send}</button>
        </form>

        <div class="ai-suggestion-grid" aria-label="Acciones rapidas">
          <button type="button" data-prompt="Dame un resumen ejecutivo">Resumen ejecutivo</button>
          <button type="button" data-prompt="Que deberia cancelar primero?">Priorizar cancelacion</button>
          <button type="button" data-prompt="Que cortes automaticos tengo programados?">Cortes automaticos</button>
          <button type="button" data-prompt="Activa recordatorios para todas">Activar recordatorios</button>
          <button type="button" data-prompt="Cual es la suscripcion mas cara?">Mayor gasto</button>
          <button type="button" data-prompt="Abre suscripciones">Ver suscripciones</button>
          <button type="button" data-prompt="Abre monitoreo">Abrir monitoreo</button>
          <button type="button" data-prompt="Abre banca">Ver banca</button>
          <button type="button" data-prompt="Que tarjetas tengo vinculadas?">Tarjetas vinculadas</button>
          <button type="button" data-prompt="Dame el monitoreo de riesgos">Riesgos activos</button>
          <button type="button" data-prompt="Cuanto ahorro real tengo?">Ahorro real</button>
        </div>
      </aside>
    `;
  }

  return `
    <aside id="assistant" class="assistant-panel">
      <div class="assistant-header">
        <span class="assistant-icon" aria-hidden="true">${icons.headphones}</span>
        <div>
          <h2>SubShield AI</h2>
          <p>Pregunta por fechas, recordatorios o ahorro.</p>
        </div>
      </div>
      <div id="chatLog" class="chat-log" aria-live="polite">
        ${messages.map((message) => `<div class="message ${message.author}">${message.text}</div>`).join("")}
        ${
          isTyping
            ? '<div class="message ai typing-message"><span></span><span></span><span></span></div>'
            : ""
        }
      </div>
      <form id="chatForm" class="chat-form">
        <input id="chatInput" type="text" autocomplete="off" placeholder="Pidele algo: activa recordatorio para Netflix, abre ahorros, cancela Canva..." aria-label="Pregunta a SubShield AI" />
        <button type="submit" aria-label="Enviar pregunta">${icons.send}</button>
      </form>
    </aside>
  `;
}

export function answerQuestion(question, subscriptions, bankCards = []) {
  const normalized = normalizeQuestion(question);
  const active = getActiveSubscriptions(subscriptions);
  const atRisk = getAtRiskSubscriptions(subscriptions);
  const next = getNextDue(subscriptions);
  const week = active.filter((subscription) => daysUntil(subscription.dueDate) <= 7);
  const month = active.filter((subscription) => daysUntil(subscription.dueDate) <= 30);
  const cancelled = subscriptions.filter((subscription) => subscription.status === "cancelled");
  const reminders = active.filter((subscription) => subscription.reminder);
  const scheduledCutoffs = active.filter(
    (subscription) => subscription.autoCancelEnabled && subscription.autoCancelDate,
  );
  const monthlySpend = getMonthlySpend(subscriptions);
  const annualSpend = monthlySpend * 12;
  const totalSaved = getTotalSaved(subscriptions);
  const atRiskSavings = getPotentialMonthlySavings(subscriptions);
  const realizedMonthlySavings = getRealizedMonthlySavings(subscriptions);
  const monitoringAlerts = getMonitoringInsights(subscriptions, bankCards);
  const unlinked = active.filter((subscription) => !subscription.paymentCardId || !bankCards.some((card) => card.id === subscription.paymentCardId));
  const mostExpensive = [...active].sort((a, b) => Number(b.cost) - Number(a.cost))[0];
  const cheapest = [...active].sort((a, b) => Number(a.cost) - Number(b.cost))[0];
  const leastUsed = [...active].sort((a, b) => Number(a.usage) - Number(b.usage))[0];
  const mostUsed = [...active].sort((a, b) => Number(b.usage) - Number(a.usage))[0];
  const bestCancel = [...atRisk].sort(
    (a, b) => Number(b.cost) * (100 - Number(b.usage)) - Number(a.cost) * (100 - Number(a.usage)),
  )[0];
  const byCategory = active.reduce((groups, subscription) => {
    groups[subscription.category] = (groups[subscription.category] ?? 0) + Number(subscription.cost);
    return groups;
  }, {});
  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const duplicatedCategories = Object.entries(
    active.reduce((groups, subscription) => {
      groups[subscription.category] = [...(groups[subscription.category] ?? []), subscription];
      return groups;
    }, {}),
  ).filter(([, items]) => items.length > 1);
  const namedSubscription = active.find((subscription) =>
    normalized.includes(normalizeQuestion(subscription.name)),
  );

  if (includesAny(normalized, ["hola", "buenos dias", "buenas tardes", "buenas noches", "hey", "hello", "que tal", "holi"])) {
    return randomReply([
      "Hola. Estoy aqui para ayudarte a entender tus suscripciones, cobros y posibles ahorros.",
      "Hola, soy SubShield AI. Puedo revisar tus gastos recurrentes y sugerirte que cortar primero.",
      "Que tal. Preguntame por vencimientos, gasto mensual, bajo uso, duplicados o recomendaciones de cancelacion.",
    ]);
  }

  if (includesAny(normalized, ["gracias", "muchas gracias", "perfecto", "ok gracias", "va gracias", "listo gracias"])) {
    return randomReply([
      "Con gusto. Sigo atento a tus proximos cobros.",
      "De nada. Si quieres, puedo ayudarte a priorizar cancelaciones o revisar el gasto anual.",
      "Listo. Mantengo el radar puesto en vencimientos, bajo uso y ahorro potencial.",
    ]);
  }

  if (isCasualAck(normalized)) {
    return randomReply([
      "Va. Me quedo atento por si quieres revisar otro cobro.",
      "Exacto. A veces lo mas rentable es simplemente ver claro que se esta pagando.",
      "Si quieres seguimos: puedo revisar lo caro, lo olvidado o lo que vence pronto.",
      "Todo bien. Tu cartera acaba de respirar un poquito.",
      "Anotado mentalmente. Bueno, digitalmente. Pero con actitud.",
    ]);
  }

  if (includesAny(normalized, ["jaja", "jeje", "xd", "lol", "me dio risa", "que risa"])) {
    return randomReply([
      "Me rio, pero tambien audito. Es mi balance natural.",
      "Jaja. Las suscripciones tienen comedia involuntaria: entran por $99 y salen como presupuesto anual.",
      "Me alegra. Ahora volvamos a lo serio antes de que otra app cobre en silencio.",
    ]);
  }

  if (includesAny(normalized, ["no entendi", "no entiendo", "explicamelo simple", "mas simple", "en español normal", "como para tontos"])) {
    return "Version simple: reviso que pagas, cuanto lo usas y cuando vence. Si algo cuesta mucho y casi no lo usas, te sugiero cortarlo o poner recordatorio antes del cobro.";
  }

  if (includesAny(normalized, ["me caes bien", "eres buena", "eres bueno", "te quiero", "eres crack", "grande"])) {
    return randomReply([
      "Gracias. Yo tambien aprecio una buena decision financiera tomada a tiempo.",
      "Me lo guardo junto con tus recordatorios importantes.",
      "Eso cuenta como ahorro emocional. No lo puedo graficar, pero se siente.",
    ]);
  }

  if (includesAny(normalized, ["que miedo", "me asuste", "esta grave", "está grave", "auxilio", "ayuda financiera"])) {
    return `No esta perdido. Tu gasto mensual activo es ${money(monthlySpend)}. Podemos empezar por una sola cosa: ${bestCancel ? `revisar ${bestCancel.name}` : "ver el proximo cobro"}. Paso corto, impacto real.`;
  }

  if (includesAny(normalized, ["sorprendeme", "sorpréndeme", "dime algo interesante", "dato curioso", "dato financiero"])) {
    return randomReply([
      `Dato rapido: tu gasto anual proyectado es ${money(annualSpend)}. Suena menos inocente cuando deja de ser mensual, verdad?`,
      bestCancel
        ? `Insight: ${bestCancel.name} combina bajo uso y costo relevante. Es el tipo de suscripcion que suele sobrevivir por inercia.`
        : "Insight: ahora mismo no veo una cancelacion obvia. Eso es una buena senal.",
      `Mini auditoria: ${active.length} activas, ${atRisk.length} en alerta y ${money(totalSaved)} ahorrado acumulado.`,
    ]);
  }

  if (includesAny(normalized, ["quien eres", "que eres", "como funcionas", "eres una ia", "que haces"])) {
    return "Soy SubShield AI, un asistente local de control financiero. Analizo tus suscripciones guardadas, uso, costos, vencimientos y recordatorios para darte recomendaciones basicas.";
  }

  if (includesAny(normalized, ["ayuda", "puedes", "preguntas", "que puedo preguntar"])) {
    return "Puedes preguntarme: cual es la suscripcion mas cara, que deberia cancelar primero, cuanto gasto al mes, que vence esta semana, que no uso, programa corte de Netflix el 2026-06-30, quita corte automatico de Spotify o dame un resumen ejecutivo.";
  }

  if (includesAny(normalized, ["estoy pagando demasiado", "se me hace caro", "me preocupa", "ansiedad", "estres"])) {
    return `Respiremos con numeros: tienes ${active.length} suscripciones activas y un gasto mensual de ${money(monthlySpend)}. El primer paso razonable es revisar ${bestCancel ? bestCancel.name : next?.name ?? "el proximo vencimiento"}, no cortar todo de golpe.`;
  }

  if (includesAny(normalized, ["tarjetas", "tarjeta", "banca", "credenciales bancarias", "metodo de pago", "método de pago"])) {
    if (!bankCards.length) {
      return "No tienes tarjetas agregadas. Abre Banca y agrega una tarjeta para vincularla a tus suscripciones. Los datos sensibles quedan cifrados y censurados por defecto.";
    }

    return `Tienes ${bankCards.length} tarjeta${bankCards.length === 1 ? "" : "s"} guardada${bankCards.length === 1 ? "" : "s"}: ${bankCards
      .map((card) => `${card.nickname} (${card.brand} ${card.maskedNumber.slice(-4)})`)
      .join(", ")}. ${unlinked.length ? `${unlinked.length} suscripcion${unlinked.length === 1 ? "" : "es"} siguen sin tarjeta vinculada.` : "Todas las suscripciones activas tienen tarjeta vinculada."}`;
  }

  if (includesAny(normalized, ["monitoreo", "alertas", "riesgos", "que vigilar", "vigila"])) {
    if (!monitoringAlerts.length) {
      return "Monitoreo estable: no veo bajo uso, cobros urgentes ni suscripciones sin tarjeta vinculada.";
    }

    return `Monitoreo detecto ${monitoringAlerts.length} alerta${monitoringAlerts.length === 1 ? "" : "s"}: ${monitoringAlerts
      .slice(0, 5)
      .map((alert) => `${alert.subscription.name}: ${alert.title}`)
      .join("; ")}.`;
  }

  if (includesAny(normalized, ["resumen ejecutivo", "resumen", "salud", "estado", "diagnostico"])) {
    return buildExecutiveSummary({
      active,
      atRisk,
      monthlySpend,
      annualSpend,
      totalSaved,
      reminders,
      bestCancel,
      next,
      topCategory,
    });
  }

  if (includesAny(normalized, ["por que ahorre", "porque ahorre", "por que ahorre", "por que ahorré", "de donde salio el ahorro", "de donde salio ese ahorro", "por que ahorro"])) {
    if (!cancelled.length) {
      return "Aun no hay ahorro explicado por cancelaciones registradas. Cuando cortes una suscripcion, calculo un ahorro estimado de varios meses y lo sumo al acumulado.";
    }

    return buildSavingsExplanation({ cancelled, totalSaved, monthlySpend, atRiskSavings });
  }

  if (
    includesAny(normalized, [
      "suscripciones actuales",
      "mis suscripciones",
      "que suscripciones tengo",
      "cuales son mis suscripciones",
      "lista de suscripciones",
      "servicios actuales",
      "planes actuales",
      "que tengo activo",
      "que tengo contratado",
    ])
  ) {
    if (!active.length) {
      return "No tienes suscripciones activas registradas. Puedes agregar una desde la ventana de Suscripciones.";
    }

    return buildActiveSubscriptionsReport({ active, monthlySpend, atRisk, next });
  }

  if (namedSubscription) {
    const autoCancel = namedSubscription.autoCancelEnabled && namedSubscription.autoCancelDate
      ? ` Tiene corte automatico programado para el ${formatDate(namedSubscription.autoCancelDate)}.`
      : " No tiene corte automatico programado.";
    return `${namedSubscription.name}: cuesta ${money(namedSubscription.cost)} al mes, vence el ${formatDate(namedSubscription.dueDate)}, tiene ${namedSubscription.usage}% de uso y su estado es ${namedSubscription.status === "watch" ? "bajo uso" : "activo"}.${autoCancel}`;
  }

  if (includesAny(normalized, ["mas cara", "suscripcion mas cara", "cual es la mas cara", "caro", "costoso", "mayor costo"])) {
    return mostExpensive
      ? `La suscripcion mas cara activa es ${mostExpensive.name}: ${money(mostExpensive.cost)} al mes. Su uso es ${mostExpensive.usage}% y vence el ${formatDate(mostExpensive.dueDate)}.`
      : "No tienes suscripciones activas para comparar costos.";
  }

  if (includesAny(normalized, ["mas barata", "barata", "menor costo", "menos cuesta"])) {
    return cheapest
      ? `La suscripcion activa mas barata es ${cheapest.name}: ${money(cheapest.cost)} al mes. Aunque sea barata, vale la pena revisarla si casi no la usas.`
      : "No tienes suscripciones activas para comparar precios.";
  }

  if (includesAny(normalized, ["deberia cancelar primero", "cancelar primero", "prioridad", "recomienda", "urgente", "que corto primero", "cual corto"])) {
    if (!bestCancel) {
      return "No veo una cancelacion urgente. La prioridad seria mantener recordatorios activos y revisar el proximo vencimiento antes del cobro.";
    }
    return `Mi primera recomendacion seria ${bestCancel.name}: cuesta ${money(bestCancel.cost)}, tiene ${bestCancel.usage}% de uso y vence el ${formatDate(bestCancel.dueDate)}. Es el mejor candidato por impacto y baja actividad.`;
  }

  if (includesAny(normalized, ["corte automatico", "cancelacion automatica", "cancelaciones automaticas", "auto cancel", "autocancel", "programadas", "programado"])) {
    if (!scheduledCutoffs.length) {
      return "No tienes cortes automaticos programados. Puedes decir: programa corte de Netflix el 2026-06-30.";
    }

    return `Cortes automaticos programados: ${scheduledCutoffs
      .map((item) => `${item.name} el ${formatDate(item.autoCancelDate)}`)
      .join(", ")}. Si cambias de idea, dime: quita corte automatico de Netflix.`;
  }

  if (includesAny(normalized, ["cancel", "bajo uso", "cortar", "eliminar", "quitar", "dar de baja"])) {
    return atRisk.length
      ? `Revisaria ${atRisk.map((item) => `${item.name} con ${item.usage}% de uso`).join(", ")} antes de renovar.`
      : "No detecto suscripciones activas con bajo uso en este momento.";
  }

  if (includesAny(normalized, ["menos uso", "no uso", "sin usar", "olvidada", "olvidadas", "casi no uso", "no estoy usando"])) {
    return leastUsed
      ? `La suscripcion menos usada es ${leastUsed.name}, con ${leastUsed.usage}% de uso. Ultimo registro: ${leastUsed.lastUsed}. Si es un servicio olvidado, puedes programar un corte automatico antes del proximo cobro.`
      : "No tengo datos de uso activos para analizar.";
  }

  if (includesAny(normalized, ["mas uso", "uso mas", "mas utilizada", "mejor uso", "cual uso mas"])) {
    return mostUsed
      ? `La mas usada es ${mostUsed.name}, con ${mostUsed.usage}% de uso. Esa no la cortaria sin revisar si sigue siendo importante.`
      : "No tengo datos de uso activos para analizar.";
  }

  if (includesAny(normalized, ["vence", "fecha", "semana", "proximo cobro", "proxima renovacion", "renueva"])) {
    if (!week.length) {
      return `No tienes vencimientos en los proximos 7 dias. El siguiente es ${next?.name ?? "ninguno"}: ${next ? formatDate(next.dueDate) : "--"}.`;
    }
    return `Esta semana vencen: ${week.map((item) => `${item.name} (${formatDate(item.dueDate)})`).join(", ")}. Si no quieres que renueven, puedo dejar un corte automatico por fecha.`;
  }

  if (includesAny(normalized, ["este mes", "30 dias", "mes", "cobros del mes"])) {
    return month.length
      ? `En los proximos 30 dias se cobran: ${month.map((item) => `${item.name} (${formatDate(item.dueDate)}, ${money(item.cost)})`).join(", ")}. Total comprometido: ${money(month.reduce((total, item) => total + Number(item.cost), 0))}.`
      : "No tienes cobros activos en los proximos 30 dias.";
  }

  if (includesAny(normalized, ["recordatorio", "recuerd", "avisame", "avisa", "notifica"])) {
    if (includesAny(normalized, ["activar", "pon", "crear", "agrega"])) {
      return next
        ? `Puedo ayudarte a ubicarlo: el proximo servicio a recordar seria ${next.name}, que vence el ${formatDate(next.dueDate)}. Activalo con la campana de su tarjeta.`
        : "No veo suscripciones activas para crear recordatorios.";
    }
    return reminders.length
      ? `Tienes recordatorios activos para ${reminders.map((item) => item.name).join(", ")}.`
      : "Aun no hay recordatorios activos. Puedes activar uno con la campana.";
  }

  if (includesAny(normalized, ["estrategia de ahorro", "plan de ahorro", "como ahorro mas", "quiero ahorrar"])) {
    return buildSavingsStrategy({ bestCancel, monthlySpend, atRiskSavings, duplicatedCategories });
  }

  if (includesAny(normalized, ["ahorro", "ahorrado", "ahorrar", "reducir"])) {
    return cancelled.length
      ? buildSavingsExplanation({ cancelled, totalSaved, monthlySpend, atRiskSavings })
      : `SubShield registra ${money(totalSaved)} de ahorro acumulado y ${money(realizedMonthlySavings)} de ahorro mensual activo. Si cortas los servicios de bajo uso, podrias reducir otros ${money(atRiskSavings)} al mes.`;
  }

  if (includesAny(normalized, ["gasto", "pago", "cuanto pago", "mensualidad", "total", "cuanto estoy pagando", "cuanto me cuesta"])) {
    return `Tu gasto mensual activo es ${money(monthlySpend)}. Hay ${active.length} suscripciones cobrando actualmente.`;
  }

  if (includesAny(normalized, ["anual", "ano", "12 meses", "proyeccion", "cuanto gastare"])) {
    return `Si no cambias nada, tu gasto proyectado a 12 meses es ${money(annualSpend)}. Con las cancelaciones de bajo uso sugeridas bajaria a ${money((monthlySpend - atRiskSavings) * 12)}.`;
  }

  if (includesAny(normalized, ["categoria", "rubro", "tipo", "en que gasto mas", "donde gasto mas"])) {
    return topCategory
      ? `Tu categoria con mayor gasto es ${topCategory[0]} con ${money(topCategory[1])} al mes. Desglose: ${Object.entries(byCategory)
          .map(([category, total]) => `${category}: ${money(total)}`)
          .join(", ")}.`
      : "No hay gasto activo por categoria todavia.";
  }

  if (includesAny(normalized, ["duplicada", "duplicado", "solapan", "parecidas", "similar", "repetidas"])) {
    return duplicatedCategories.length
      ? `Hay posibles solapamientos por categoria: ${duplicatedCategories
          .map(([category, items]) => `${category}: ${items.map((item) => item.name).join(" + ")}`)
          .join("; ")}. Conviene elegir una por categoria si buscas ahorrar.`
      : "No veo categorias con mas de una suscripcion activa. No detecto duplicados evidentes.";
  }

  if (includesAny(normalized, ["canceladas", "cortadas", "historial", "ya cancele"])) {
    return cancelled.length
      ? `Suscripciones ya cortadas: ${cancelled.map((item) => `${item.name} (${money(item.saved)} ahorrado estimado)`).join(", ")}.`
      : "Todavia no hay suscripciones cortadas en esta cuenta.";
  }

  if (includesAny(normalized, ["explica", "por que", "criterio", "decision", "razon"])) {
    return "Uso tres senales: bajo uso (25% o menos), costo mensual y cercania del vencimiento. Si una suscripcion cuesta mucho, se usa poco y vence pronto, la marco como prioridad de cancelacion.";
  }

  if (includesAny(normalized, ["vale la pena", "conviene", "mantener", "me quedo con"])) {
    const strongUsage = active.filter((subscription) => Number(subscription.usage) >= 60);
    return strongUsage.length
      ? `Yo mantendria por ahora: ${strongUsage.map((item) => `${item.name} (${item.usage}% de uso)`).join(", ")}. Tienen uso suficiente para justificar una revision mas cuidadosa antes de cancelar.`
      : "No veo una suscripcion con uso claramente alto. Revisaria si alguna es indispensable antes de decidir.";
  }

  if (includesAny(normalized, ["presupuesto", "budget", "limite", "tope"])) {
    const suggestedLimit = Math.max(300, Math.round((monthlySpend - atRiskSavings) / 50) * 50);
    return `Tu gasto actual es ${money(monthlySpend)}. Un tope realista despues de recortar bajo uso seria alrededor de ${money(suggestedLimit)} al mes. Para sostenerlo, programa cortes automaticos en servicios de baja prioridad antes de que renueven.`;
  }

  if (includesAny(normalized, ["broma", "cuentame algo", "aburrido"])) {
    return randomReply([
      "Dato financiero ligeramente doloroso: una suscripcion pequena puede parecer invisible, hasta que la multiplicas por 12. Ahi es cuando se pone seria.",
      "Las suscripciones son como plantas: si no las revisas, crecen. Solo que estas no dan oxigeno, dan cargos.",
      "Mi superpoder es mirar cargos recurrentes sin parpadear. Es menos glamoroso que volar, pero más rentable.",
      "Una app de $99 al mes diciendo 'soy poquito' es básicamente el villano de bajo presupuesto.",
    ]);
  }

  return randomReply([
    "Te sigo. Para conectarlo con tus suscripciones, puedes pedirme: que tengo activo, que corto primero o por que ahorre tanto.",
    "Puedo ayudarte con eso si lo aterrizamos a tus cobros. Prueba: revisa mis suscripciones actuales o dame una estrategia de ahorro.",
    "Entendido. Mi terreno fuerte son tus pagos recurrentes: costos, uso, vencimientos, recordatorios y cancelaciones.",
    "No lo quiero inventar. Dame una pista financiera: gasto, vencimientos, ahorro, recordatorios o suscripciones actuales.",
  ]);
}

export function getAssistantAction(question, subscriptions, bankCards = []) {
  const normalized = normalizeQuestion(question);
  const target = findSubscriptionByQuestion(normalized, subscriptions);
  const catalogItem = findCatalogItemByQuestion(normalized);
  const next = getNextDue(subscriptions);
  const targetCard = findCardByQuestion(normalized, bankCards);

  if (isClearAutoCancelCommand(normalized)) {
    if (!target) {
      return {
        type: "message",
        message: "Dime de que suscripcion quito el corte automatico, por ejemplo: quita corte automatico de Netflix.",
      };
    }

    return {
      type: "clearAutoCancel",
      id: target.id,
      message: `Listo. Quite el corte automatico de ${target.name}.`,
    };
  }

  if (isScheduleAutoCancelCommand(normalized)) {
    if (!target) {
      return {
        type: "message",
        message: "Puedo programar el corte, pero dime el servicio. Ejemplo: programa corte de Netflix el 2026-06-30.",
      };
    }

    if (target.status === "cancelled") {
      return {
        type: "message",
        message: `${target.name} ya esta cortada. No hace falta programar otro corte automatico.`,
      };
    }

    const autoCancelDate = extractAutoCancelDate(question, normalized);
    if (!autoCancelDate) {
      return {
        type: "message",
        message: "Necesito una fecha valida para programarlo. Prueba: programa corte de Netflix el 2026-06-30 o el 30/06/2026.",
      };
    }

    return {
      type: "scheduleAutoCancel",
      id: target.id,
      date: autoCancelDate,
      message: `Listo. Programe el corte automatico de ${target.name} para el ${formatDate(autoCancelDate)}. Ese dia se marcara como cortada y se actualizara el ahorro estimado.`,
    };
  }

  if (includesAny(normalized, ["vincula", "vincular", "asocia", "asociar", "paga con", "usar tarjeta", "usa tarjeta"])) {
    if (!target) {
      return {
        type: "message",
        message: "Dime que suscripcion quieres vincular. Ejemplo: vincula Netflix con la tarjeta 4242.",
      };
    }

    if (!bankCards.length) {
      return {
        type: "message",
        message: "No tienes tarjetas guardadas. Abre Banca, agrega una tarjeta y despues la vinculo a la suscripcion.",
      };
    }

    const card = targetCard ?? bankCards[0];
    return {
      type: "linkCard",
      subscriptionId: target.id,
      cardId: card.id,
      message: `Listo. Vincule ${target.name} con ${card.nickname} (${card.brand} ${card.maskedNumber.slice(-4)}).`,
    };
  }

  if (includesAny(normalized, ["agrega", "agregar", "anade", "añade", "registrar", "registra", "alta de", "crear suscripcion"])) {
    if (!catalogItem) {
      return {
        type: "message",
        message: "Puedo agregarla, pero necesito que sea un servicio del catalogo. Prueba: agrega Netflix, agrega Spotify, agrega Disney+, agrega Microsoft 365 o agrega ChatGPT.",
      };
    }

    const alreadyExists = subscriptions.some(
      (subscription) =>
        subscription.status !== "cancelled" &&
        normalizeQuestion(subscription.name) === normalizeQuestion(catalogItem.name),
    );

    if (alreadyExists) {
      return {
        type: "message",
        message: `${catalogItem.name} ya esta registrada como suscripcion activa.`,
      };
    }

    return {
      type: "addSubscription",
      catalogId: catalogItem.id,
      message: `Listo. Agregue ${catalogItem.name} desde el catalogo con precio de referencia de ${money(catalogItem.cost)} al mes. Le puse vencimiento estimado a 30 dias.`,
    };
  }

  if (includesAny(normalized, ["abre ahorros", "ir a ahorros", "muestra ahorros", "ver ahorros", "ventana de ahorros"])) {
    return {
      type: "navigate",
      view: "savings",
      message: "Listo. Abri la ventana de ahorros para que veas impacto mensual, potencial y proyeccion.",
    };
  }

  if (includesAny(normalized, ["abre monitoreo", "ir a monitoreo", "muestra monitoreo", "ver monitoreo", "ventana de monitoreo"])) {
    return {
      type: "navigate",
      view: "monitoring",
      message: "Listo. Abri monitoreo para revisar servicios con bajo uso y acciones sugeridas.",
    };
  }

  if (includesAny(normalized, ["abre ia", "ir a ia", "muestra ia", "principal", "inicio", "command center"])) {
    return {
      type: "navigate",
      view: "ai",
      message: "Listo. Volvi al centro de control de SubShield AI.",
    };
  }

  if (includesAny(normalized, ["abre banca", "ir a banca", "muestra banca", "ver banca", "credenciales bancarias", "tarjetas bancarias", "ver tarjetas"])) {
    return {
      type: "navigate",
      view: "banking",
      message: "Listo. Abri la boveda bancaria. Los datos sensibles estan censurados hasta verificar identidad.",
    };
  }

  if (includesAny(normalized, ["abre suscripciones", "ir a suscripciones", "muestra suscripciones", "ver suscripciones", "lista de suscripciones"])) {
    return {
      type: "navigate",
      view: "subscriptions",
      message: "Listo. Abri la ventana de suscripciones.",
    };
  }

  if (includesAny(normalized, ["recordatorio a todas", "recordatorios a todas", "recordatorios para todas"])) {
    const shouldDisableAll = includesAny(normalized, ["desactivar", "desactiva", "quita", "elimina", "apaga"]);
    return {
      type: "setAllReminders",
      value: !shouldDisableAll,
      message: shouldDisableAll
        ? "Listo. Desactive recordatorios para todas las suscripciones activas."
        : "Listo. Active recordatorios para todas las suscripciones activas.",
    };
  }

  if (
    includesAny(normalized, ["activar recordatorio", "activa recordatorio", "pon recordatorio", "crear recordatorio", "agrega recordatorio", "avisame", "notificame"])
  ) {
    const reminderTarget = target ?? next;
    if (!reminderTarget) {
      return {
        type: "message",
        message: "No encontre una suscripcion activa para activar recordatorio.",
      };
    }

    return {
      type: "setReminder",
      id: reminderTarget.id,
      value: true,
      message: `Listo. Active el recordatorio de ${reminderTarget.name} para el ${formatDate(reminderTarget.dueDate)}.`,
    };
  }

  if (
    includesAny(normalized, ["desactivar recordatorio", "desactiva recordatorio", "quita recordatorio", "elimina recordatorio", "sin recordatorio"])
  ) {
    if (!target) {
      return {
        type: "message",
        message: "Dime de que suscripcion quito el recordatorio, por ejemplo: quita recordatorio de Netflix.",
      };
    }

    return {
      type: "setReminder",
      id: target.id,
      value: false,
      message: `Listo. Desactive el recordatorio de ${target.name}.`,
    };
  }

  if (includesAny(normalized, ["cancela", "cancelar", "corta", "cortar", "dar de baja"]) && target) {
    return {
      type: "cancel",
      id: target.id,
      message: `Listo. Marque ${target.name} como cortada y actualice el ahorro estimado.`,
    };
  }

  if (includesAny(normalized, ["restaura", "restaurar", "reactiva", "activar suscripcion"]) && target) {
    return {
      type: "restore",
      id: target.id,
      message: `Listo. Restaure ${target.name} y vuelve al monitoreo activo.`,
    };
  }

  return null;
}

function includesAny(text, terms) {
  return terms.some((term) => text.includes(term));
}

function isScheduleAutoCancelCommand(text) {
  return includesAny(text, ["programa", "agenda", "pon", "activa", "automatico", "automatica", "auto cancel", "autocancel"]) &&
    includesAny(text, ["corte", "cortar", "cancelacion", "cancelar", "dar de baja"]);
}

function isClearAutoCancelCommand(text) {
  return includesAny(text, ["quita", "quitar", "borra", "borrar", "elimina", "eliminar", "desactiva", "desactivar", "limpia", "cancela el corte"]) &&
    includesAny(text, ["corte automatico", "cancelacion automatica", "auto cancel", "autocancel", "programado", "programada"]);
}

function extractAutoCancelDate(question, normalizedQuestion) {
  if (normalizedQuestion.includes("manana")) {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return toDateKey(date);
  }

  if (normalizedQuestion.includes("hoy")) {
    return toDateKey(new Date());
  }

  const isoMatch = question.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    return validDateKey(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const slashMatch = question.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (slashMatch) {
    return validDateKey(Number(slashMatch[3]), Number(slashMatch[2]), Number(slashMatch[1]));
  }

  return null;
}

function validDateKey(year, month, day) {
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return toDateKey(date);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isCasualAck(text) {
  return [
    "ok",
    "okay",
    "okey",
    "ah ok",
    "ah okay",
    "ah okey",
    "va",
    "vale",
    "sale",
    "listo",
    "entendido",
    "ya vi",
    "mmm",
    "aja",
    "ajam",
    "bueno",
  ].includes(text);
}

export function normalizeQuestion(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,;:"“”'()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function randomReply(replies) {
  return replies[Math.floor(Math.random() * replies.length)];
}

function findCardByQuestion(normalizedQuestion, bankCards) {
  return bankCards.find((card) => {
    const normalizedNickname = normalizeQuestion(card.nickname);
    return (
      normalizedQuestion.includes(normalizedNickname) ||
      normalizedQuestion.includes(card.last4) ||
      normalizedQuestion.includes(card.maskedNumber.slice(-4)) ||
      normalizedQuestion.includes(normalizeQuestion(card.brand))
    );
  });
}

function findSubscriptionByQuestion(normalizedQuestion, subscriptions) {
  return subscriptions.find((subscription) => {
    const normalizedName = normalizeQuestion(subscription.name);
    const firstWord = normalizedName.split(" ")[0];
    return normalizedQuestion.includes(normalizedName) || normalizedQuestion.includes(firstWord);
  });
}

function findCatalogItemByQuestion(normalizedQuestion) {
  return subscriptionCatalog.find((item) => {
    const normalizedName = normalizeQuestion(item.name);
    const firstWord = normalizedName.split(" ")[0];
    return normalizedQuestion.includes(normalizedName) || normalizedQuestion.includes(firstWord);
  });
}

function buildSavingsExplanation({ cancelled, totalSaved, monthlySpend, atRiskSavings }) {
  const recoveredMonthly = cancelled.reduce((total, item) => total + Number(item.cost), 0);
  const rows = cancelled
    .map(
      (item) =>
        `- ${item.name}: ${money(item.cost)}/mes evitados; ahorro registrado ${money(item.saved)}; ultimo estado: ${item.lastUsed}.`,
    )
    .join("\n");

  return `Desglose del ahorro acumulado

Total registrado: ${money(totalSaved)}
Origen: suscripciones marcadas como cortadas o canceladas.

Detalle por servicio:
${rows}

Lectura financiera:
- Es un ahorro estimado, no dinero nuevo: representa pagos futuros que ya no deberian ocurrir.
- Las cancelaciones equivalen a ${money(recoveredMonthly)} menos de gasto mensual recurrente.
- Si mantienes el gasto activo actual, tu base mensual queda en ${money(monthlySpend)}.

Siguiente paso recomendado:
${atRiskSavings > 0 ? `Todavia hay ${money(atRiskSavings)} al mes en servicios de bajo uso que podrian revisarse.` : "No veo ahorro adicional inmediato por bajo uso. Mantendria recordatorios activos para evitar renovaciones sorpresa."}`;
}

function buildActiveSubscriptionsReport({ active, monthlySpend, atRisk, next }) {
  const rows = active
    .map((item) => {
      const status = item.status === "watch" ? "bajo uso" : "activa";
      return `- ${item.name}: ${money(item.cost)}/mes; vence ${formatDate(item.dueDate)}; uso ${item.usage}%; estado ${status}.`;
    })
    .join("\n");

  return `Inventario actual de suscripciones

Total activo mensual: ${money(monthlySpend)}
Suscripciones activas: ${active.length}
Alertas de bajo uso: ${atRisk.length}
Proximo cobro: ${next ? `${next.name} el ${formatDate(next.dueDate)}` : "sin cobros activos"}

Detalle:
${rows}

Lectura rapida:
${atRisk.length ? `Hay ${atRisk.length} servicio(s) que conviene revisar antes de renovar.` : "No veo servicios activos con bajo uso en este momento."}`;
}

function buildSavingsStrategy({ bestCancel, monthlySpend, atRiskSavings, duplicatedCategories }) {
  const targetBudget = Math.max(300, Math.round((monthlySpend - atRiskSavings) / 50) * 50);
  const duplicateLine = duplicatedCategories.length
    ? duplicatedCategories
        .map(([category, items]) => `${category}: ${items.map((item) => item.name).join(" + ")}`)
        .join("; ")
    : "no detecto duplicados evidentes";

  return `Estrategia de ahorro recomendada

1. Primer recorte
${bestCancel ? `Revisaria ${bestCancel.name}: cuesta ${money(bestCancel.cost)}, tiene ${bestCancel.usage}% de uso y vence el ${formatDate(bestCancel.dueDate)}.` : "No hay un candidato urgente de cancelacion por bajo uso."}

2. Control preventivo
Activa recordatorios para todos los cobros. Esto evita que una renovacion se cuele por inercia.

3. Duplicados o solapamientos
${duplicateLine}.

4. Presupuesto objetivo
Tu gasto actual es ${money(monthlySpend)}. Un objetivo razonable seria ${money(targetBudget)} al mes.

5. Impacto estimado
${atRiskSavings > 0 ? `Si cortas los servicios de bajo uso, podrias liberar ${money(atRiskSavings)} al mes.` : "Ahora mismo no veo ahorro mensual adicional por bajo uso, asi que el foco deberia ser prevencion."}`;
}

function buildExecutiveSummary({
  active,
  atRisk,
  monthlySpend,
  annualSpend,
  totalSaved,
  reminders,
  bestCancel,
  next,
  topCategory,
}) {
  return `Resumen ejecutivo de tus suscripciones

Estado general:
- Suscripciones activas: ${active.length}
- Gasto mensual: ${money(monthlySpend)}
- Proyeccion anual: ${money(annualSpend)}
- Ahorro acumulado: ${money(totalSaved)}
- Alertas de bajo uso: ${atRisk.length}
- Recordatorios activos: ${reminders.length}

Riesgo principal:
${bestCancel ? `${bestCancel.name} es el candidato mas fuerte a revisar: ${money(bestCancel.cost)}/mes, ${bestCancel.usage}% de uso y vencimiento el ${formatDate(bestCancel.dueDate)}.` : "No hay una cancelacion urgente detectada por bajo uso."}

Proximo movimiento:
${next ? `El siguiente cobro relevante es ${next.name}, el ${formatDate(next.dueDate)}.` : "No hay proximos cobros activos registrados."}

Concentracion de gasto:
${topCategory ? `La categoria que mas pesa es ${topCategory[0]} con ${money(topCategory[1])}/mes.` : "Aun no hay suficiente gasto activo para agrupar por categoria."}

Recomendacion:
1. Revisa primero el riesgo principal.
2. Mantén recordatorios activos.
3. Usa la ventana de monitoreo para confirmar bajo uso.
4. Si todo es necesario, define un tope mensual y evita agregar nuevos servicios sin cancelar uno anterior.`;
}
