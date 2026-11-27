import assert from "assert";
import fs from "fs";
import path from "path";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  const envConfig = fs.readFileSync(envLocalPath, "utf8");
  for (const line of envConfig.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const [key, ...val] = trimmed.split("=");
      process.env[key.trim()] = val.join("=").trim().replace(/^["']|["']$/g, "");
    }
  }
}

import { getCourseRepository, resetPersistenceGateway } from "../server/persistence/persistenceGateway.js";

async function checkTarget() {
  resetPersistenceGateway();
  const readRepo = getCourseRepository();
  const courses = await readRepo.getCourses();
  console.log("Cursos en Supabase remoto:", courses.map(c => `${c.title} [${c.id}]`));

  const targetCourseId = "course-0cded2a6-32ee-403b-9684-d6647fb677ff";
  const course = courses.find(c => c.id === targetCourseId);
  if (course) {
    console.log(`[OK] Curso objetivo ${targetCourseId} existe en Supabase.`);
  } else {
    console.log(`[AVISO] Curso objetivo ${targetCourseId} no está presente en la lista.`);
  }
}

checkTarget().then(() => {
  try { fs.unlinkSync(__filename); } catch (e) {}
}).catch(err => {
  console.error("Error al consultar:", err);
  try { fs.unlinkSync(__filename); } catch (e) {}
});
