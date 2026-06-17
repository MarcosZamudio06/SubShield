import { getAccounts } from "./storage.js";

const sessionKey = "subshield-session";

export function getSession() {
  const session = localStorage.getItem(sessionKey);
  return session ? JSON.parse(session) : null;
}

export function login(email, password) {
  const account = getAccounts().find(
    (item) =>
      item.email.toLowerCase() === email.trim().toLowerCase() && item.password === password,
  );

  if (!account) {
    throw new Error("Correo o contrasena incorrectos.");
  }

  const session = {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
  };

  localStorage.setItem(sessionKey, JSON.stringify(session));
  return session;
}

export function setSession(account) {
  const session = {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
  };

  localStorage.setItem(sessionKey, JSON.stringify(session));
  return session;
}

export function logout() {
  localStorage.removeItem(sessionKey);
}

export function verifyAccountPassword(accountId, password) {
  return getAccounts().some((account) => account.id === accountId && account.password === password);
}
