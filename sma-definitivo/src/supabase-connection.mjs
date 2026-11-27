import { readFile } from "node:fs/promises";
import { join } from "node:path";

const URL_NAME = "ASR_SMA_SUPABASE_URL";
const SECRET_NAME = "ASR_SMA_SUPABASE_SECRET_KEY";

function parseEnv(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const rawValue = match[2].trim();
    values[match[1]] = rawValue.replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

async function readFileEnv(workspaceRoot) {
  try {
    return parseEnv(await readFile(join(workspaceRoot, ".env.local"), "utf8"));
  } catch {
    return {};
  }
}

export async function readSmaSupabaseConfig({ workspaceRoot, env = process.env } = {}) {
  const fileValues = await readFileEnv(workspaceRoot);
  return {
    url: env[URL_NAME] || fileValues[URL_NAME] || "",
    secretKey: env[SECRET_NAME] || fileValues[SECRET_NAME] || ""
  };
}

function result({ connected, configured, code, message, status = null }) {
  return { connected, configured, code, message, status };
}

export async function checkSmaSupabaseConnection({
  workspaceRoot,
  config: suppliedConfig,
  fetchImpl = globalThis.fetch,
  timeoutMs = 30000
} = {}) {
  const config = suppliedConfig || await readSmaSupabaseConfig({ workspaceRoot });
  if (!config.url || !config.secretKey) {
    return result({
      connected: false,
      configured: false,
      code: "not_configured",
      message: "La base de datos del SMA todavía no está configurada."
    });
  }

  let baseUrl;
  try {
    baseUrl = new URL(config.url);
    if (!/^https?:$/.test(baseUrl.protocol)) throw new Error("protocol");
  } catch {
    return result({
      connected: false,
      configured: true,
      code: "invalid_url",
      message: "La dirección de la base de datos no es válida."
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(new URL("/rest/v1/", baseUrl), {
      method: "GET",
      headers: {
        // Las claves nuevas sb_secret_ no son JWT: no deben enviarse como Bearer.
        apikey: config.secretKey,
        Accept: "application/json"
      },
      signal: controller.signal
    });
    if (response.ok) {
      return result({
        connected: true,
        configured: true,
        code: "connected",
        message: "La conexión de lectura con la base de datos está confirmada.",
        status: response.status
      });
    }
    return result({
      connected: false,
      configured: true,
      code: response.status === 401 ? "unauthorized" : "http_error",
      message: response.status === 401
        ? "La base de datos rechazó la credencial configurada."
        : `La base de datos respondió con un error (${response.status}).`,
      status: response.status
    });
  } catch (error) {
    return result({
      connected: false,
      configured: true,
      code: error?.name === "AbortError" ? "timeout" : "network_error",
      message: error?.name === "AbortError"
        ? "La comprobación de la base de datos tardó demasiado."
        : "No se pudo contactar con la base de datos."
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestSmaSupabase({
  workspaceRoot,
  config: suppliedConfig,
  fetchImpl = globalThis.fetch,
  path,
  method = "GET",
  body,
  prefer = body === undefined ? null : "return=representation",
  timeoutMs = 30000
} = {}) {
  const config = suppliedConfig || await readSmaSupabaseConfig({ workspaceRoot });
  if (!config.url || !config.secretKey) throw new Error("La base de datos del SMA no está configurada.");
  const baseUrl = new URL(config.url);
  const endpoint = new URL(path.startsWith("/") ? path : `/${path}`, baseUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(endpoint, {
      method,
      headers: {
        // Barrera permanente: las claves sb_secret_ solo viajan como apikey.
        apikey: config.secretKey,
        Accept: "application/json",
        ...(body === undefined ? {} : {
          "Content-Type": "application/json",
        }),
        ...(prefer ? { Prefer: prefer } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal
    });
    let payload = null;
    if (response.status !== 204) {
      try { payload = await response.json(); } catch { payload = null; }
    }
    if (!response.ok) {
      const error = new Error(`La base de datos respondió con un error (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return { status: response.status, payload };
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("La base de datos tardó demasiado.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
