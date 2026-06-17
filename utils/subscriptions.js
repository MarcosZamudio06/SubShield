export function getActiveSubscriptions(subscriptions) {
  return subscriptions.filter((subscription) => subscription.status !== "cancelled");
}

export function getAtRiskSubscriptions(subscriptions) {
  return subscriptions.filter(
    (subscription) => subscription.status !== "cancelled" && Number(subscription.usage) <= 25,
  );
}

export function getNextDue(subscriptions) {
  return [...getActiveSubscriptions(subscriptions)].sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate),
  )[0];
}

export function getTotalSaved(subscriptions) {
  return subscriptions.reduce((total, subscription) => total + Number(subscription.saved ?? 0), 0);
}

export function getMonthlySpend(subscriptions) {
  return getActiveSubscriptions(subscriptions).reduce(
    (total, subscription) => total + Number(subscription.cost),
    0,
  );
}

export function getPotentialMonthlySavings(subscriptions) {
  return getAtRiskSubscriptions(subscriptions).reduce(
    (total, subscription) => total + Number(subscription.cost),
    0,
  );
}

export function getRealizedMonthlySavings(subscriptions) {
  return subscriptions
    .filter((subscription) => subscription.status === "cancelled")
    .reduce((total, subscription) => total + Number(subscription.cost), 0);
}

export function getSavingsTimeline(subscriptions, today = new Date()) {
  const months = [];
  const monthCursor = new Date(today.getFullYear(), today.getMonth() - 5, 1);

  for (let index = 0; index < 6; index += 1) {
    const monthStart = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + index, 1);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    const value = subscriptions.reduce((total, subscription) => {
      if (subscription.status !== "cancelled" || !subscription.cancelledAt) {
        return total;
      }

      const cancelledAt = new Date(`${subscription.cancelledAt}T12:00:00`);
      return cancelledAt <= monthEnd ? total + Number(subscription.cost) : total;
    }, 0);

    months.push({
      key: `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("es-MX", { month: "short" }).format(monthStart),
      value,
    });
  }

  return months;
}

export function getMonitoringInsights(subscriptions, bankCards = [], todayKey = getTodayDateKey()) {
  const cardsById = Object.fromEntries(bankCards.map((card) => [card.id, card]));
  const active = getActiveSubscriptions(subscriptions);
  const alerts = [];

  active.forEach((subscription) => {
    const dueDays = daysUntilDate(subscription.dueDate, todayKey);
    const usage = Number(subscription.usage);

    if (usage <= 25) {
      alerts.push({
        type: "lowUsage",
        severity: usage <= 10 ? "critical" : "warning",
        subscription,
        title: "Bajo uso",
        detail: `${usage}% de uso. Revisa si conviene cortarla antes de ${formatDateKey(subscription.dueDate)}.`,
        score: Math.max(8, 100 - usage * 3),
        action: "cancel",
      });
    }

    if (dueDays < 0) {
      alerts.push({
        type: "overdue",
        severity: "critical",
        subscription,
        title: "Vencimiento vencido",
        detail: `El cobro estaba programado para ${formatDateKey(subscription.dueDate)}. Actualiza fecha o corta el servicio.`,
        score: 95,
        action: "remind",
      });
    } else if (dueDays <= 7) {
      alerts.push({
        type: "dueSoon",
        severity: "warning",
        subscription,
        title: "Cobro cercano",
        detail: `Faltan ${dueDays} dias para el cobro. Activa recordatorio si necesitas decidir.`,
        score: 72,
        action: "remind",
      });
    }

    if (!subscription.paymentCardId || !cardsById[subscription.paymentCardId]) {
      alerts.push({
        type: "noCard",
        severity: "info",
        subscription,
        title: "Sin tarjeta vinculada",
        detail: "Vincula una tarjeta para saber que credencial financia este cobro.",
        score: 48,
        action: "linkCard",
      });
    }
  });

  return alerts.sort((a, b) => severityRank(b.severity) - severityRank(a.severity) || b.score - a.score);
}

function severityRank(severity) {
  return { critical: 3, warning: 2, info: 1 }[severity] ?? 0;
}

function daysUntilDate(value, todayKey) {
  const today = new Date(`${todayKey}T00:00:00`);
  const due = new Date(`${value}T00:00:00`);
  return Math.round((due - today) / 86400000);
}

function formatDateKey(value) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

export function getTodayDateKey() {
  const today = new Date();
  return toDateKey(today);
}

export function applyDueAutoCancellations(subscriptions, todayKey = getTodayDateKey()) {
  let applied = 0;
  const nextSubscriptions = subscriptions.map((subscription) => {
    if (
      subscription.status === "cancelled" ||
      !subscription.autoCancelEnabled ||
      !subscription.autoCancelDate ||
      subscription.autoCancelDate > todayKey
    ) {
      return subscription;
    }

    applied += 1;
    return {
      ...subscription,
      status: "cancelled",
      usage: 0,
      saved: Number(subscription.saved ?? 0) + Number(subscription.cost) * 6,
      cancelledAt: todayKey,
      lastUsed: "Cancelada automaticamente por SubShield",
      reminder: false,
      autoCancelEnabled: false,
      autoCancelDate: "",
    };
  });

  return { subscriptions: nextSubscriptions, applied };
}

export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
