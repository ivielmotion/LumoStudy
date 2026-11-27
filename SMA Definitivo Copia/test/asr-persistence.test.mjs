import test from "node:test";
import assert from "node:assert/strict";
import { requestSmaSupabase } from "../src/supabase-connection.mjs";

test("las peticiones de persistencia no envían la clave como Bearer", async () => {
  let captured;
  await requestSmaSupabase({
    config: { url: "https://example.supabase.co", secretKey: "sb_secret_test" },
    path: "/rest/v1/asr_sma_exam_sessions",
    method: "POST",
    body: { course_id: "test" },
    fetchImpl: async (url, options) => {
      captured = { url: String(url), options };
      return { ok: true, status: 201, json: async () => [] };
    }
  });

  assert.equal(captured.options.headers.apikey, "sb_secret_test");
  assert.equal("Authorization" in captured.options.headers, false);
  assert.equal(captured.options.headers.Prefer, "return=representation");
});
