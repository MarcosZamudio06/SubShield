const credentialKey = "subshield-platform-credentials";

function readCredentials() {
  return JSON.parse(localStorage.getItem(credentialKey) ?? "{}");
}

function saveCredentials(credentials) {
  localStorage.setItem(credentialKey, JSON.stringify(credentials));
}

function toBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

function randomChallenge() {
  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  return challenge;
}

function userHandle(session) {
  return new TextEncoder().encode(`subshield:${session.id}`);
}

export async function isPlatformBiometricAvailable() {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    return false;
  }

  return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
}

async function registerPlatformCredential(session) {
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: randomChallenge(),
      rp: {
        name: "SubShield",
      },
      user: {
        id: userHandle(session),
        name: session.email,
        displayName: session.name,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "preferred",
        userVerification: "required",
      },
      timeout: 60000,
      attestation: "none",
    },
  });

  if (!credential) {
    throw new Error("No se pudo registrar Touch ID para este perfil.");
  }

  const credentials = readCredentials();
  credentials[session.id] = {
    credentialId: toBase64Url(credential.rawId),
    createdAt: new Date().toISOString(),
  };
  saveCredentials(credentials);
  return credentials[session.id];
}

export async function verifyPlatformBiometric(session) {
  const available = await isPlatformBiometricAvailable();
  if (!available) {
    return {
      ok: false,
      skipped: true,
      message: "Touch ID no esta disponible en este navegador. Se usara solo la contrasena.",
    };
  }

  const credentials = readCredentials();
  let credentialRecord = credentials[session.id];

  if (!credentialRecord) {
    credentialRecord = await registerPlatformCredential(session);
    return {
      ok: true,
      registered: true,
      message: "Touch ID quedo activado para este perfil. No guardamos tu huella.",
    };
  }

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: randomChallenge(),
      allowCredentials: [
        {
          type: "public-key",
          id: fromBase64Url(credentialRecord.credentialId),
          transports: ["internal"],
        },
      ],
      timeout: 60000,
      userVerification: "required",
    },
  });

  if (!assertion) {
    throw new Error("No se pudo verificar Touch ID.");
  }

  return {
    ok: true,
    message: "Touch ID verificado por el sistema operativo. No guardamos tu huella.",
  };
}
