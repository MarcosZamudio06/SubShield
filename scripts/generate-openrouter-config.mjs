import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "..");
const envPath = resolve(repositoryRoot, ".env");
const configPath = resolve(repositoryRoot, "services/openrouter-config.local.js");

const envSource = await readFile(envPath, "utf8").catch((error) => {
  if (error.code === "ENOENT") {
    throw new Error("Missing .env file. Create .env with OPENROUTER_API_KEY before running prepare:env.");
  }

  throw error;
});

const env = parseEnv(envSource);
const apiKey = env.OPENROUTER_API_KEY?.trim() ?? "";

if (!apiKey) {
  throw new Error("Missing OPENROUTER_API_KEY in .env.");
}

await mkdir(dirname(configPath), { recursive: true });
await writeFile(configPath, `export const OPENROUTER_API_KEY = ${JSON.stringify(apiKey)};\n`, "utf8");
console.log("Generated services/openrouter-config.local.js");

export function parseEnv(source) {
  const values = {};

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();

    if (!key) {
      continue;
    }

    values[key] = unquoteEnvValue(value);
  }

  return values;
}

function unquoteEnvValue(value) {
  if (value.length < 2) {
    return value;
  }

  const quote = value[0];
  if ((quote !== '"' && quote !== "'") || value.at(-1) !== quote) {
    return value;
  }

  return value.slice(1, -1);
}
