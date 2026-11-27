import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { segmentText, analyzeLesson, validateAnalysis, AIProvider, lessonAnalysisSchema } from "../server/knowledge/lessonAnalyzer";

// Cargar variables de entorno
dotenv.config({ path: path.join(import.meta.dirname, "../.env.local") });

const TEST_CONTENT_FILE = path.join(import.meta.dirname, "../Conocimiento/2 Reglas y brief 1.txt");

function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n?/, "");
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.replace(/```$/, "");
  }
  return cleaned.trim();
}

// Convertidor de esquemas
const typeMap: { [key: string]: string } = {
  OBJECT: "object",
  STRING: "string",
  ARRAY: "array",
  INTEGER: "integer",
  BOOLEAN: "boolean",
  NUMBER: "number"
};

function convertGoogleSchemaToStandard(schema: any): any {
  if (!schema) return schema;
  const newSchema = { ...schema };
  if (typeof newSchema.type === "string") {
    const mappedType = typeMap[newSchema.type.toUpperCase()];
    if (mappedType) {
      newSchema.type = mappedType;
    }
  }
  if (newSchema.properties) {
    const newProps: any = {};
    for (const key in newSchema.properties) {
      newProps[key] = convertGoogleSchemaToStandard(newSchema.properties[key]);
    }
    newSchema.properties = newProps;
  }
  if (newSchema.items) {
    newSchema.items = convertGoogleSchemaToStandard(newSchema.items);
  }
  return newSchema;
}

class SpyOpenRouterAIProvider implements AIProvider {
  public lastFinishReason: string = "unknown";
  public rawResponses: string[] = [];
  private apiKey: string;
  private model: string;

  constructor(model: string) {
    this.apiKey = process.env.OPENROUTER_API_KEY || "";
    this.model = model;
    if (!this.apiKey) {
      throw new Error("OPENROUTER_API_KEY no encontrada");
    }
  }

  async analyze(textContent: string, systemInstruction: string, schema: any, signal?: AbortSignal): Promise<string> {
    const endpoint = "https://openrouter.ai/api/v1/chat/completions";
    const standardSchema = convertGoogleSchemaToStandard(schema);
    
    const prompt = `Analiza el siguiente texto de lección y extrae todo el conocimiento estructurado de acuerdo con el esquema JSON provisto:\n\nLección a procesar:\n"""\n${textContent}\n"""\n`;

    const bodyPayload = {
      model: this.model,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "lesson_analysis",
          strict: false,
          schema: standardSchema
        }
      },
      temperature: 0.1,
      max_tokens: 8192,
      reasoning: { effort: "low" }
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://lumostudy.ai",
        "X-Title": "LumoStudy AI Spy Test"
      },
      body: JSON.stringify(bodyPayload),
      signal
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error de API de OpenRouter: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    this.lastFinishReason = data.choices?.[0]?.finish_reason || "unknown";
    const content = data.choices?.[0]?.message?.content || "";
    this.rawResponses.push(content);
    return content;
  }
}

async function run() {
  if (!fs.existsSync(TEST_CONTENT_FILE)) {
    console.error("Error: Archivo no encontrado");
    process.exit(1);
  }

  const fileContent = fs.readFileSync(TEST_CONTENT_FILE, "utf-8");
  const lessonId = "test-isolated-lesson-id";
  const materialId = "test-isolated-material-id";

  const sourceFragments = segmentText(materialId, lessonId, fileContent);
  const sourceMaterials = [{ materialId, fileName: "2 Reglas y brief 1.txt" }];
  const validFragmentIds = sourceFragments.map(f => f.id);

  // Anotar el texto de la misma manera que en producción
  const annotatedText = sourceFragments.map(fragment => {
    return `[FRAGMENT_ID: ${fragment.id}]\n${fragment.text}\n[END_FRAGMENT]`;
  }).join("\n\n");

  const spyProvider = new SpyOpenRouterAIProvider("google/gemini-3.6-flash");

  const start = Date.now();
  console.log("Iniciando análisis de lección integrado (con aliases)...");

  try {
    const finalResult = await analyzeLesson({
      lessonId,
      fileName: "2 Reglas y brief 1.txt",
      textContent: annotatedText,
      validFragmentIds,
      sourceMaterials,
      sourceFragments
    }, spyProvider);

    const duration = Date.now() - start;

    // --- EVALUACIÓN DE PARÁMETROS ---
    const finishReason = spyProvider.lastFinishReason;
    const rawResponse = spyProvider.rawResponses[0] || ""; // Respuesta de Fase 1

    let jsonPass = "FAIL";
    let schemaPass = "FAIL";
    let sourceRefsAliasPass = "FAIL";
    let conversionPass = "FAIL";
    let validateAnalysisPass = "FAIL";

    // 1. JSON Parse
    let parsedFase1: any = null;
    try {
      const cleaned = cleanJsonResponse(rawResponse);
      parsedFase1 = JSON.parse(cleaned);
      jsonPass = "PASS";
    } catch {}

    // 2. Schema check
    if (jsonPass === "PASS" && parsedFase1) {
      if (
        typeof parsedFase1.title === "string" &&
        typeof parsedFase1.subject === "string" &&
        typeof parsedFase1.summary === "string" &&
        Array.isArray(parsedFase1.knowledgeItems)
      ) {
        schemaPass = "PASS";
      }
    }

    // 3. sourceRefs alias check (¿el modelo usó el formato Fxxx?)
    if (schemaPass === "PASS" && parsedFase1) {
      let allRefsAreAliases = true;
      let hasAtLeastOneRef = false;
      for (const item of parsedFase1.knowledgeItems) {
        if (Array.isArray(item.sourceRefs)) {
          for (const ref of item.sourceRefs) {
            hasAtLeastOneRef = true;
            if (!/^F\d{3}$/.test(ref)) {
              allRefsAreAliases = false;
            }
          }
        }
      }
      if (allRefsAreAliases && hasAtLeastOneRef) {
        sourceRefsAliasPass = "PASS";
      }
    }

    // 4. Conversión a IDs reales (¿el resultado devuelto tiene los IDs reales de vuelta?)
    if (finalResult && Array.isArray(finalResult.knowledgeItems)) {
      let allRefsAreReal = true;
      let hasAtLeastOneRealRef = false;
      for (const item of finalResult.knowledgeItems) {
        if (Array.isArray(item.sourceRefs)) {
          for (const ref of item.sourceRefs) {
            hasAtLeastOneRealRef = true;
            if (!ref.startsWith("test-isolated-material-id-")) {
              allRefsAreReal = false;
            }
          }
        }
      }
      if (allRefsAreReal && hasAtLeastOneRealRef) {
        conversionPass = "PASS";
      }
    }

    // 5. validateAnalysis() PASS/FAIL (sobre el resultado final con IDs reales)
    if (finalResult) {
      const finalErrors = validateAnalysis(finalResult, validFragmentIds);
      if (finalErrors.length === 0) {
        validateAnalysisPass = "PASS";
      } else {
        console.log("Errores de validación final:", finalErrors.join(" | "));
      }
    }

    const finalSuccess = (
      finishReason === "stop" &&
      jsonPass === "PASS" &&
      schemaPass === "PASS" &&
      sourceRefsAliasPass === "PASS" &&
      conversionPass === "PASS" &&
      validateAnalysisPass === "PASS"
    ) ? "PASS" : "FAIL";

    console.log("\n==================================================");
    console.log("REPORTE DETALLADO DE EJECUCIÓN");
    console.log("==================================================");
    console.log(`finish_reason: ${finishReason}`);
    console.log(`JSON: ${jsonPass}`);
    console.log(`Schema: ${schemaPass}`);
    console.log(`sourceRefs alias: ${sourceRefsAliasPass}`);
    console.log(`conversión a IDs reales: ${conversionPass}`);
    console.log(`validateAnalysis(): ${validateAnalysisPass}`);
    console.log(`duración: ${(duration / 1000).toFixed(2)}s`);
    console.log(`\nRESULTADO FINAL: ${finalSuccess}`);

  } catch (err: any) {
    const duration = Date.now() - start;
    console.log("\n==================================================");
    console.log("REPORTE DETALLADO DE EJECUCIÓN (CON ERROR)");
    console.log("==================================================");
    console.log("RESULTADO FINAL: FAIL");
    console.log("Causa del fallo:", err.message || err);
  }
}

run();
