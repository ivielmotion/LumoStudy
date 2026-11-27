import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { OpenRouterAIProvider } from "../server/knowledge/lessonAnalyzer";
import { consolidateLessonKnowledge, CourseKnowledgeAIProvider } from "../server/knowledge/courseKnowledgeEngine";

// Cargar variables de entorno
dotenv.config({ path: path.join(import.meta.dirname, "../.env.local") });

const COURSES_JSON_PATH = path.join(import.meta.dirname, "../server/data/courses.json");

class SpyConsolidationProvider implements CourseKnowledgeAIProvider {
  public lastPayload: string = "";
  public lastResponse: string = "";
  private baseProvider: OpenRouterAIProvider;

  constructor(model: string) {
    this.baseProvider = new OpenRouterAIProvider(model);
  }

  async analyze(textContent: string, systemInstruction: string, schema: any, signal?: AbortSignal): Promise<string> {
    this.lastPayload = textContent;
    const response = await this.baseProvider.analyze(textContent, systemInstruction, schema, signal);
    this.lastResponse = response;
    return response;
  }
}

async function run() {
  if (!fs.existsSync(COURSES_JSON_PATH)) {
    console.error("Error: courses.json no encontrado");
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(COURSES_JSON_PATH, "utf-8"));
  const course = data.courses?.[0];
  if (!course) {
    console.error("Error: No hay curso registrado");
    process.exit(1);
  }

  const courseKnowledgeContainer = data.courseKnowledge?.find((ck: any) => ck.courseId === course.id);
  const existingCourseKnowledge = courseKnowledgeContainer ? {
    courseId: course.id,
    items: courseKnowledgeContainer.items || [],
    updatedAt: courseKnowledgeContainer.updatedAt
  } : { courseId: course.id, items: [], updatedAt: new Date().toISOString() };

  const existingRelations = data.relations?.filter((r: any) => r.courseId === course.id) || [];

  console.log(`Cargado courseKnowledge con ${existingCourseKnowledge.items.length} items y ${existingRelations.length} relaciones.`);

  // Definir mock items de Lección 3
  const lessonKnowledgeItems = [
    {
      id: "ki-301",
      type: "concept" as const,
      title: "Presupuesto creativo",
      explanation: "El presupuesto acotado estimula ideas creativas y tácticas no convencionales para maximizar el impacto.",
      importance: "high" as const,
      scope: "general" as const,
      sourceRefs: ["material-test-3-o1"]
    },
    {
      id: "ki-302",
      type: "case_study" as const,
      title: "Brief de lanzamiento para J&B Urban Honey", // Este es un duplicado del item existente course-item-eb5bd77fe47f
      explanation: "Caso práctico para lanzar una variante de whisky con sabor a miel dirigida a nuevos consumidores y mujeres.",
      importance: "medium" as const,
      scope: "case_specific" as const,
      sourceRefs: ["material-test-3-o2"]
    }
  ];

  const spyProvider = new SpyConsolidationProvider("google/gemini-3.6-flash");

  console.log("Iniciando consolidación aislada...");
  const start = Date.now();

  try {
    const output = await consolidateLessonKnowledge({
      courseId: course.id,
      lessonId: "lesson-1786675262963-qw0tdu2ag-mock-l3", // ID temporal para la prueba
      lessonKnowledgeItems,
      existingCourseKnowledge,
      existingRelations
    }, spyProvider);

    const duration = Date.now() - start;
    console.log("Consolidación completada con éxito.");

    // --- EVALUACIÓN DE CHECKPOINTS ---
    let aliasesSent = "FAIL";
    let aliasesReturnedValid = "FAIL";
    let conversionPass = "FAIL";
    let validationPass = "FAIL";
    let finalResult = "FAIL";

    const promptPayload = spyProvider.lastPayload;
    const modelResponse = spyProvider.lastResponse;

    // 1. Verificar aliases enviados en el payload (deben tener formato Kxxx y no IDs reales)
    if (promptPayload.includes("K001") && !promptPayload.includes("course-item-")) {
      aliasesSent = "PASS";
    }

    // 2. Verificar aliases devueltos en la respuesta del modelo (debe haber algún Kxxx en duplicateOfItemId o targetItemId)
    let parsedRes: any = null;
    try {
      parsedRes = JSON.parse(modelResponse.trim().replace(/^```[a-zA-Z]*\n?/, "").replace(/```$/, "").trim());
    } catch {}

    if (parsedRes && Array.isArray(parsedRes.decisions)) {
      let containsKId = false;
      let allReturnedKIdsAreValid = true;
      
      // Crear set de aliases válidos para comprobar
      const validAliases = new Set(existingCourseKnowledge.items.map((_: any, idx: number) => `K${String(idx + 1).padStart(3, "0")}`));

      for (const dec of parsedRes.decisions) {
        if (dec.action === "duplicate" && dec.duplicateOfItemId !== "") {
          containsKId = true;
          if (!validAliases.has(dec.duplicateOfItemId)) {
            allReturnedKIdsAreValid = false;
          }
        }
        if (Array.isArray(dec.relations)) {
          for (const rel of dec.relations) {
            containsKId = true;
            if (!validAliases.has(rel.targetItemId)) {
              allReturnedKIdsAreValid = false;
            }
          }
        }
      }

      if (containsKId && allReturnedKIdsAreValid) {
        aliasesReturnedValid = "PASS";
      }
    }

    // 3. Verificar conversión a IDs reales (el output debe contener los IDs reales de vuelta)
    if (output && output.courseKnowledge && Array.isArray(output.courseKnowledge.items)) {
      // Buscar si el item consolidado J&B Urban Honey contiene la evidencia de ki-302 agregada
      const targetItem = output.courseKnowledge.items.find(item => item.title.includes("J&B Urban Honey"));
      if (targetItem && targetItem.id.startsWith("course-item-")) {
        // Verificar que contenga las dos evidencias (la original de L2 y la nueva de L3)
        if (targetItem.evidence.length >= 2) {
          conversionPass = "PASS";
        }
      }
    }

    // 4. Validación de consolidación (si no tiró error y el esquema final es correcto)
    if (output && Array.isArray(output.relations)) {
      validationPass = "PASS";
    }

    if (aliasesSent === "PASS" && aliasesReturnedValid === "PASS" && conversionPass === "PASS" && validationPass === "PASS") {
      finalResult = "PASS";
    }

    console.log("\n==================================================");
    console.log("REPORTE DE CHECKPOINTS");
    console.log("==================================================");
    console.log(`aliases enviados: ${aliasesSent}`);
    console.log(`aliases devueltos válidos: ${aliasesReturnedValid}`);
    console.log(`conversión a IDs reales: ${conversionPass}`);
    console.log(`validación de consolidación: ${validationPass}`);
    console.log(`resultado final: ${finalResult}`);
    console.log(`duración total: ${(duration / 1000).toFixed(2)}s`);

  } catch (err: any) {
    console.error("Error durante la prueba de consolidación:", err.message || err);
    console.log("\n==================================================");
    console.log("REPORTE DE CHECKPOINTS (FALLO)");
    console.log("==================================================");
    console.log("resultado final: FAIL");
    console.log("Causa del fallo:", err.message || err);
  }
}

run();
