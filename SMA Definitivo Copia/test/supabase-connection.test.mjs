import test from "node:test";
import assert from "node:assert/strict";
import { checkSmaSupabaseConnection } from "../src/supabase-connection.mjs";

test("usa una clave sb_secret únicamente como apikey", async () => {
  let request;
  const result = await checkSmaSupabaseConnection({
    config: { url: "https://example.supabase.co", secretKey: "sb_secret_test" },
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return { ok: true, status: 200 };
    }
  });

  assert.equal(result.connected, true);
  assert.equal(request.options.headers.apikey, "sb_secret_test");
  assert.equal("Authorization" in request.options.headers, false);
  assert.equal(request.url, "https://example.supabase.co/rest/v1/");
});

test("identifica una credencial rechazada sin exponerla", async () => {
  const result = await checkSmaSupabaseConnection({
    config: { url: "https://example.supabase.co", secretKey: "sb_secret_test" },
    fetchImpl: async () => ({ ok: false, status: 401 })
  });

  assert.deepEqual(result, {
    connected: false,
    configured: true,
    code: "unauthorized",
    message: "La base de datos rechazó la credencial configurada.",
    status: 401
  });
});

test("detecta cuando faltan datos de conexión", async () => {
  let called = false;
  const result = await checkSmaSupabaseConnection({
    config: { url: "", secretKey: "" },
    fetchImpl: async () => { called = true; return { ok: true, status: 200 }; }
  });

  assert.equal(result.connected, false);
  assert.equal(result.code, "not_configured");
  assert.equal(called, false);
});
