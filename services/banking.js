const bankCardsKey = "subshield-bank-cards-by-account";
const keyIterations = 150000;

function readCardsByAccount() {
  return JSON.parse(localStorage.getItem(bankCardsKey) ?? "{}");
}

function saveCardsByAccount(cardsByAccount) {
  localStorage.setItem(bankCardsKey, JSON.stringify(cardsByAccount));
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function normalizeDigits(value) {
  return value.toString().replace(/\D/g, "");
}

function detectBrand(number) {
  if (/^4/.test(number)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(number)) return "Mastercard";
  if (/^3[47]/.test(number)) return "American Express";
  return "Tarjeta";
}

function maskCardNumber(number) {
  const last4 = number.slice(-4);
  return `•••• •••• •••• ${last4}`;
}

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

async function deriveCardKey(password, salt, accountId) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`${accountId}:${password}`),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: keyIterations,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptPayload(accountId, password, payload) {
  if (!crypto.subtle) {
    throw new Error("Este navegador no soporta cifrado local seguro.");
  }

  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveCardKey(password, salt, accountId);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(payload)),
  );

  return {
    algorithm: "AES-GCM",
    kdf: "PBKDF2-SHA256",
    iterations: keyIterations,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(encrypted),
  };
}

async function decryptPayload(accountId, password, encryptedPayload) {
  const salt = fromBase64(encryptedPayload.salt);
  const iv = fromBase64(encryptedPayload.iv);
  const key = await deriveCardKey(password, salt, accountId);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    fromBase64(encryptedPayload.ciphertext),
  );

  return JSON.parse(new TextDecoder().decode(decrypted));
}

export function ensureBankCardsStore() {
  if (!localStorage.getItem(bankCardsKey)) {
    localStorage.setItem(bankCardsKey, JSON.stringify({}));
  }
}

export function getBankCards(accountId) {
  ensureBankCardsStore();
  return readCardsByAccount()[accountId] ?? [];
}

export function saveBankCards(accountId, cards) {
  const cardsByAccount = readCardsByAccount();
  cardsByAccount[accountId] = cards;
  saveCardsByAccount(cardsByAccount);
}

export async function addBankCard(accountId, formData, password) {
  const number = normalizeDigits(formData.get("cardNumber") ?? "");
  const cvv = normalizeDigits(formData.get("cvv") ?? "");
  const expiryMonth = formData.get("expiryMonth")?.toString().padStart(2, "0") ?? "";
  const expiryYear = formData.get("expiryYear")?.toString() ?? "";
  const holderName = formData.get("holderName")?.toString().trim() ?? "";
  const nickname = formData.get("nickname")?.toString().trim() || "Tarjeta principal";

  if (number.length < 12 || number.length > 19) {
    throw new Error("El numero de tarjeta debe tener entre 12 y 19 digitos.");
  }
  if (cvv.length < 3 || cvv.length > 4) {
    throw new Error("El codigo de seguridad debe tener 3 o 4 digitos.");
  }
  if (!holderName || !expiryMonth || !expiryYear) {
    throw new Error("Completa los datos obligatorios de la tarjeta.");
  }

  const encryptedPayload = await encryptPayload(accountId, password, {
    number,
    cvv,
    holderName,
    expiryMonth,
    expiryYear,
  });

  const card = {
    id: crypto.randomUUID(),
    nickname,
    holderName,
    brand: detectBrand(number),
    last4: number.slice(-4),
    maskedNumber: maskCardNumber(number),
    expiryMonth,
    expiryYear,
    addedAt: new Date().toISOString(),
    encryptedPayload,
  };

  saveBankCards(accountId, [card, ...getBankCards(accountId)]);
  return card;
}

export async function revealBankCard(accountId, cardId, password) {
  const card = getBankCards(accountId).find((item) => item.id === cardId);
  if (!card) {
    throw new Error("No encontre esa tarjeta en este perfil.");
  }

  try {
    return {
      ...card,
      sensitive: await decryptPayload(accountId, password, card.encryptedPayload),
    };
  } catch {
    throw new Error("No se pudo descifrar la tarjeta. Revisa la contrasena.");
  }
}

export function deleteBankCard(accountId, cardId) {
  saveBankCards(
    accountId,
    getBankCards(accountId).filter((card) => card.id !== cardId),
  );
}
