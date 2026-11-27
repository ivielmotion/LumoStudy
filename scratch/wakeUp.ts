import fs from "fs";
import path from "path";

async function wakeUpSupabase() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    console.error("No .env.local file found.");
    return;
  }

  const envContent = fs.readFileSync(envPath, "utf8");
  const keyLine = envContent.split("\n").find(line => line.startsWith("SUPABASE_SERVICE_ROLE_KEY="));
  if (!keyLine) {
    console.error("No SUPABASE_SERVICE_ROLE_KEY found in .env.local");
    return;
  }

  const key = keyLine.split("=")[1].replace(/['"]/g, "").trim();
  const url = "https://yxurbjojhyfkjazciajn.supabase.co/rest/v1/";

  console.log("Sending wake up ping to REST API...");
  try {
    const res = await fetch(url, {
      headers: { "apikey": key, "Authorization": `Bearer ${key}` }
    });
    console.log("Ping status:", res.status);
    console.log("Ping text:", await res.text());
  } catch (err: any) {
    console.error("Ping error:", err.message);
  }
}

wakeUpSupabase();
