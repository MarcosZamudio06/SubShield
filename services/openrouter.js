import { money } from "../utils/format.js?v=finance4";
import {
  getActiveSubscriptions,
  getAtRiskSubscriptions,
  getMonthlySpend,
  getNextDue,
  getPotentialMonthlySavings,
  getRealizedMonthlySavings,
  getTotalSaved,
} from "../utils/subscriptions.js?v=finance4";

export let OPENROUTER_API_KEY = "";

export const OPENROUTER_MODEL_ID = "nvidia/nemotron-3-nano-30b-a3b:free";

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const API_KEY_PLACEHOLDERS = new Set([
  "",
  "PASTE_YOUR_OPENROUTER_API_KEY_HERE",
  "YOUR_OPENROUTER_API_KEY",
  "YOUR_API_KEY_HERE",
]);
const OPENROUTER_REQUEST_TIMEOUT_MS = 12000;
const OPENROUTER_RATE_LIMIT_ERROR_MESSAGE =
  "OpenRouter API rate limit exceeded. Wait a moment before trying again. If this keeps happening, check your OpenRouter credits, rate limits, and model availability.";

export const OPENROUTER_CONFIGURATION_MESSAGE =
  "OpenRouter is not configured. Create or update .env with OPENROUTER_API_KEY, then run npm run prepare:env to generate the local browser config.";

const shouldLoadLocalOpenRouterConfig = typeof window !== "undefined" || typeof document !== "undefined";

export const openRouterConfigLoadPromise = shouldLoadLocalOpenRouterConfig
  ? loadOpenRouterApiKey()
  : Promise.resolve("");

export async function generateOpenRouterAssistantAnswer(
  question,
  { subscriptions = [], bankCards = [], session = {} } = {},
  options = {},
) {
  const {
    fetchImpl = globalThis.fetch,
    timeoutMs = OPENROUTER_REQUEST_TIMEOUT_MS,
    timerApi = globalThis,
  } = options;
  const apiKey = Object.hasOwn(options, "apiKey") ? options.apiKey : await getOpenRouterApiKey();

  if (!isOpenRouterConfigured(apiKey)) {
    throw new Error("OpenRouter is not configured.");
  }
  if (typeof fetchImpl !== "function") {
    throw new Error("OpenRouter fetch is not available.");
  }

  const controller = new AbortController();
  const timeoutId = timerApi.setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetchImpl(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: OPENROUTER_MODEL_ID,
        messages: [
          {
            role: "user",
            content: buildPrompt(question, { subscriptions, bankCards, session }),
          },
        ],
        temperature: 0.4,
        top_p: 0.9,
        max_tokens: 420,
      }),
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("OpenRouter request timed out.");
    }
    throw new Error("OpenRouter request failed.", { cause: error });
  } finally {
    timerApi.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw await buildOpenRouterHttpError(response);
  }

  const data = await response.json();
  const answer = extractOpenRouterText(data);

  if (!answer) {
    throw new Error("OpenRouter returned no answer.");
  }

  return answer;
}

export function isOpenRouterConfigured(apiKey = OPENROUTER_API_KEY) {
  return isOpenRouterApiKeyConfigured(apiKey);
}

export async function ensureOpenRouterConfigured() {
  const apiKey = await getOpenRouterApiKey();

  return isOpenRouterApiKeyConfigured(apiKey);
}

export function isOpenRouterApiKeyConfigured(apiKey) {
  const normalizedApiKey = typeof apiKey === "string" ? apiKey.trim() : "";

  return Boolean(normalizedApiKey && !API_KEY_PLACEHOLDERS.has(normalizedApiKey));
}

export function buildOpenRouterErrorMessage(error) {
  const reason = error instanceof Error && error.message ? error.message : "Unknown OpenRouter error.";

  if (reason === "OpenRouter request failed with status 429.") {
    return `OpenRouter could not answer right now: ${OPENROUTER_RATE_LIMIT_ERROR_MESSAGE}`;
  }

  return `OpenRouter could not answer right now: ${reason}`;
}

export function buildPrompt(question, { subscriptions, bankCards, session }) {
  return `You are SubShield AI, a concise financial subscription assistant inside a static browser app.

Rules:
- Answer in the user's language.
- Give practical subscription and savings advice using only the provided context.
- Do not claim you changed app data. Local actions are handled before this request.
- Do not request or expose full card numbers, CVV, passwords, encrypted payloads, or raw sensitive data.
- Keep the answer short and useful.

User question:
${question}

Compact account context:
${JSON.stringify(buildSafeContext({ subscriptions, bankCards, session }), null, 2)}`;
}

export function buildSafeContext({ subscriptions, bankCards, session }) {
  const active = getActiveSubscriptions(subscriptions);
  const atRisk = getAtRiskSubscriptions(subscriptions);
  const nextDue = getNextDue(subscriptions);
  const monthlySpend = getMonthlySpend(subscriptions);
  const potentialMonthlySavings = getPotentialMonthlySavings(subscriptions);
  const realizedMonthlySavings = getRealizedMonthlySavings(subscriptions);
  const totalSaved = getTotalSaved(subscriptions);

  return {
    account: {
      name: session.name ?? "SubShield user",
      role: session.role ?? "User",
    },
    summary: {
      activeSubscriptions: active.length,
      atRiskSubscriptions: atRisk.length,
      monthlySpend: money(monthlySpend),
      projectedAnnualSpend: money(monthlySpend * 12),
      potentialMonthlySavings: money(potentialMonthlySavings),
      realizedMonthlySavings: money(realizedMonthlySavings),
      totalSaved: money(totalSaved),
      nextDue: nextDue
        ? {
            name: nextDue.name,
            dueDate: nextDue.dueDate,
            cost: money(nextDue.cost),
          }
        : null,
    },
    subscriptions: subscriptions.map((subscription) => ({
      name: subscription.name,
      category: subscription.category,
      cost: money(subscription.cost),
      dueDate: subscription.dueDate,
      usagePercent: Number(subscription.usage),
      status: subscription.status,
      reminderEnabled: Boolean(subscription.reminder),
      autoCancelScheduled: Boolean(subscription.autoCancelEnabled && subscription.autoCancelDate),
      autoCancelDate: subscription.autoCancelDate || null,
      hasLinkedPaymentCard: Boolean(subscription.paymentCardId),
    })),
    paymentCards: bankCards.map((card) => ({
      nickname: card.nickname,
      brand: card.brand,
      last4: card.last4,
    })),
  };
}

async function getOpenRouterApiKey() {
  if (isOpenRouterApiKeyConfigured(OPENROUTER_API_KEY)) {
    return OPENROUTER_API_KEY;
  }

  return openRouterConfigLoadPromise;
}

async function loadOpenRouterApiKey() {
  try {
    const config = await import("./openrouter-config.local.js");
    const apiKey = typeof config.OPENROUTER_API_KEY === "string" ? config.OPENROUTER_API_KEY : "";
    OPENROUTER_API_KEY = apiKey;

    return apiKey;
  } catch {
    OPENROUTER_API_KEY = "";

    return "";
  }
}

function extractOpenRouterText(data) {
  return (data?.choices ?? [])
    .map((choice) => choice.message?.content ?? "")
    .join("\n")
    .trim();
}

async function buildOpenRouterHttpError(response) {
  const errorPayload = await readOpenRouterErrorPayload(response);
  const openRouterCode = errorPayload?.error?.code;

  if (
    response.status === 429 ||
    openRouterCode === 429
  ) {
    return new Error(OPENROUTER_RATE_LIMIT_ERROR_MESSAGE);
  }

  return new Error(`OpenRouter request failed with status ${response.status}.`);
}

async function readOpenRouterErrorPayload(response) {
  if (typeof response.json !== "function") {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}
