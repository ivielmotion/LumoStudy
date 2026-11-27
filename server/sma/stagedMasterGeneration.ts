import type { AIProvider } from "../knowledge/lessonAnalyzer";
import { getActiveModel, getActiveProvider } from "../knowledge/modelConfig";
import type { SmaSourceBundle } from "./sourceBundle";

type Importance = "critical" | "high" | "medium";

interface RawConcept {
  id: string;
  name: string;
  importance: Importance;
  definition: string;
  application: string;
  lessonAliases: string[];
  sourceFragmentAliases: string[];
}

type ConceptDraft = Omit<RawConcept, "id">;

const LESSON_STAGE_CACHE_TTL_MS = 60 * 60_000;
const lessonStageCache = new Map<string, { concepts: ConceptDraft[]; storedAt: number }>();

const lessonConceptSchema = {
  type: "object",
  properties: {
    concepts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          importance: { type: "string", enum: ["critical", "high", "medium"] },
          definition: { type: "string" },
          application: { type: "string" },
          sourceFragmentAliases: { type: "array", items: { type: "string" } }
        },
        required: ["name", "importance", "definition", "application", "sourceFragmentAliases"]
      }
    }
  },
  required: ["concepts"]
};

const integrationSchema = {
  type: "object",
  properties: {
    bridges: {
      type: "array",
      items: {
        type: "object",
        properties: {
          conceptAId: { type: "string" },
          conceptBId: { type: "string" },
          description: { type: "string" }
        },
        required: ["conceptAId", "conceptBId", "description"]
      }
    },
    antipatterns: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          erroneousBelief: { type: "string" },
          technicalReality: { type: "string" },
          evaluationUse: { type: "string" },
          conceptIds: { type: "array", items: { type: "string" } }
        },
        required: ["name", "erroneousBelief", "technicalReality", "evaluationUse", "conceptIds"]
      }
    },
    rubric: {
      type: "object",
      properties: {
        expert: { type: "object", properties: { label: { type: "string" }, description: { type: "string" } }, required: ["label", "description"] },
        competent: { type: "object", properties: { label: { type: "string" }, description: { type: "string" } }, required: ["label", "description"] },
        insufficient: { type: "object", properties: { label: { type: "string" }, description: { type: "string" } }, required: ["label", "description"] }
      },
      required: ["expert", "competent", "insufficient"]
    },
    transferContexts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          description: { type: "string" },
          suitabilityReason: { type: "string" }
        },
        required: ["label", "description", "suitabilityReason"]
      }
    }
  },
  required: ["bridges", "antipatterns", "rubric", "transferContexts"]
};

function cleanJson(raw: string): string {
  return raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
}

function parseJson(raw: string, stage: string): any {
  try {
    return JSON.parse(cleanJson(raw));
  } catch {
    throw new Error(`No se pudo crear el Documento Maestro: ${stage} no devolvió JSON válido.`);
  }
}

function nonEmpty(value: unknown): string {
  return String(value || "").trim();
}

function canonicalFragmentAlias(value: unknown, allowed: Set<string>): string {
  const raw = nonEmpty(value).toUpperCase();
  if (allowed.has(raw)) return raw;
  const match = raw.match(/^F0*(\d+)$/i);
  if (!match) return raw;
  const candidate = `F${String(Number(match[1])).padStart(3, "0")}`;
  return allowed.has(candidate) ? candidate : raw;
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function conceptKey(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function strongerImportance(a: Importance, b: Importance): Importance {
  const rank: Record<Importance, number> = { critical: 3, high: 2, medium: 1 };
  return rank[a] >= rank[b] ? a : b;
}

function slug(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function lessonInstruction(lessonAlias: string, fragmentAliases: string[]): string {
  return `Eres el extractor de conocimiento de SMA. Analiza exclusivamente una lección original y devuelve sus conceptos evaluables.

REGLAS:
- El texto original es la única autoridad. No inventes ni completes con conocimiento externo.
- No redactes preguntas ni casos todavía.
- Conserva los conocimientos que un estudiante deba explicar o aplicar; agrupa repeticiones, pero no omitas ideas importantes.
- Usa descripciones breves y precisas.
- Clasifica cada concepto como critical, high o medium.
- La lección actual es ${lessonAlias}.
- Los únicos aliases de fragmento permitidos son: ${fragmentAliases.join(", ")}.
- Cada concepto debe citar uno o más de esos aliases exactos.
- Devuelve únicamente JSON válido.`;
}

function integrationInstruction(concepts: RawConcept[]): string {
  const allowedIds = concepts.map(concept => concept.id).join(", ");
  return `Eres el integrador de conocimiento de SMA. Recibirás conceptos ya extraídos y trazados desde los documentos originales.

REGLAS:
- No añadas, elimines ni renombres conceptos.
- Los únicos IDs permitidos son: ${allowedIds}.
- Crea puentes reales de causa, dependencia o contraste únicamente entre conceptos sustentados por lecciones diferentes.
- No conectes un concepto consigo mismo.
- Crea antipatrones que permitan detectar errores de comprensión respaldados por esos conceptos.
- La rúbrica debe distinguir evidencia experta, competente e insuficiente sin exigir palabras exactas.
- Propón al menos tres contextos de transferencia variados para crear casos nuevos; no repitas solo oficinas, juntas o presentaciones.
- Devuelve únicamente JSON válido.`;
}

function buildLessonPrompt(source: SmaSourceBundle, lessonId: string): { text: string; lessonAlias: string; fragmentAliases: string[] } {
  const lesson = source.lessons.find(candidate => candidate.id === lessonId);
  if (!lesson) throw new Error("No se encontró una lección al construir el Documento Maestro.");
  const lessonAlias = source.lessonAliases.get(lesson.id) || "";
  const fragments = source.fragments.filter(fragment => fragment.lessonId === lesson.id);
  const fragmentAliases = fragments.map(fragment => source.fragmentAliases.get(fragment.id) || "").filter(Boolean);
  if (!lessonAlias || fragmentAliases.length === 0) throw new Error(`La lección '${lesson.title}' no tiene texto original trazable.`);
  return {
    lessonAlias,
    fragmentAliases,
    text: [`CURSO: ${source.course.title}`, `UNIDAD: ${source.unit.title}`, `LECCIÓN ${lessonAlias}: ${lesson.title}`, ...fragments.map(fragment => `${source.fragmentAliases.get(fragment.id)}: ${fragment.text}`)].join("\n\n")
  };
}

function buildIntegrationPrompt(source: SmaSourceBundle, concepts: RawConcept[]): string {
  return [
    `CURSO: ${source.course.title}`,
    `UNIDAD: ${source.unit.title}`,
    "CONCEPTOS EXTRAÍDOS Y TRAZADOS:",
    JSON.stringify(concepts)
  ].join("\n\n");
}

/**
 * Construye el contenido del Documento Maestro con solicitudes pequeñas y
 * previsibles. La IA interpreta el texto; el motor asigna identidades,
 * cobertura y trazabilidad para evitar reintentos por formato.
 */
export async function generateStagedMasterRaw(
  source: SmaSourceBundle,
  provider: AIProvider,
  signal?: AbortSignal
): Promise<any> {
  const mergedConcepts = new Map<string, ConceptDraft>();

  for (const lesson of source.lessons) {
    const lessonSource = buildLessonPrompt(source, lesson.id);
    const cacheKey = `${source.sourceFingerprint}:${getActiveProvider()}:${getActiveModel()}:${lesson.id}`;
    const cached = lessonStageCache.get(cacheKey);
    let lessonConcepts: ConceptDraft[];
    if (cached && Date.now() - cached.storedAt < LESSON_STAGE_CACHE_TTL_MS) {
      lessonConcepts = cached.concepts;
    } else {
      const response = await provider.analyze(
        lessonSource.text,
        lessonInstruction(lessonSource.lessonAlias, lessonSource.fragmentAliases),
        lessonConceptSchema,
        signal
      );
      const parsed = parseJson(response, `la extracción de '${lesson.title}'`);
      const candidates = Array.isArray(parsed?.concepts) ? parsed.concepts : [];
      if (candidates.length === 0) throw new Error(`No se pudo crear el Documento Maestro: la lección '${lesson.title}' quedó sin conceptos.`);
      const allowedFragments = new Set(lessonSource.fragmentAliases);
      lessonConcepts = candidates.map((candidate: any) => {
        const name = nonEmpty(candidate?.name);
        const definition = nonEmpty(candidate?.definition);
        const application = nonEmpty(candidate?.application);
        const importance = candidate?.importance as Importance;
        const fragmentAliases = unique((Array.isArray(candidate?.sourceFragmentAliases) ? candidate.sourceFragmentAliases : [])
          .map((alias: unknown) => canonicalFragmentAlias(alias, allowedFragments)));
        if (!name || !definition || !application || !["critical", "high", "medium"].includes(importance)) {
          throw new Error(`No se pudo crear el Documento Maestro: hay un concepto incompleto en '${lesson.title}'.`);
        }
        if (fragmentAliases.length === 0 || fragmentAliases.some(alias => !allowedFragments.has(alias))) {
          throw new Error(`No se pudo crear el Documento Maestro: '${name}' no cita texto válido de '${lesson.title}'.`);
        }
        return { name, importance, definition, application, lessonAliases: [lessonSource.lessonAlias], sourceFragmentAliases: fragmentAliases };
      });
      lessonStageCache.set(cacheKey, { concepts: lessonConcepts, storedAt: Date.now() });
    }

    for (const concept of lessonConcepts) {
      const key = conceptKey(concept.name);
      const previous = mergedConcepts.get(key);
      if (previous) {
        mergedConcepts.set(key, {
          name: previous.name,
          importance: strongerImportance(previous.importance, concept.importance),
          definition: previous.definition.length >= concept.definition.length ? previous.definition : concept.definition,
          application: previous.application.length >= concept.application.length ? previous.application : concept.application,
          lessonAliases: unique([...previous.lessonAliases, ...concept.lessonAliases]),
          sourceFragmentAliases: unique([...previous.sourceFragmentAliases, ...concept.sourceFragmentAliases])
        });
      } else {
        mergedConcepts.set(key, concept);
      }
    }
  }

  const concepts: RawConcept[] = [...mergedConcepts.values()].map((concept, index) => ({
    id: `C${String(index + 1).padStart(3, "0")}`,
    ...concept
  }));
  if (concepts.length === 0) throw new Error("No se pudo crear el Documento Maestro: el inventario de conocimiento está vacío.");

  const integrationResponse = await provider.analyze(
    buildIntegrationPrompt(source, concepts),
    integrationInstruction(concepts),
    integrationSchema,
    signal
  );
  const integrated = parseJson(integrationResponse, "la integración de la unidad");
  const evidenceByConcept = new Map(concepts.map(concept => [concept.id, concept.sourceFragmentAliases]));
  const seenBridgePairs = new Set<string>();
  const bridges = (Array.isArray(integrated?.bridges) ? integrated.bridges : []).filter((bridge: any) => {
    const a = nonEmpty(bridge?.conceptAId);
    const b = nonEmpty(bridge?.conceptBId);
    const pair = [a, b].sort().join(":");
    if (!a || !b || a === b || seenBridgePairs.has(pair)) return false;
    seenBridgePairs.add(pair);
    return true;
  }).map((bridge: any, index: number) => ({
    id: `B${String(index + 1).padStart(3, "0")}`,
    conceptAId: nonEmpty(bridge.conceptAId),
    conceptBId: nonEmpty(bridge.conceptBId),
    description: nonEmpty(bridge.description),
    lessonAliases: [],
    sourceFragmentAliases: unique([
      ...(evidenceByConcept.get(nonEmpty(bridge.conceptAId)) || []),
      ...(evidenceByConcept.get(nonEmpty(bridge.conceptBId)) || [])
    ])
  }));
  const antipatterns = (Array.isArray(integrated?.antipatterns) ? integrated.antipatterns : []).map((antipattern: any, index: number) => {
    const conceptIds = unique((Array.isArray(antipattern?.conceptIds) ? antipattern.conceptIds : []).map(nonEmpty));
    return {
      id: `A${String(index + 1).padStart(3, "0")}`,
      name: nonEmpty(antipattern?.name),
      erroneousBelief: nonEmpty(antipattern?.erroneousBelief),
      technicalReality: nonEmpty(antipattern?.technicalReality),
      evaluationUse: nonEmpty(antipattern?.evaluationUse),
      conceptIds,
      sourceFragmentAliases: unique(conceptIds.flatMap(id => evidenceByConcept.get(id) || []))
    };
  });
  const usedContextKeys = new Set<string>();
  const transferContexts = (Array.isArray(integrated?.transferContexts) ? integrated.transferContexts : []).map((context: any, index: number) => {
    const baseKey = slug(nonEmpty(context?.label)) || `contexto-${index + 1}`;
    const key = usedContextKeys.has(baseKey) ? `${baseKey}-${index + 1}` : baseKey;
    usedContextKeys.add(key);
    return { key, label: nonEmpty(context?.label), description: nonEmpty(context?.description), suitabilityReason: nonEmpty(context?.suitabilityReason) };
  });
  const rubric = {
    expert: { label: nonEmpty(integrated?.rubric?.expert?.label), description: nonEmpty(integrated?.rubric?.expert?.description), minimumScore: 85 },
    competent: { label: nonEmpty(integrated?.rubric?.competent?.label), description: nonEmpty(integrated?.rubric?.competent?.description), minimumScore: 70 },
    insufficient: { label: nonEmpty(integrated?.rubric?.insufficient?.label), description: nonEmpty(integrated?.rubric?.insufficient?.description), minimumScore: 0 }
  };

  return {
    concepts,
    bridges,
    antipatterns,
    rubric,
    transferContexts,
    coverage: {
      requiredConceptIds: concepts.filter(concept => concept.importance !== "medium").map(concept => concept.id),
      supportingConceptIds: concepts.filter(concept => concept.importance === "medium").map(concept => concept.id)
    }
  };
}
