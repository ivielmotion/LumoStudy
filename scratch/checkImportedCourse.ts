import fs from "fs";
import path from "path";
import { createSupabaseServerClient } from "../server/persistence/supabaseServerClient";

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    const key = parts[0].trim();
    const val = parts.slice(1).join("=").replace(/['"]/g, "").trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function verifyImportedCourse() {
  console.log("=== INICIANDO LECTURA DE COMPROBACIÓN REMOTA DE LUMOSTUDY ===");
  loadEnv();

  const client = createSupabaseServerClient();
  const courseId = "course-1786675171502-9c5vsw7t6";

  // 1. Verificar cursos
  const { data: courses, error: errC } = await client.from("courses").select("*").eq("id", courseId);
  console.log(`- Courses count: ${courses?.length || 0}`, errC ? errC.message : "");

  // 2. Verificar units
  const { data: units, error: errU } = await client.from("units").select("*").eq("course_id", courseId);
  console.log(`- Units count: ${units?.length || 0}`, errU ? errU.message : "");

  // 3. Verificar lessons
  const { data: lessons, error: errL } = await client.from("lessons").select("*").eq("course_id", courseId);
  console.log(`- Lessons count: ${lessons?.length || 0}`, errL ? errL.message : "");

  // 4. Verificar materials
  const { data: materials, error: errM } = await client.from("source_materials").select("*").eq("course_id", courseId);
  console.log(`- SourceMaterials count: ${materials?.length || 0}`, errM ? errM.message : "");

  // 5. Verificar lesson knowledge items
  const { data: lkis, error: errLki } = await client.from("lesson_knowledge_items").select("*").eq("course_id", courseId);
  console.log(`- LessonKnowledgeItems count: ${lkis?.length || 0}`, errLki ? errLki.message : "");

  // 6. Verificar course knowledge items
  const { data: ckis, error: errCki } = await client.from("course_knowledge_items").select("*").eq("course_id", courseId);
  console.log(`- CourseKnowledgeItems count: ${ckis?.length || 0}`, errCki ? errCki.message : "");

  // 7. Verificar study packages
  const { data: packages, error: errP } = await client.from("study_packages").select("*").eq("course_id", courseId);
  console.log(`- StudyPackages count: ${packages?.length || 0}`, errP ? errP.message : "");

  // 8. Verificar study sessions
  const { data: sessions, error: errS } = await client.from("study_sessions").select("*").eq("course_id", courseId);
  console.log(`- StudySessions count: ${sessions?.length || 0}`, errS ? errS.message : "");

  // 9. Verificar study activity outcomes
  const { data: outcomes, error: errO } = await client.from("study_activity_outcomes").select("*").eq("course_id", courseId);
  console.log(`- StudyActivityOutcomes count: ${outcomes?.length || 0}`, errO ? errO.message : "");
}

verifyImportedCourse().catch(console.error);
