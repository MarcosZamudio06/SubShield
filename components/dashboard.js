import { animateActionFeedback, animateDashboardView } from "./animations.js?v=blueprint1";
import { assistantTemplate, getAssistantAction } from "./assistant.js?v=blueprint1";
import { bankCardDialogTemplate, bankingTemplate } from "./banking.js?v=finance4";
import { icons } from "./icons.js?v=finance4";
import { headerTemplate, shellTemplate } from "./layout.js?v=finance4";
import { metricsTemplate } from "./metrics.js?v=finance4";
import { monitoringTemplate } from "./monitoring.js?v=finance4";
import { savingsTemplate } from "./savings.js?v=finance4";
import { subscriptionDialogTemplate } from "./modal.js?v=finance4";
import { subscriptionsTemplate } from "./subscriptions.js?v=finance4";
import { subscriptionCatalog } from "../data/seed.js";
import { logout, verifyAccountPassword } from "../services/auth.js?v=finance4";
import { addBankCard, deleteBankCard, getBankCards, revealBankCard } from "../services/banking.js?v=finance4";
import { verifyPlatformBiometric } from "../services/biometric.js?v=finance4";
import {
  buildOpenRouterErrorMessage,
  ensureOpenRouterConfigured,
  OPENROUTER_CONFIGURATION_MESSAGE,
  generateOpenRouterAssistantAnswer,
  isOpenRouterConfigured,
} from "../services/openrouter.js?v=finance4";
import { getSubscriptions, saveSubscriptions } from "../services/storage.js?v=finance4";
import { escapeHtml, formatDate, money } from "../utils/format.js";
import { applyDueAutoCancellations, getActiveSubscriptions } from "../utils/subscriptions.js?v=finance4";

let currentFilter = "all";
let activeView = "ai";
let aiTyping = false;
let messages = [
  {
    author: "ai",
    text: "Hola. Soy tu centro de control de SubShield. Puedo activar recordatorios, abrir ventanas, analizar gastos, priorizar cancelaciones y modificar suscripciones desde el chat.",
  },
];

export function renderDashboard(root, session, onLogout) {
  let subscriptions = getSubscriptions(session.id);
  let bankCards = getBankCards(session.id);
  let revealedCard = null;
  let bankAuthStatus = "";

  function applyDueCutoffs() {
    const dueAutoCancellations = applyDueAutoCancellations(subscriptions);
    if (dueAutoCancellations.applied > 0) {
      subscriptions = dueAutoCancellations.subscriptions;
      saveSubscriptions(session.id, subscriptions);
    }
  }

  function persist(nextSubscriptions) {
    subscriptions = nextSubscriptions;
    saveSubscriptions(session.id, subscriptions);
    redrawMain();
  }

  function redrawMain() {
    applyDueCutoffs();

    root.innerHTML = shellTemplate({
      activeCount: getActiveSubscriptions(subscriptions).length,
      activeView,
    });

    const main = root.querySelector(".main");
    main.innerHTML = `
      ${
        activeView === "ai"
          ? ""
          : headerTemplate(session, getViewTitle(), {
              showAdd: activeView === "subscriptions" || activeView === "banking",
              addButtonId: activeView === "banking" ? "addBankCardBtn" : "addSubscriptionBtn",
              addLabel: activeView === "banking" ? "Agregar tarjeta" : "Agregar",
              addIcon: activeView === "banking" ? icons.lock : icons.add,
            })
      }
      ${viewTemplate()}
      ${subscriptionDialogTemplate(bankCards)}
      ${bankCardDialogTemplate()}
    `;

    bindEvents();
    void animateDashboardView(root);
    const chatLog = root.querySelector("#chatLog");
    if (chatLog) {
      chatLog.scrollTop = chatLog.scrollHeight;
    }
  }

  function getViewTitle() {
    if (activeView === "savings") {
      return "Ahorros";
    }
    if (activeView === "monitoring") {
      return "Monitoreo";
    }
    if (activeView === "banking") {
      return "Credenciales bancarias";
    }
    if (activeView === "ai") {
      return "SubShield AI";
    }
    return "Suscripciones actuales";
  }

  function viewTemplate() {
    if (activeView === "ai") {
      return `
        <section class="ai-home">
          ${assistantTemplate(messages, aiTyping, { variant: "full", subscriptions })}
        </section>
      `;
    }

    if (activeView === "savings") {
      return `<section class="view-window">${metricsTemplate(subscriptions)}${savingsTemplate(subscriptions, true)}</section>`;
    }

    if (activeView === "monitoring") {
      return `<section class="view-window">${metricsTemplate(subscriptions)}${monitoringTemplate(subscriptions, true, bankCards)}</section>`;
    }

    if (activeView === "banking") {
      return bankingTemplate(bankCards, revealedCard, bankAuthStatus);
    }

    return `
      ${metricsTemplate(subscriptions)}
      <section id="subscriptions" class="view-window">
        ${subscriptionsTemplate(subscriptions, currentFilter, bankCards)}
      </section>
    `;
  }

  function addMessage(text, author = "ai") {
    messages = [...messages, { author, text: escapeHtml(text) }];
    redrawMain();
  }

  function cancelSubscription(id) {
    const nextSubscriptions = subscriptions.map((subscription) => {
      if (subscription.id !== id || subscription.status === "cancelled") {
        return subscription;
      }

      return {
        ...subscription,
        status: "cancelled",
        usage: 0,
        saved: Number(subscription.saved ?? 0) + Number(subscription.cost) * 6,
        cancelledAt: new Date().toISOString().slice(0, 10),
        lastUsed: "Cancelada por SubShield",
        reminder: false,
        autoCancelEnabled: false,
        autoCancelDate: "",
      };
    });
    const cancelled = subscriptions.find((subscription) => subscription.id === id);
    persist(nextSubscriptions);
    if (cancelled) {
      addMessage(
        `${cancelled.name} fue marcada como cortada. Estimamos ${money(cancelled.cost * 6)} de ahorro en 6 meses.`,
      );
    }
  }

  function bindEvents() {
    const logoutButton = root.querySelector("#logoutBtn");
    if (logoutButton) {
      logoutButton.addEventListener("click", () => {
        logout();
        messages = messages.slice(0, 1);
        activeView = "ai";
        revealedCard = null;
        bankAuthStatus = "";
        onLogout();
      });
    }

    root.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        void animateActionFeedback(button);
        activeView = button.dataset.view;
        revealedCard = null;
        bankAuthStatus = "";
        redrawMain();
      });
    });

    const addSubscriptionButton = root.querySelector("#addSubscriptionBtn");
    if (addSubscriptionButton) {
      addSubscriptionButton.addEventListener("click", () => {
        const dialog = root.querySelector("#subscriptionDialog");
        dialog.showModal();
        updateCatalogPreview();
        dialog.querySelector("#catalogSelect").focus();
      });
    }

    const addBankCardButton = root.querySelector("#addBankCardBtn");
    if (addBankCardButton) {
      addBankCardButton.addEventListener("click", () => {
        const dialog = root.querySelector("#bankCardDialog");
        dialog.showModal();
        dialog.querySelector('input[name="nickname"]').focus();
      });
    }

    root.querySelector("#closeDialogBtn").addEventListener("click", () => {
      root.querySelector("#subscriptionDialog").close();
    });

    root.querySelector("#closeBankCardDialogBtn").addEventListener("click", () => {
      root.querySelector("#bankCardDialog").close();
    });

    root.querySelector("#closeRevealCardDialogBtn").addEventListener("click", () => {
      root.querySelector("#revealCardDialog").close();
    });

    root.querySelectorAll(".filter-button").forEach((button) => {
      button.addEventListener("click", () => {
        void animateActionFeedback(button);
        currentFilter = button.dataset.filter;
        redrawMain();
      });
    });

    root.querySelectorAll("[data-card-link-id]").forEach((select) => {
      select.addEventListener("change", () => {
        const subscriptionId = select.dataset.cardLinkId;
        subscriptions = subscriptions.map((subscription) =>
          subscription.id === subscriptionId
            ? {
                ...subscription,
                paymentCardId: select.value,
              }
            : subscription,
        );
        saveSubscriptions(session.id, subscriptions);
        redrawMain();
      });
    });

    root.querySelectorAll("[data-bank-action='reveal']").forEach((button) => {
      button.addEventListener("click", () => {
        const dialog = root.querySelector("#revealCardDialog");
        dialog.querySelector('input[name="cardId"]').value = button.dataset.cardId;
        dialog.showModal();
        dialog.querySelector('input[name="password"]').focus();
      });
    });

    root.querySelectorAll("[data-bank-action='delete']").forEach((button) => {
      button.addEventListener("click", () => {
        const deletedCardId = button.dataset.cardId;
        deleteBankCard(session.id, deletedCardId);
        bankCards = getBankCards(session.id);
        subscriptions = subscriptions.map((subscription) =>
          subscription.paymentCardId === deletedCardId
            ? {
                ...subscription,
                paymentCardId: "",
              }
            : subscription,
        );
        saveSubscriptions(session.id, subscriptions);
        revealedCard = null;
        bankAuthStatus = "";
        redrawMain();
      });
    });

    root.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.id;
        const action = button.dataset.action;

        if (action === "cancel") {
          cancelSubscription(id);
          return;
        }

        if (action === "restore") {
          const restored = subscriptions.find((subscription) => subscription.id === id);
          persist(
            subscriptions.map((subscription) =>
              subscription.id === id
                ? {
                    ...subscription,
                    status: Number(subscription.usage) <= 25 ? "watch" : "active",
                    saved: 0,
                    cancelledAt: "",
                    lastUsed: "Restaurada hoy",
                  }
                : subscription,
            ),
          );
          if (restored) {
            addMessage(`${restored.name} fue restaurada y vuelve al monitoreo activo.`);
          }
          return;
        }

        if (action === "openBanking") {
          activeView = "banking";
          redrawMain();
          return;
        }

        if (action === "remind") {
          const target = subscriptions.find((subscription) => subscription.id === id);
          persist(
            subscriptions.map((subscription) =>
              subscription.id === id
                ? {
                    ...subscription,
                    reminder: !subscription.reminder,
                  }
                : subscription,
            ),
          );
          if (target) {
            addMessage(
              target.reminder
                ? `Recordatorio desactivado para ${target.name}.`
                : `Recordatorio activado para ${target.name} el ${formatDate(target.dueDate)}.`,
            );
          }
        }
      });
    });

    const catalogSelect = root.querySelector("#catalogSelect");
    if (catalogSelect) {
      catalogSelect.addEventListener("change", updateCatalogPreview);
      updateCatalogPreview();
    }

    root.querySelector("#bankCardForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const error = root.querySelector("#bankCardError");
      error.textContent = "";

      if (!verifyAccountPassword(session.id, data.get("password").toString())) {
        error.textContent = "La contrasena del perfil no coincide.";
        return;
      }

      try {
        await addBankCard(session.id, data, data.get("password").toString());
        bankCards = getBankCards(session.id);
        revealedCard = null;
        bankAuthStatus = "";
        root.querySelector("#bankCardDialog").close();
        form.reset();
        redrawMain();
      } catch (errorMessage) {
        error.textContent = errorMessage.message;
      }
    });

    root.querySelector("#revealCardForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const password = data.get("password").toString();
      const error = root.querySelector("#revealCardError");
      error.textContent = "";

      if (!verifyAccountPassword(session.id, password)) {
        error.textContent = "La contrasena del perfil no coincide.";
        return;
      }

      try {
        const biometricResult = await verifyPlatformBiometric(session);
        revealedCard = await revealBankCard(session.id, data.get("cardId").toString(), password);
        bankAuthStatus = biometricResult.message;
        root.querySelector("#revealCardDialog").close();
        form.reset();
        redrawMain();
      } catch (errorMessage) {
        error.textContent = errorMessage.message;
      }
    });

    root.querySelector("#subscriptionForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const catalogItem = subscriptionCatalog.find((item) => item.id === data.get("catalogId"));
      if (!catalogItem) {
        return;
      }
      const usage = Math.min(100, Math.max(0, Number(data.get("usage"))));

      const nextSubscription = {
        id: crypto.randomUUID(),
        name: catalogItem.name,
        category: catalogItem.category,
        cost: catalogItem.cost,
        dueDate: data.get("dueDate").toString(),
        usage,
        lastUsed: data.get("lastUsed").toString(),
        status: usage <= 25 ? "watch" : "active",
        saved: 0,
         reminder: false,
         logo: catalogItem.logo,
         domain: catalogItem.domain,
         autoCancelDate: "",
         autoCancelEnabled: false,
         paymentCardId: data.get("paymentCardId")?.toString() ?? "",
       };

      persist([nextSubscription, ...subscriptions]);
      root.querySelector("#subscriptionDialog").close();
      addMessage("Nueva suscripcion agregada. Ya estoy monitoreando su costo, vencimiento y uso.");
    });

    const chatForm = root.querySelector("#chatForm");
    if (!chatForm) {
      return;
    }

    root.querySelectorAll("[data-prompt]").forEach((button) => {
      button.addEventListener("click", () => {
        submitChatPrompt(button.dataset.prompt);
      });
    });

    chatForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = root.querySelector("#chatInput");
      const question = input.value.trim();
      if (!question) {
        return;
      }
      input.value = "";
      submitChatPrompt(question);
    });

    const chatInput = root.querySelector("#chatInput");
    chatInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey) {
        return;
      }

      event.preventDefault();
      chatForm.requestSubmit();
    });
  }

  async function submitChatPrompt(question) {
    messages = [...messages, { author: "user", text: escapeHtml(question) }];

    const responseRoute = getAssistantResponseRoute(question, subscriptions, bankCards);
    if (responseRoute.localAction) {
      const localActionResponse = applyAssistantAction(question);
      messages = [...messages, { author: "ai", text: escapeHtml(localActionResponse) }];
      redrawMain();
      return;
    }

    aiTyping = true;
    redrawMain();

    try {
      if (!(await ensureOpenRouterConfigured())) {
        messages = [...messages, { author: "ai", text: escapeHtml(OPENROUTER_CONFIGURATION_MESSAGE) }];
        return;
      }

      const assistantResponse = await generateOpenRouterAssistantAnswer(question, {
        subscriptions,
        bankCards,
        session,
      });
      messages = [...messages, { author: "ai", text: escapeHtml(assistantResponse) }];
    } catch (error) {
      console.warn("OpenRouter response failed.", error);
      messages = [...messages, { author: "ai", text: escapeHtml(buildOpenRouterErrorMessage(error)) }];
    } finally {
      aiTyping = false;
      redrawMain();
    }
  }

  function applyAssistantAction(question) {
    const action = getAssistantAction(question, subscriptions, bankCards);
    if (!action) {
      return null;
    }

    if (action.type === "message") {
      return action.message;
    }

    if (action.type === "navigate") {
      activeView = action.view;
      return action.message;
    }

    if (action.type === "setReminder") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.id === action.id
          ? {
              ...subscription,
              reminder: action.value,
            }
          : subscription,
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "setAllReminders") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.status === "cancelled"
          ? subscription
          : {
              ...subscription,
              reminder: action.value,
            },
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "addSubscription") {
      const catalogItem = subscriptionCatalog.find((item) => item.id === action.catalogId);
      if (!catalogItem) {
        return "No encontre ese servicio en el catalogo.";
      }

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);
      subscriptions = [
        {
          id: crypto.randomUUID(),
          name: catalogItem.name,
          category: catalogItem.category,
          cost: catalogItem.cost,
          dueDate: dueDate.toISOString().slice(0, 10),
          usage: 50,
          lastUsed: "Agregada por SubShield AI",
          status: "active",
          saved: 0,
          reminder: true,
          logo: catalogItem.logo,
          domain: catalogItem.domain,
          autoCancelDate: "",
          autoCancelEnabled: false,
          paymentCardId: bankCards[0]?.id ?? "",
        },
        ...subscriptions,
      ];
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "cancel") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.id === action.id && subscription.status !== "cancelled"
          ? {
              ...subscription,
              status: "cancelled",
              usage: 0,
              saved: Number(subscription.saved ?? 0) + Number(subscription.cost) * 6,
              cancelledAt: new Date().toISOString().slice(0, 10),
              lastUsed: "Cancelada por SubShield AI",
              reminder: false,
              autoCancelEnabled: false,
              autoCancelDate: "",
            }
          : subscription,
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "restore") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.id === action.id
          ? {
              ...subscription,
              status: Number(subscription.usage) <= 25 ? "watch" : "active",
              saved: 0,
              cancelledAt: "",
              lastUsed: "Restaurada por SubShield AI",
            }
          : subscription,
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "scheduleAutoCancel") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.id === action.id && subscription.status !== "cancelled"
          ? {
              ...subscription,
              autoCancelDate: action.date,
              autoCancelEnabled: true,
            }
          : subscription,
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "clearAutoCancel") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.id === action.id
          ? {
              ...subscription,
              autoCancelDate: "",
              autoCancelEnabled: false,
            }
          : subscription,
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    if (action.type === "linkCard") {
      subscriptions = subscriptions.map((subscription) =>
        subscription.id === action.subscriptionId
          ? {
              ...subscription,
              paymentCardId: action.cardId,
            }
          : subscription,
      );
      saveSubscriptions(session.id, subscriptions);
      return action.message;
    }

    return null;
  }

  function updateCatalogPreview() {
    const select = root.querySelector("#catalogSelect");
    const preview = root.querySelector("#catalogPreview");
    if (!select || !preview) {
      return;
    }

    const item = subscriptionCatalog.find((entry) => entry.id === select.value);
    if (!item) {
      preview.innerHTML = "";
      return;
    }

    preview.innerHTML = `
      <img src="${item.logo}" alt="Logo de ${item.name}" />
      <div>
        <strong>${item.name}</strong>
        <span>${item.category} · ${money(item.cost)} / mes</span>
      </div>
    `;
  }

  redrawMain();
}

export function getAssistantResponseRoute(question, subscriptions = [], bankCards = [], openRouterConfigured = isOpenRouterConfigured()) {
  const localAction = getAssistantAction(question, subscriptions, bankCards);

  return {
    localAction,
    source: localAction ? "local-action" : openRouterConfigured ? "openrouter" : "openrouter-config-required",
  };
}
