import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { getAssistantResponseRoute } from "../components/dashboard.js";
import {
  buildOpenRouterErrorMessage,
  buildSafeContext,
  OPENROUTER_API_KEY,
  OPENROUTER_CONFIGURATION_MESSAGE,
  OPENROUTER_MODEL_ID,
  generateOpenRouterAssistantAnswer,
  isOpenRouterApiKeyConfigured,
  isOpenRouterConfigured,
} from "../services/openrouter.js";

const configuredTestKey = "test-openrouter-key";
const testDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(testDirectory, "..");

test("OpenRouter rejects stable placeholder keys and accepts non-placeholder keys", () => {
  assert.equal(isOpenRouterApiKeyConfigured(""), false);
  assert.equal(isOpenRouterApiKeyConfigured("   "), false);
  assert.equal(isOpenRouterApiKeyConfigured("PASTE_YOUR_OPENROUTER_API_KEY_HERE"), false);
  assert.equal(isOpenRouterApiKeyConfigured("YOUR_OPENROUTER_API_KEY"), false);
  assert.equal(isOpenRouterApiKeyConfigured("YOUR_API_KEY_HERE"), false);
  assert.equal(isOpenRouterApiKeyConfigured(configuredTestKey), true);
});

test("missing generated OpenRouter config leaves the service unconfigured", () => {
  assert.equal(OPENROUTER_API_KEY, "");
  assert.equal(isOpenRouterConfigured(), false);
});

test("OpenRouter service does not depend on browser process.env", async () => {
  const openRouterSource = await readFile(resolve(repositoryRoot, "services/openrouter.js"), "utf8");

  assert.equal(openRouterSource.includes("process.env"), false);
});

test("generated local OpenRouter config can configure the service", async () => {
  const openRouterModule = await importOpenRouterModuleWithManualApiKey(configuredTestKey);
  await openRouterModule.openRouterConfigLoadPromise;

  assert.equal(openRouterModule.isOpenRouterConfigured(), true);
});

test("unconfigured OpenRouter requests fail with a controlled contract before fetch", async () => {
  let fetchCalled = false;

  await assert.rejects(
    generateOpenRouterAssistantAnswer(
      "Summarize my subscriptions",
      {},
      {
        apiKey: "PASTE_YOUR_OPENROUTER_API_KEY_HERE",
        fetchImpl: async () => {
          fetchCalled = true;
        },
      },
    ),
    /OpenRouter is not configured\./,
  );

  assert.equal(fetchCalled, false);
});

test("configured OpenRouter requests use chat completions endpoint and model", async () => {
  let capturedUrl = "";
  let capturedOptions = null;

  const answer = await generateOpenRouterAssistantAnswer(
    "Summarize my subscriptions",
    {},
    {
      apiKey: configuredTestKey,
      fetchImpl: async (url, options) => {
        capturedUrl = url;
        capturedOptions = options;

        return {
          ok: true,
          json: async () => ({ choices: [{ message: { content: "Use your lowest-value subscriptions first." } }] }),
        };
      },
      timerApi: noOpTimerApi(),
    },
  );

  assert.equal(answer, "Use your lowest-value subscriptions first.");
  assert.equal(capturedUrl, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(capturedOptions.method, "POST");
  assert.equal(capturedOptions.headers.Authorization, `Bearer ${configuredTestKey}`);
  assert.equal(capturedOptions.headers["Content-Type"], "application/json");

  const body = JSON.parse(capturedOptions.body);
  assert.equal(body.model, OPENROUTER_MODEL_ID);
  assert.equal(body.messages[0].role, "user");
  assert.match(body.messages[0].content, /Summarize my subscriptions/);
});

test("compact OpenRouter context excludes raw sensitive payment fields", () => {
  const context = buildSafeContext({
    subscriptions: [
      {
        id: "sub-1",
        name: "Netflix",
        category: "Streaming",
        cost: 199,
        dueDate: "2026-07-01",
        usage: 20,
        status: "active",
        reminder: true,
        paymentCardId: "card-1",
        password: "subscription-password",
        encryptedPayload: "subscription-encrypted-payload",
      },
    ],
    bankCards: [
      {
        id: "card-1",
        nickname: "Personal card",
        brand: "Visa",
        last4: "4242",
        number: "4242424242424242",
        fullCardNumber: "4242424242424242",
        cvv: "987",
        expiry: "12/30",
        password: "card-password",
        encryptedPayload: "card-encrypted-payload",
      },
    ],
    session: {
      name: "Alex",
      role: "Owner",
      password: "profile-password",
      encryptedPayload: "session-encrypted-payload",
    },
  });

  assert.deepEqual(context.paymentCards, [
    {
      nickname: "Personal card",
      brand: "Visa",
      last4: "4242",
    },
  ]);

  const serializedContext = JSON.stringify(context);
  assert.equal(serializedContext.includes("4242424242424242"), false);
  assert.equal(serializedContext.includes("987"), false);
  assert.equal(serializedContext.includes("12/30"), false);
  assert.equal(serializedContext.includes("profile-password"), false);
  assert.equal(serializedContext.includes("card-password"), false);
  assert.equal(serializedContext.includes("subscription-password"), false);
  assert.equal(serializedContext.includes("encrypted-payload"), false);
});

test("OpenRouter service maps fetch failures to a clean error", async () => {
  await assert.rejects(
    generateOpenRouterAssistantAnswer(
      "Summarize my subscriptions",
      {},
      {
        apiKey: configuredTestKey,
        fetchImpl: async () => {
          throw new TypeError("network unavailable");
        },
        timerApi: noOpTimerApi(),
      },
    ),
    /OpenRouter request failed\./,
  );
});

test("OpenRouter service maps aborts to a timeout error", async () => {
  const timeoutTimerApi = {
    setTimeout(callback) {
      callback();
      return 1;
    },
    clearTimeout() {},
  };

  await assert.rejects(
    generateOpenRouterAssistantAnswer(
      "Summarize my subscriptions",
      {},
      {
        apiKey: configuredTestKey,
        fetchImpl: async (_url, options) => {
          if (options.signal.aborted) {
            throw new DOMException("The operation was aborted.", "AbortError");
          }
          return { ok: true, json: async () => ({ choices: [] }) };
        },
        timerApi: timeoutTimerApi,
      },
    ),
    /OpenRouter request timed out\./,
  );
});

test("OpenRouter service maps 429 to a clean actionable error", async () => {
  await assert.rejects(
    generateOpenRouterAssistantAnswer(
      "Summarize my subscriptions",
      {},
      {
        apiKey: configuredTestKey,
        fetchImpl: async () => ({
          ok: false,
          status: 429,
          json: async () => ({
            error: {
              code: 429,
              message: "Raw quota body with secret-token-123",
            },
          }),
        }),
        timerApi: noOpTimerApi(),
      },
    ),
    (error) => {
      assert.equal(
        error.message,
        "OpenRouter API rate limit exceeded. Wait a moment before trying again. If this keeps happening, check your OpenRouter credits, rate limits, and model availability.",
      );
      assert.equal(error.message.includes("secret-token-123"), false);
      return true;
    },
  );
});

test("OpenRouter service handles malformed non-2xx bodies without leaking raw content", async () => {
  await assert.rejects(
    generateOpenRouterAssistantAnswer(
      "Summarize my subscriptions",
      {},
      {
        apiKey: configuredTestKey,
        fetchImpl: async () => ({
          ok: false,
          status: 500,
          json: async () => {
            throw new SyntaxError("Unexpected token secret-response-body");
          },
        }),
        timerApi: noOpTimerApi(),
      },
    ),
    (error) => {
      assert.equal(error.message, "OpenRouter request failed with status 500.");
      assert.equal(error.message.includes("secret-response-body"), false);
      return true;
    },
  );
});

test("local deterministic assistant actions route before OpenRouter", () => {
  const route = getAssistantResponseRoute(
    "Activa recordatorio para Netflix",
    [
      {
        id: "sub-1",
        name: "Netflix",
        category: "Streaming",
        cost: 199,
        dueDate: "2026-07-01",
        usage: 70,
        status: "active",
        reminder: false,
      },
    ],
    [],
    true,
  );

  assert.equal(route.source, "local-action");
  assert.equal(route.localAction.type, "setReminder");
});

test("normal non-action chat routes to OpenRouter when configured", () => {
  const route = getAssistantResponseRoute("Give me a monthly savings summary", [], [], true);

  assert.equal(route.source, "openrouter");
  assert.equal(route.localAction, null);
});

test("normal non-action chat routes to configuration message when OpenRouter is unconfigured", () => {
  const route = getAssistantResponseRoute("Give me a monthly savings summary", [], [], false);

  assert.equal(route.source, "openrouter-config-required");
  assert.equal(route.localAction, null);
});

test("normal chat failure message is OpenRouter-specific and not local fallback", () => {
  assert.equal(
    buildOpenRouterErrorMessage(new Error("OpenRouter request timed out.")),
    "OpenRouter could not answer right now: OpenRouter request timed out.",
  );
});

test("rate limit chat failure message tells the user how to recover", () => {
  assert.equal(
    buildOpenRouterErrorMessage(
      new Error(
        "OpenRouter API rate limit exceeded. Wait a moment before trying again. If this keeps happening, check your OpenRouter credits, rate limits, and model availability.",
      ),
    ),
    "OpenRouter could not answer right now: OpenRouter API rate limit exceeded. Wait a moment before trying again. If this keeps happening, check your OpenRouter credits, rate limits, and model availability.",
  );
});

test("configuration message points to the local .env generation workflow", () => {
  assert.equal(
    OPENROUTER_CONFIGURATION_MESSAGE,
    "OpenRouter is not configured. Create or update .env with OPENROUTER_API_KEY, then run npm run prepare:env to generate the local browser config.",
  );
});

test(".env.example contains only the OpenRouter placeholder", async () => {
  const envExample = await readFile(resolve(repositoryRoot, ".env.example"), "utf8");

  assert.equal(envExample, "OPENROUTER_API_KEY=PASTE_YOUR_OPENROUTER_API_KEY_HERE\n");
});

test("generated OpenRouter browser config is gitignored", async () => {
  const gitignore = await readFile(resolve(repositoryRoot, ".gitignore"), "utf8");

  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^services\/openrouter-config\.local\.js$/m);
});

test("OpenRouter model ID is exported in one clear config constant", () => {
  assert.equal(OPENROUTER_MODEL_ID, "nvidia/nemotron-3-nano-30b-a3b:free");
});

test("dashboard normal chat path does not import or call assistant answerQuestion", async () => {
  const dashboardSource = await readFile(resolve(repositoryRoot, "components/dashboard.js"), "utf8");

  assert.equal(dashboardSource.includes("answerQuestion"), false);
  assert.equal(dashboardSource.includes("local-answer"), false);
  assert.match(dashboardSource, /generateOpenRouterAssistantAnswer/);
});

async function importOpenRouterModuleWithManualApiKey(apiKey) {
  const openRouterPath = resolve(repositoryRoot, "services/openrouter.js");
  const formatPath = pathToFileURL(resolve(repositoryRoot, "utils/format.js")).href;
  const subscriptionsPath = pathToFileURL(resolve(repositoryRoot, "utils/subscriptions.js")).href;
  const source = await readFile(openRouterPath, "utf8");
  const rewrittenSource = source
    .replace(/import \{ money \} from "\.\.\/utils\/format\.js\?v=finance4";/, `import { money } from "${formatPath}";`)
    .replace(
      /from "\.\.\/utils\/subscriptions\.js\?v=finance4";/,
      `from "${subscriptionsPath}";`,
    )
    .replace(
      `const shouldLoadLocalOpenRouterConfig = typeof window !== "undefined" || typeof document !== "undefined";`,
      `const shouldLoadLocalOpenRouterConfig = true;`,
    )
    .replace(
      `const config = await import("./openrouter-config.local.js");`,
      `const config = { OPENROUTER_API_KEY: ${JSON.stringify(apiKey)} };`,
    );

  return import(`data:text/javascript,${encodeURIComponent(rewrittenSource)}`);
}

function noOpTimerApi() {
  return {
    setTimeout() {
      return 1;
    },
    clearTimeout() {},
  };
}
