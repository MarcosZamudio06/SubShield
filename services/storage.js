import { logoCatalog } from "../data/seed.js";
import { ensureBankCardsStore } from "./banking.js?v=finance4";

const accountsKey = "subshield-accounts";
const subscriptionsKey = "subshield-subscriptions-by-account";
const legacySeedIds = [["ma", "riana"], ["car", "los"]].map((parts) => parts.join(""));
const legacySeedEmails = legacySeedIds.map((id) => `${id}@subshield.app`);

export function ensureSeedData() {
  if (!localStorage.getItem(accountsKey)) {
    localStorage.setItem(accountsKey, JSON.stringify([]));
  } else {
    const accounts = JSON.parse(localStorage.getItem(accountsKey) ?? "[]").filter(
      (account) => !legacySeedEmails.includes(account.email),
    );
    localStorage.setItem(accountsKey, JSON.stringify(accounts));
  }

  if (!localStorage.getItem(subscriptionsKey)) {
    localStorage.setItem(subscriptionsKey, JSON.stringify({}));
    ensureBankCardsStore();
    return;
  }

  ensureBankCardsStore();

  const subscriptionsByAccount = JSON.parse(localStorage.getItem(subscriptionsKey) ?? "{}");
  legacySeedIds.forEach((id) => {
    delete subscriptionsByAccount[id];
  });
  const session = JSON.parse(localStorage.getItem("subshield-session") ?? "null");
  if (session && legacySeedIds.includes(session.id)) {
    localStorage.removeItem("subshield-session");
  }
  const migrated = Object.fromEntries(
    Object.entries(subscriptionsByAccount).map(([accountId, subscriptions]) => [
      accountId,
      subscriptions.map(normalizeSubscription),
    ]),
  );
  localStorage.setItem(subscriptionsKey, JSON.stringify(migrated));
}

export function getAccounts() {
  return JSON.parse(localStorage.getItem(accountsKey) ?? "[]");
}

export function saveAccounts(accounts) {
  localStorage.setItem(accountsKey, JSON.stringify(accounts));
}

export function getSubscriptions(accountId) {
  const subscriptionsByAccount = JSON.parse(localStorage.getItem(subscriptionsKey) ?? "{}");
  return (subscriptionsByAccount[accountId] ?? []).map(normalizeSubscription);
}

export function saveSubscriptions(accountId, subscriptions) {
  const subscriptionsByAccount = JSON.parse(localStorage.getItem(subscriptionsKey) ?? "{}");
  subscriptionsByAccount[accountId] = subscriptions;
  localStorage.setItem(subscriptionsKey, JSON.stringify(subscriptionsByAccount));
}

export function createAccount({ name, email, password }) {
  const accounts = getAccounts();
  const normalizedEmail = email.trim().toLowerCase();
  const exists = accounts.some((account) => account.email.toLowerCase() === normalizedEmail);

  if (exists) {
    throw new Error("Ya existe una cuenta con ese correo.");
  }

  const account = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: "Nueva cuenta",
  };

  saveAccounts([account, ...accounts]);
  saveSubscriptions(account.id, []);
  return account;
}

function normalizeSubscription(subscription) {
  const autoCancelDate = subscription.autoCancelDate ?? "";

  return {
    ...subscription,
    logo: logoCatalog[subscription.name] || subscription.logo,
    autoCancelDate,
    autoCancelEnabled: Boolean(subscription.autoCancelEnabled && autoCancelDate),
    cancelledAt: subscription.cancelledAt ?? "",
    paymentCardId: subscription.paymentCardId ?? "",
  };
}
