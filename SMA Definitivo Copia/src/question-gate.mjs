const ALLOWED_FORMATS = new Set(["open", "choice"]);
const ALLOWED_ROLES = new Set(["targeted", "integration"]);
const MIN_PROMPT_CHARS = 200;
const MAX_TARGETED_PROMPT_CHARS = 300;
const MAX_INTEGRATION_PROMPT_CHARS = 500;

function unique(values) {
  return [...new Set(values)];
}

export function validateQuestion(question, {
  lessonIds = [],
  coverageItemIds = [],
  coverageBridgeIds = [],
  coverageItems = [],
  coverageBridges = []
} = {}) {
  const errors = [];
  if (!question || typeof question !== "object") return ["La candidata no es un objeto."];
  if (!String(question.id || "").trim()) errors.push("Falta el identificador.");
  if (!String(question.prompt || "").trim()) errors.push("Falta el texto.");
  if (String(question.prompt || "").length < MIN_PROMPT_CHARS) errors.push(`La pregunta debe tener al menos ${MIN_PROMPT_CHARS} caracteres.`);
  const role = question.role || "targeted";
  const maxPromptChars = role === "integration" ? MAX_INTEGRATION_PROMPT_CHARS : MAX_TARGETED_PROMPT_CHARS;
  if (String(question.prompt || "").length > maxPromptChars) errors.push(`La pregunta es demasiado larga (${String(question.prompt || "").length} caracteres; máximo ${maxPromptChars}).`);
  if (!ALLOWED_FORMATS.has(question.format)) errors.push("El formato no es válido.");
  if (!ALLOWED_ROLES.has(role)) errors.push("El tipo de pregunta no es válido.");
  if (!/[?¿]/.test(String(question.prompt || ""))) errors.push("Falta una pregunta claramente formulada.");
  if (question.newScenario !== true) errors.push("La candidata no declara una situación nueva.");
  if (!String(question.scenarioKey || "").trim()) errors.push("Falta identificar la situación.");
  if (question.factSelectionMode === "provided" && (!Array.isArray(question.scenarioFacts) || question.scenarioFacts.length < 2)) {
    errors.push("La pregunta pide elegir datos, pero no proporciona datos suficientes.");
  }
  if (question.factSelectionMode && !["provided", "invented_by_student"].includes(question.factSelectionMode)) {
    errors.push("La forma de aportar datos no es válida.");
  }

  const sourceLessonIds = Array.isArray(question.sourceLessonIds) ? unique(question.sourceLessonIds) : [];
  if (sourceLessonIds.length === 0) errors.push("Falta la trazabilidad a las lecciones.");
  for (const lessonId of sourceLessonIds) {
    if (!lessonIds.includes(lessonId)) errors.push(`La lección ${lessonId} no pertenece al curso.`);
  }
  if ((question.role || "targeted") === "integration" && lessonIds.some((lessonId) => !sourceLessonIds.includes(lessonId))) {
    errors.push("La pregunta integradora debe relacionar todas las lecciones del curso.");
  }

  if (!Array.isArray(question.criteria) || question.criteria.length === 0) {
    errors.push("Falta la rúbrica de criterios.");
  } else {
    const criterionIds = question.criteria.map((criterion) => criterion.id);
    if (new Set(criterionIds).size !== criterionIds.length) errors.push("Hay criterios repetidos.");
    for (const criterion of question.criteria) {
      if (!String(criterion.id || "").trim()) errors.push("Hay un criterio sin identificador.");
      const itemIds = Array.isArray(criterion.coverageItemIds) ? unique(criterion.coverageItemIds) : [];
      const bridgeIds = Array.isArray(criterion.coverageBridgeIds) ? unique(criterion.coverageBridgeIds) : [];
      if (itemIds.length === 0 && bridgeIds.length === 0) {
        errors.push(`El criterio ${criterion.id || "sin nombre"} no tiene cobertura.`);
      }
      if ((question.role || "targeted") === "targeted" && itemIds.length > 2) {
        errors.push(`El criterio ${criterion.id || "sin nombre"} mezcla demasiados conceptos para una pregunta dirigida.`);
      }
      if ((question.role || "targeted") === "targeted" && bridgeIds.length > 1) {
        errors.push(`El criterio ${criterion.id || "sin nombre"} mezcla demasiadas conexiones para una pregunta dirigida.`);
      }
      if (coverageItemIds.length > 0) {
        for (const itemId of itemIds) {
          if (!coverageItemIds.includes(itemId)) errors.push(`El concepto ${itemId} no pertenece al curso.`);
        }
      }
      if (coverageBridgeIds.length > 0) {
        for (const bridgeId of bridgeIds) {
          if (!coverageBridgeIds.includes(bridgeId)) errors.push(`La conexión ${bridgeId} no pertenece al curso.`);
        }
      }
      const sourceSet = new Set(sourceLessonIds);
      for (const itemId of itemIds) {
        const definition = coverageItems.find((item) => item.id === itemId);
        if (definition?.sourceLessonIds?.some((lessonId) => !sourceSet.has(lessonId))) {
          errors.push(`El criterio ${criterion.id || "sin nombre"} no incluye la lección fuente del concepto ${itemId}.`);
        }
      }
      for (const bridgeId of bridgeIds) {
        const definition = coverageBridges.find((bridge) => bridge.id === bridgeId);
        if (definition?.sourceLessonIds?.some((lessonId) => !sourceSet.has(lessonId))) {
          errors.push(`El criterio ${criterion.id || "sin nombre"} no incluye las lecciones fuente de la conexión ${bridgeId}.`);
        }
      }
    }
  }

  if (question.format === "choice") {
    if (!Array.isArray(question.choices) || question.choices.length < 2 || question.choices.length > 4) {
      errors.push("Las opciones deben ser entre 2 y 4.");
    }
  }
  return unique(errors);
}

export function acceptQuestionCandidates(candidates, options) {
  const accepted = [];
  const rejected = [];
  const seenIds = new Set();
  const seenPrompts = new Set();
  const seenScenarios = new Set();

  for (const [index, candidate] of candidates.entries()) {
    const errors = validateQuestion(candidate, options);
    const normalizedPrompt = String(candidate?.prompt || "").trim().toLowerCase();
    const scenarioKey = String(candidate?.scenarioKey || "").trim().toLowerCase();
    if (seenIds.has(candidate?.id)) errors.push("El identificador está repetido.");
    if (normalizedPrompt && seenPrompts.has(normalizedPrompt)) errors.push("La pregunta está repetida.");
    if (scenarioKey && seenScenarios.has(scenarioKey)) errors.push("La situación ya fue utilizada.");
    if (errors.length > 0) {
      rejected.push({ id: candidate?.id || null, candidateIndex: index + 1, errors });
      continue;
    }
    seenIds.add(candidate.id);
    seenPrompts.add(normalizedPrompt);
    seenScenarios.add(scenarioKey);
    accepted.push(candidate);
  }
  return { accepted, rejected };
}
