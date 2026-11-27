import dotenv from "dotenv";
import path from "path";
import { OpenRouterAIProvider, analyzeLesson, segmentText, lessonAnalysisSchema } from "../knowledge/lessonAnalyzer";
import { getActiveModel } from "../knowledge/modelConfig";

// Cargar variables de entorno
dotenv.config({ path: path.join(import.meta.dirname, "../../.env.local") });

const TEST_CONTENT = `El brief publicitario es un documento de trabajo estratégico que contiene la información indispensable para el desarrollo de una campaña publicitaria. Es redactado por el cliente o anunciante y entregado a la agencia. Los elementos esenciales de un brief son: los antecedentes de la marca, los objetivos de marketing (por ejemplo, incrementar ventas o mejorar posicionamiento), el público objetivo detallado con variables demográficas y psicográficas, la propuesta clave de venta (USP), el tono de la comunicación, los entregables requeridos, el presupuesto asignado y el calendario de ejecución. Un brief claro evita malentendidos y garantiza que la creatividad esté alineada con los objetivos del negocio.`;

const TEST_SYSTEM_INSTRUCTION = "Eres un analizador pedagógico experto. Tu tarea es extraer la información estructurada del texto de acuerdo al esquema proporcionado, identificando conceptos clave, definiciones, reglas o ejemplos.";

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

interface TestResult {
  test1: "PASS" | "FAIL";
  test2: "PASS" | "FAIL";
  flow: "PASS" | "FAIL" | "NO EJECUTADO";
  avgDuration: number;
  errorMsg?: string;
}

// Función para validar la estructura del JSON devuelto
function validateSchemaStructure(jsonObj: any): boolean {
  if (!jsonObj) return false;
  if (typeof jsonObj.title !== "string" || jsonObj.title.trim().length === 0) return false;
  if (typeof jsonObj.subject !== "string" || jsonObj.subject.trim().length === 0) return false;
  if (typeof jsonObj.summary !== "string" || jsonObj.summary.trim().length === 0) return false;
  if (!Array.isArray(jsonObj.knowledgeItems)) return false;
  return true;
}

async function runDirectTest(provider: OpenRouterAIProvider, modelName: string, attempt: number): Promise<{ success: boolean; duration: number; error?: string }> {
  const start = Date.now();
  try {
    const rawResult = await provider.analyze(TEST_CONTENT, TEST_SYSTEM_INSTRUCTION, lessonAnalysisSchema);
    const cleaned = cleanJsonResponse(rawResult);
    const parsed = JSON.parse(cleaned);

    if (!validateSchemaStructure(parsed)) {
      return {
        success: false,
        duration: Date.now() - start,
        error: `El JSON devuelto no cumple con la estructura mínima requerida.`
      };
    }

    // Verificar metadata del modelo llamando directamente a OpenRouter para verificar la respuesta del backend
    // Esto demuestra que el modelo solicitado realmente es el utilizado
    const apiKey = process.env.OPENROUTER_API_KEY || "";
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://lumostudy.ai",
        "X-Title": "LumoStudy AI Test"
      },
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: "user", content: "responder 'pong'" }],
        max_tokens: 5
      })
    });

    if (!response.ok) {
      return {
        success: false,
        duration: Date.now() - start,
        error: `Error al validar el modelo con OpenRouter: status ${response.status}`
      };
    }

    const data = await response.json();
    const resolvedModel = data.model || "";
    // OpenRouter a veces mapea a un modelo específico, revisamos si contiene el nombre solicitado
    const requestedShortName = modelName.split("/")[1] || modelName;
    const resolvedShortName = resolvedModel.split("/")[1] || resolvedModel;

    if (!resolvedModel.toLowerCase().includes(requestedShortName.toLowerCase()) && !modelName.toLowerCase().includes(resolvedShortName.toLowerCase())) {
      return {
        success: false,
        duration: Date.now() - start,
        error: `Modelo resuelto por OpenRouter (${resolvedModel}) no coincide con el solicitado (${modelName}).`
      };
    }

    return {
      success: true,
      duration: Date.now() - start
    };
  } catch (err: any) {
    // Saneamiento de error para no exponer claves o prompts completos
    let errorMsg = err.message || "Error desconocido";
    if (errorMsg.includes(process.env.OPENROUTER_API_KEY || "NO_KEY")) {
      errorMsg = errorMsg.replace(process.env.OPENROUTER_API_KEY || "NO_KEY", "[REDACCIÓN API KEY]");
    }
    return {
      success: false,
      duration: Date.now() - start,
      error: errorMsg
    };
  }
}

async function runIntegratedFlowTest(modelName: string): Promise<{ success: boolean; duration: number; error?: string }> {
  const start = Date.now();
  try {
    const provider = new OpenRouterAIProvider(modelName);
    
    // Segmentar texto en fragmentos válidos usando las herramientas del sistema
    const lessonId = "test-lesson-flow-id";
    const materialId = "test-material-flow-id";
    const fileName = "test_document_flow.txt";
    
    const sourceFragments = segmentText(materialId, lessonId, TEST_CONTENT);
    const sourceMaterials = [{ materialId, fileName }];
    const validFragmentIds = sourceFragments.map(f => f.id);

    // Annotate the text content with fragment IDs to satisfy sourceRefs validations
    const annotatedText = sourceFragments.map(fragment => {
      return `[FRAGMENT_ID: ${fragment.id}]\n${fragment.text}\n[END_FRAGMENT]`;
    }).join("\n\n");

    const result = await analyzeLesson({
      lessonId,
      fileName,
      textContent: annotatedText,
      validFragmentIds,
      sourceMaterials,
      sourceFragments
    }, provider);

    if (!result || typeof result.title !== "string" || !Array.isArray(result.knowledgeItems)) {
      return {
        success: false,
        duration: Date.now() - start,
        error: "El resultado del flujo integrado no contiene los elementos mínimos esperados."
      };
    }

    return {
      success: true,
      duration: Date.now() - start
    };
  } catch (err: any) {
    let errorMsg = err.message || "Error desconocido";
    if (errorMsg.includes(process.env.OPENROUTER_API_KEY || "NO_KEY")) {
      errorMsg = errorMsg.replace(process.env.OPENROUTER_API_KEY || "NO_KEY", "[REDACCIÓN API KEY]");
    }
    return {
      success: false,
      duration: Date.now() - start,
      error: errorMsg
    };
  }
}

async function run() {
  const models = ["google/gemini-2.5-flash", "google/gemini-3.6-flash"] as const;
  const results: Record<string, TestResult> = {};

  console.log("==================================================");
  console.log("INICIANDO PRUEBAS DE MODELOS DE OPENROUTER");
  console.log("==================================================\n");

  for (const model of models) {
    console.log(`Probando modelo: ${model}...`);
    const provider = new OpenRouterAIProvider(model);

    // Test 1
    console.log("  Ejecutando Test 1 (Directo)...");
    const t1 = await runDirectTest(provider, model, 1);
    console.log(`  Test 1: ${t1.success ? "PASS" : "FAIL"} (${(t1.duration / 1000).toFixed(2)}s)`);

    // Test 2
    console.log("  Ejecutando Test 2 (Directo)...");
    const t2 = await runDirectTest(provider, model, 2);
    console.log(`  Test 2: ${t2.success ? "PASS" : "FAIL"} (${(t2.duration / 1000).toFixed(2)}s)`);

    // Flow integrated test
    let flowRes: { success: boolean; duration: number; error?: string } = { success: false, duration: 0 };
    if (t1.success && t2.success) {
      console.log("  Ejecutando Prueba de Flujo Integrado (analyzeLesson)...");
      flowRes = await runIntegratedFlowTest(model);
      console.log(`  Flujo integrado: ${flowRes.success ? "PASS" : "FAIL"} (${(flowRes.duration / 1000).toFixed(2)}s)`);
    } else {
      console.log("  Saltando Prueba de Flujo Integrado debido a fallas previas.");
    }

    const totalDuration = t1.duration + t2.duration + (flowRes.success ? flowRes.duration : 0);
    const testCount = 2 + (flowRes.success ? 1 : 0);
    const avgDuration = totalDuration / testCount;

    results[model] = {
      test1: t1.success ? "PASS" : "FAIL",
      test2: t2.success ? "PASS" : "FAIL",
      flow: flowRes.success ? "PASS" : (t1.success && t2.success ? "FAIL" : "NO EJECUTADO"),
      avgDuration: Number((avgDuration / 1000).toFixed(2)),
      errorMsg: t1.error || t2.error || flowRes.error
    };
    console.log("");
  }

  // Cargar modelo activo actual para reportar en el formato requerido
  let activeModel = "Desconocido";
  try {
    activeModel = getActiveModel();
  } catch {}

  console.log("\n==================================================");
  console.log("REPORTE FINAL");
  console.log("==================================================");
  
  console.log("OPENROUTER\n");

  for (const model of models) {
    const res = results[model];
    const cleanModelName = model === "google/gemini-2.5-flash" ? "Gemini 2.5 Flash" : "Gemini 3.6 Flash";
    console.log(`${cleanModelName}`);
    console.log(`Test 1: ${res.test1}`);
    console.log(`Test 2: ${res.test2}`);
    console.log(`Flujo completo: ${res.flow}`);
    console.log(`Tiempo medio: ${res.avgDuration}s`);
    if (res.errorMsg) {
      console.log(`Error si existe: ${res.errorMsg}`);
    } else {
      console.log("Error si existe: Ninguno");
    }
    console.log("");
  }

  console.log(`Modelo activo final: ${activeModel}`);
}

run().catch(err => {
  console.error("Error fatal durante las pruebas:", err);
  process.exit(1);
});
