import { readFile } from "node:fs/promises";
import { join } from "node:path";

const DEFAULT_MODELS = {
  nvidia: "deepseek-ai/deepseek-v4-flash-0731",
  gemini: "gemini-3.5-flash"
};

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

async function readLocalSecrets(workspaceRoot) {
  let fileValues = {};
  try {
    fileValues = parseEnv(await readFile(join(workspaceRoot, ".env.local"), "utf8"));
  } catch {
    fileValues = {};
  }
  return {
    nvidiaApiKey: process.env.NVIDIA_API_KEY || fileValues.NVIDIA_API_KEY || "",
    geminiApiKey: process.env.GEMINI_API_KEY || fileValues.GEMINI_API_KEY || ""
  };
}

export async function getProviderStatus({ workspaceRoot }) {
  const secrets = await readLocalSecrets(workspaceRoot);
  return {
    defaultProvider: "local",
    providers: [
      { id: "local", label: "Prueba local (sin API)", configured: true },
      { id: "nvidia", label: "NVIDIA NIM", configured: Boolean(secrets.nvidiaApiKey), model: DEFAULT_MODELS.nvidia },
      { id: "gemini", label: "Google Gemini", configured: Boolean(secrets.geminiApiKey), model: DEFAULT_MODELS.gemini }
    ]
  };
}

export function createLocalJudge(status = "demonstrated") {
  const allowed = new Set(["demonstrated", "partial", "not_demonstrated", "unclear"]);
  const normalizedStatus = allowed.has(status) ? status : "unclear";
  return async ({ question }) => ({
    criteria: question.criteria.map((criterion) => ({
      criterionId: criterion.id,
      status: normalizedStatus,
      evidence: `Resultado simulado en modo local: ${normalizedStatus}.`,
      evidenceLessonIds: question.sourceLessonIds,
      demonstratedCoverageItemIds: normalizedStatus === "demonstrated" ? criterion.coverageItemIds || [] : [],
      demonstratedCoverageBridgeIds: normalizedStatus === "demonstrated" ? criterion.coverageBridgeIds || [] : []
    }))
  });
}

function extractJson(text) {
  const cleaned = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("La API no devolvió un resultado JSON válido.");
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new Error("La API devolvió un JSON que no se pudo interpretar.");
  }
}

function providerResponseError(provider, status, model = null) {
  if (status === 429 || status === 529) return `El proveedor ${provider} está temporalmente saturado (estado ${status}). Inténtalo de nuevo más tarde.`;
  if (status === 404) return `El proveedor ${provider} no reconoce el modelo ${model || "configurado"} (estado 404).`;
  return `El proveedor ${provider} respondió con estado ${status}.`;
}

function buildPrompt({ course, question, responseText }) {
  const sourceText = question.sourceLessonIds
    .map((lessonId) => course.lessons.find((lesson) => lesson.id === lessonId))
    .filter(Boolean)
    .map((lesson) => `LECCIÓN ID AUTORIZADO: ${lesson.id}\nLECCIÓN: ${lesson.title}\n${String(lesson.text || "").slice(0, 7000)}`)
    .join("\n\n")
    .slice(0, 18000);
  const criteria = question.criteria.map((criterion) => ({
    criterionId: criterion.id,
    requirement: criterion.label,
    coverageItemIds: criterion.coverageItemIds || [],
    coverageBridgeIds: criterion.coverageBridgeIds || []
  }));
  return [
    `Curso: ${course.title}`,
    `Pregunta: ${question.prompt}`,
    `Criterios exactos: ${JSON.stringify(criteria)}`,
    `Respuesta del estudiante: ${responseText}`,
    `Material fuente autorizado:\n${sourceText}`,
    "Evalúa únicamente lo que la respuesta demuestra sobre esos criterios y ese material.",
    "Devuelve exclusivamente este JSON: {\"criteria\":[{\"criterionId\":\"...\",\"status\":\"demonstrated|partial|not_demonstrated|unclear\",\"evidence\":\"...\",\"demonstratedCoverageItemIds\":[],\"demonstratedCoverageBridgeIds\":[]}]}",
    "Incluye exactamente un resultado por criterio. La aplicación ya conoce las lecciones fuente de cada criterio; no repitas ni inventes identificadores de lección. No inventes conceptos demostrados."
  ].join("\n\n");
}

function buildGenerationPrompt({ course, target, blueprint, history, accepted, purpose = "initial" }) {
  const sourceText = course.lessons
    .map((lesson) => `LECCIÓN ID AUTORIZADO: ${lesson.id}\nLECCIÓN: ${lesson.title}\n${String(lesson.text || "").slice(0, 3500)}`)
    .join("\n\n")
    .slice(0, 18000);
  return [
    `Curso: ${course.title}`,
    `Conceptos pendientes: ${JSON.stringify(target.itemIds || [])}`,
    `Conexiones pendientes: ${JSON.stringify(target.bridgeIds || [])}`,
    `Conceptos disponibles: ${JSON.stringify(course.coverageItems)}`,
    `Conexiones disponibles: ${JSON.stringify(course.bridges)}`,
    `Plan obligatorio de espacios: ${JSON.stringify(blueprint?.slots || [])}`,
    `Preguntas ya usadas: ${JSON.stringify(history?.usedQuestionIds || [])}`,
    `Situaciones ya usadas: ${JSON.stringify(history?.usedScenarioKeys || [])}`,
    `Fase del examen: ${purpose}`,
    `Candidatas ya generadas o rechazadas: ${JSON.stringify((accepted || []).map((question) => ({ id: question.id, slotId: question.slotId, scenarioKey: question.scenarioKey })))}`,
    `Material fuente autorizado:\n${sourceText}`,
    `Genera exactamente una candidata por cada espacio del plan, en el mismo orden. No generes candidatas adicionales ni omitas espacios. Cada candidata debe incluir el slotId del espacio correspondiente.`,
    "Cada pregunta debe exigir aplicar, decidir o justificar en una situación concreta; no pidas definiciones aisladas.",
    "Conserva la calidad del caso, la decisión que debe tomar el estudiante y la conexión con el material. Acorta únicamente eliminando adornos, repeticiones y explicaciones teóricas: no elimines el contexto necesario ni el objetivo evaluado.",
    "Usa un margen práctico: cada pregunta dirigida debe medir entre 205 y 255 caracteres y la integración entre 340 y 430. Los límites absolutos son 300 y 500; si el primer borrador los supera, reescríbelo de forma más compacta sin cambiar lo que evalúa.",
    `Presupuesto por espacio: ${JSON.stringify(blueprint?.slots?.map((slot) => ({ slotId: slot.slotId, role: slot.role, min: slot.role === "integration" ? 340 : 205, max: slot.role === "integration" ? 430 : 255 })) || [])}`,
    "Antes de devolver cada candidata, comprueba tres cosas: contiene un caso entendible, termina con una sola pregunta literal visible que comienza con ¿ y termina con ?, y no deja la consigna convertida en una descripción o instrucción. Si no cumple las tres, corrígela antes de devolverla.",
    "En el espacio de integración, la última oración obligatoriamente debe ser esa única pregunta visible. No enumeres etiquetas ni repitas la teoría; resume la tarea en un caso claro. No devuelvas para ese espacio un texto que solo diga 'diseña', 'explica' o 'propón' sin una pregunta completa con ¿ y ?.",
    "Cambia el contexto y no repitas situaciones, personajes ni escenarios ya usados, incluidos los de candidatas rechazadas.",
    "El motor asigna la identidad, el tipo dirigido, las lecciones, la cobertura, los criterios y la novedad. No cambies ni inventes conceptos o conexiones.",
    "Devuelve exactamente una candidata por espacio con este JSON: {\"questions\":[{\"slotId\":\"...\",\"prompt\":\"...\",\"scenarioKey\":\"...\",\"format\":\"open\",\"choices\":[]}]}. slotId y prompt son obligatorios; scenarioKey es una etiqueta breve de la situación; format puede ser open o choice.",
    "No incluyas explicaciones fuera del JSON."
  ].join("\n\n");
}

function buildQuestionReviewPrompt({ course, questions, target, blueprint }) {
  const sourceText = course.lessons
    .map((lesson) => `LECCIÓN ID AUTORIZADO: ${lesson.id}\nLECCIÓN: ${lesson.title}\n${String(lesson.text || "").slice(0, 5000)}`)
    .join("\n\n")
    .slice(0, 18000);
  const coverage = {
    concepts: course.coverageItems.map((item) => ({ id: item.id, label: item.label, sourceLessonIds: item.sourceLessonIds || [] })),
    connections: course.bridges.map((bridge) => ({ id: bridge.id, label: bridge.label, sourceLessonIds: bridge.sourceLessonIds || [] }))
  };
  return [
    `Curso: ${course.title}`,
    `Objetivo de cobertura pendiente: ${JSON.stringify(target)}`,
    `Plan obligatorio por espacio: ${JSON.stringify(blueprint?.slots || [])}`,
    `Cobertura autorizada: ${JSON.stringify(coverage)}`,
    `Candidatas para revisar: ${JSON.stringify(questions)}`,
    `Material fuente autorizado:\n${sourceText}`,
    "Revisa cada candidata como un validador independiente. No la apruebes solo porque declara IDs correctos.",
    "Comprueba que el caso sea coherente, que se entienda qué ocurre, que exista una sola consigna clara, que la respuesta necesite el material fuente y que la candidata compruebe realmente los objetivos del espacio asignado.",
    "Las preguntas normales pueden relacionar como máximo dos conceptos estrechamente conectados. La pregunta integradora puede relacionar la unidad completa, pero debe seguir siendo una tarea comprensible.",
    "La pregunta visible debe tener al menos 200 caracteres, sin relleno artificial, y debe contener una pregunta clara. Las preguntas dirigidas no pueden superar 300 caracteres; la integración no puede superar 500.",
    "Devuelve exclusivamente este JSON: {\"reviews\":[{\"questionId\":\"...\",\"accepted\":true,\"reason\":\"...\",\"checks\":{\"sourceSupported\":true,\"targetMatch\":true,\"caseCoherent\":true,\"clearTask\":true}}]}",
    "Aprueba únicamente cuando los cuatro checks sean true. Si una relación es vaga, inventada, contradictoria o no se puede justificar desde el material, usa accepted false y explica el motivo. Incluye exactamente una revisión por candidata."
  ].join("\n\n");
}

async function requestJson({ provider, model, apiKey, course, question, responseText, signal }) {
  const prompt = buildPrompt({ course, question, responseText });
  let url;
  let body;
  let headers;
  if (provider === "nvidia") {
    url = "https://integrate.api.nvidia.com/v1/chat/completions";
    body = {
      model: model || DEFAULT_MODELS.nvidia,
      messages: [
        { role: "system", content: "Eres un evaluador educativo estricto y basado en fuentes." },
        { role: "user", content: prompt }
      ],
      temperature: 0.2,
      // La evaluación solo devuelve un estado y evidencias breves. Limitar la
      // salida evita que NVIDIA reserve tokens innecesarios, especialmente en
      // la pregunta integradora.
      max_tokens: 1400,
      stream: false
    };
    if (body.model.startsWith("deepseek-ai/deepseek-v4-")) {
      body.reasoning_effort = "none";
      body.chat_template_kwargs = { thinking: false };
    }
    headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" };
  } else {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || DEFAULT_MODELS.gemini)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    body = {
      systemInstruction: { parts: [{ text: "Eres un evaluador educativo estricto y basado en fuentes." }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
    };
    headers = { "Content-Type": "application/json" };
  }
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
  if (!response.ok) throw new Error(providerResponseError(provider, response.status, body.model || model));
  const data = await response.json();
  const content = provider === "nvidia"
    ? data.choices?.[0]?.message?.content
    : data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  return extractJson(content);
}

async function requestGeneratedQuestions({ provider, model, apiKey, course, target, blueprint, history, accepted, purpose, signal }) {
  const prompt = buildGenerationPrompt({ course, target, blueprint, history, accepted, purpose });
  const selectedModel = model || DEFAULT_MODELS[provider];
  let url;
  let body;
  let headers;
  if (provider === "nvidia") {
    url = "https://integrate.api.nvidia.com/v1/chat/completions";
    body = {
      model: selectedModel,
      messages: [
        { role: "system", content: "Eres un diseñador de evaluaciones educativas basado únicamente en fuentes." },
        { role: "user", content: prompt }
      ],
      temperature: 0.0,
      // La revisión devuelve una marca y una razón breve por criterio; no
      // necesita reservar miles de tokens para cinco preguntas.
      max_tokens: 2200,
      stream: false
    };
    if (selectedModel.startsWith("deepseek-ai/deepseek-v4-")) {
      body.reasoning_effort = "none";
      body.chat_template_kwargs = { thinking: false };
    }
    headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" };
  } else {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    body = {
      systemInstruction: { parts: [{ text: "Eres un diseñador de evaluaciones educativas basado únicamente en fuentes." }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
    };
    headers = { "Content-Type": "application/json" };
  }
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
  if (!response.ok) throw new Error(providerResponseError(provider, response.status, selectedModel));
  const data = await response.json();
  const content = provider === "nvidia"
    ? data.choices?.[0]?.message?.content
    : data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  const parsed = extractJson(content);
  if (!Array.isArray(parsed.questions)) throw new Error("La API no devolvió una lista de preguntas.");
  return parsed.questions;
}

async function requestQuestionReviews({ provider, model, apiKey, course, questions, target, blueprint, signal }) {
  const prompt = buildQuestionReviewPrompt({ course, questions, target, blueprint });
  const selectedModel = model || DEFAULT_MODELS[provider];
  let url;
  let body;
  let headers;
  if (provider === "nvidia") {
    url = "https://integrate.api.nvidia.com/v1/chat/completions";
    body = {
      model: selectedModel,
      messages: [
        { role: "system", content: "Eres un validador pedagógico independiente y estricto, basado únicamente en fuentes." },
        { role: "user", content: prompt }
      ],
      temperature: 0.1,
      max_tokens: 5000,
      stream: false
    };
    if (selectedModel.startsWith("deepseek-ai/deepseek-v4-")) {
      body.reasoning_effort = "none";
      body.chat_template_kwargs = { thinking: false };
    }
    headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" };
  } else {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    body = {
      systemInstruction: { parts: [{ text: "Eres un validador pedagógico independiente y estricto, basado únicamente en fuentes." }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
    };
    headers = { "Content-Type": "application/json" };
  }
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
  if (!response.ok) throw new Error(providerResponseError(provider, response.status, selectedModel));
  const data = await response.json();
  const content = provider === "nvidia"
    ? data.choices?.[0]?.message?.content
    : data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  const parsed = extractJson(content);
  if (!Array.isArray(parsed.reviews)) throw new Error("La API no devolvió una lista de revisiones semánticas.");
  return parsed.reviews;
}

export async function createApiJudge({ provider, model, workspaceRoot, timeoutMs = 60000 }) {
  if (!["nvidia", "gemini"].includes(provider)) throw new Error("El proveedor API no está permitido.");
  const secrets = await readLocalSecrets(workspaceRoot);
  const apiKey = provider === "nvidia" ? secrets.nvidiaApiKey : secrets.geminiApiKey;
  if (!apiKey) throw new Error(`No hay una clave configurada para ${provider}.`);
  return async ({ course, question, responseText }) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await requestJson({ provider, model, apiKey, course, question, responseText, signal: controller.signal });
    } catch (error) {
      if (error?.name === "AbortError") throw new Error("La API tardó demasiado y se canceló la evaluación.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  };
}

export async function createApiCandidateProvider({ provider, model, workspaceRoot, timeoutMs = 300000 }) {
  if (!["nvidia", "gemini"].includes(provider)) throw new Error("El proveedor API no está permitido.");
  const secrets = await readLocalSecrets(workspaceRoot);
  const apiKey = provider === "nvidia" ? secrets.nvidiaApiKey : secrets.geminiApiKey;
  if (!apiKey) throw new Error(`No hay una clave configurada para ${provider}.`);
  return async ({ course, target, blueprint, history, accepted = [], purpose = "initial" }) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await requestGeneratedQuestions({ provider, model, apiKey, course, target, blueprint, history, accepted, purpose, signal: controller.signal });
    } catch (error) {
      if (error?.name === "AbortError") throw new Error("La API tardó demasiado y se canceló la generación.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  };
}

export async function createApiQuestionReviewer({ provider, model, workspaceRoot, timeoutMs = 240000 }) {
  if (!["nvidia", "gemini"].includes(provider)) throw new Error("El proveedor API no está permitido.");
  const secrets = await readLocalSecrets(workspaceRoot);
  const apiKey = provider === "nvidia" ? secrets.nvidiaApiKey : secrets.geminiApiKey;
  if (!apiKey) throw new Error(`No hay una clave configurada para ${provider}.`);
  return async ({ course, questions, target, blueprint }) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await requestQuestionReviews({ provider, model, apiKey, course, questions, target, blueprint, signal: controller.signal });
    } catch (error) {
      if (error?.name === "AbortError") throw new Error("La API tardó demasiado y se canceló la revisión semántica.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  };
}
