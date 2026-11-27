import crypto from "crypto";
import { Type } from "@google/genai";
import type { AIProvider } from "../knowledge/lessonAnalyzer";
import type {
  KnowledgeItem,
  StudyGuideEntry,
  StudyLearningRole
} from "../../src/types";
import { isSupportKnowledgeType } from "../knowledge/knowledgeRoles";

export const LEARNING_DESIGN_VERSION = "1.2.0-content-structured-fields";

export interface StudyLearningDesignAIResponse {
  essentialAliases: string[];
  componentAliases: string[];
  supportAliases: string[];
  targetMappings: Array<{
    alias: string;
    targetAliases: string[];
  }>;
  groups: Array<{
    title: string;
    summary: string;
    essentialAliases: string[];
    componentAliases: string[];
    supportAliases: string[];
  }>;
}

export interface StudyLearningGroupAssignment {
  id: string;
  title: string;
  summary: string;
  order: number;
}

export interface ValidatedStudyLearningDesign {
  roleByKnowledgeItemId: Record<string, StudyLearningRole>;
  masteryTargetsByKnowledgeItemId: Record<string, string[]>;
  groupByKnowledgeItemId: Record<string, StudyLearningGroupAssignment>;
  essentialKnowledgeItemIds: string[];
  componentKnowledgeItemIds: string[];
  supportKnowledgeItemIds: string[];
}

export const studyLearningDesignResponseSchema = {
  type: Type.OBJECT,
  properties: {
    essentialAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    componentAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    supportAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    targetMappings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          alias: { type: Type.STRING },
          targetAliases: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["alias", "targetAliases"]
      }
    },
    groups: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          essentialAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
          componentAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
          supportAliases: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: [
          "title",
          "summary",
          "essentialAliases",
          "componentAliases",
          "supportAliases"
        ]
      }
    }
  },
  required: [
    "essentialAliases",
    "componentAliases",
    "supportAliases",
    "targetMappings",
    "groups"
  ]
};

export const studyLearningDesignSystemInstruction = `Eres el organizador pedagógico de LumoStudy.
Recibirás un inventario completo y ya validado de conocimientos de una lección. No debes crear, eliminar, reescribir ni fusionar información. Tu única tarea es decidir qué debe aprenderse por separado y cómo se organiza.

ROLES:
- essential: conocimiento que el estudiante debe comprender, recordar o aplicar por sí mismo y que merece actividades, dominio y SRS propios.
- component: parte, atributo, campo, paso o detalle que explica un essential. Puede enriquecer preguntas, pero no debe convertirse en una obligación SRS independiente.
- support: ejemplo, caso, campaña, analogía, contexto ilustrativo o detalle secundario que ayuda a enseñar, sin dominio propio.

REGLAS ABSOLUTAS:
1. Clasifica cada alias exactamente una vez. No omitas aliases.
2. Los tipos example y case_study siempre son support.
3. Cada component debe apuntar en targetMappings a uno o más essential que realmente integra o explica.
4. Cada support debe apuntar a los essential que ilustra cuando la relación sea segura.
5. Agrupa todos los aliases en secciones pedagógicas claras. Cada alias debe aparecer en un único grupo.
6. Conserva como essential cada conocimiento que el estudiante pueda comprender, recordar, comparar o aplicar por separado. No busques el conjunto más pequeño: la cobertura de objetivos independientes tiene prioridad sobre la brevedad.
7. No conviertas automáticamente cada campo de una plantilla, cada pregunta de una lista ni cada atributo en un essential. Déjalo como component solo cuando sea inseparable de una idea principal y no tenga valor de estudio independiente.
8. Las categorías, distinciones, criterios y partes que el estudiante debe reconocer o aplicar por separado sí deben ser essential, aunque pertenezcan al mismo grupo.
9. Una propiedad, ventaja, consecuencia, motivación, razón, cualidad o variante puede ser component si solo explica a otro conocimiento; debe ser essential si el documento la enseña como una diferencia, decisión o aprendizaje independiente.
10. Cuando una actitud, un procedimiento y las razones para usarlo enseñan el mismo comportamiento profesional, conserva el procedimiento o principio como essential y deja las razones como component, salvo que el documento enseñe esas razones como objetivos independientes.
11. Los campos, preguntas y apartados de un documento o marco son component únicamente cuando describen la estructura. Si el estudiante debe distinguirlos, recordarlos o usarlos por separado, consérvalos como essential.
12. Cuando la lección explique una plantilla, formulario, brief o documento, conserva el documento y los aprendizajes que se aplican fuera de él como essential. Sus campos internos, por defecto, son component del documento: cliente, producto, presupuesto, fechas, entregables, contexto, antecedentes, estrategia, requisitos, resumen y objetivos administrativos. Solo conviértelos en essential si el texto los enseña como conocimientos independientes y transferibles, no solo porque tengan una explicación propia.
13. En un brief publicitario, "Brief creativo" puede ser el essential principal. "Plantilla de brief" y los campos que describen su estructura no deben competir con él como objetivos separados. Mantén como essential las ideas publicitarias que el estudiante debe entender o aplicar por separado, como público objetivo, mensaje, posicionamiento, KPI o CTA, cuando el texto realmente las enseñe.
14. Evita tanto el resumen pobre como la fragmentación artificial. No uses una cuota fija ni un rango obligatorio de essential: una lección densa puede tener más conceptos y una lección breve puede tener menos. No fusiones objetivos independientes para alcanzar una cantidad redonda.
15. Los títulos de grupo no son conocimientos nuevos ni tarjetas SRS.
16. Devuelve exclusivamente JSON válido según el esquema.`;

export function parseStudyLearningDesignAIResponse(rawResponse: string): StudyLearningDesignAIResponse {
  let cleaned = rawResponse.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const firstObject = cleaned.indexOf("{");
  const lastObject = cleaned.lastIndexOf("}");
  if (firstObject >= 0 && lastObject > firstObject) {
    cleaned = cleaned.slice(firstObject, lastObject + 1);
  }
  return JSON.parse(cleaned) as StudyLearningDesignAIResponse;
}

function stableGroupId(title: string, order: number): string {
  const normalized = title.trim().toLowerCase().replace(/\s+/g, " ");
  const hash = crypto.createHash("sha256").update(`${order}|${normalized}`).digest("hex").slice(0, 10);
  return `learning-group-${hash}`;
}

function validateAliasArray(value: unknown, label: string, knownAliases: Set<string>, errors: string[]): string[] {
  if (!Array.isArray(value)) {
    errors.push(`${label} debe ser un arreglo.`);
    return [];
  }
  const seen = new Set<string>();
  const valid: string[] = [];
  value.forEach((alias, index) => {
    if (typeof alias !== "string" || !knownAliases.has(alias)) {
      errors.push(`${label}[${index}] contiene un alias desconocido.`);
      return;
    }
    if (seen.has(alias)) {
      errors.push(`${label} repite el alias ${alias}.`);
      return;
    }
    seen.add(alias);
    valid.push(alias);
  });
  return valid;
}

function normalizeLearningTitle(value: string): string {
  return value
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[«»“”\"']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isBriefStructureField(item: KnowledgeItem): boolean {
  const title = normalizeLearningTitle(item.title);
  if (title === "plantilla de brief") return true;
  if (/^campo del (cliente|producto)$/.test(title)) return true;
  return new Set([
    "contexto y antecedentes",
    "antecedentes del cliente y del mercado",
    "resumen general del brief",
    "requerimientos del proyecto",
    "objetivos comerciales en el brief",
    "presupuesto de campana",
    "fecha de entrega y cronograma",
    "estrategia previa",
    "entregables y formatos"
  ]).has(title);
}

/**
 * Evita que una plantilla se convierta en una lista de objetivos solo porque
 * cada campo tiene una explicación. No impone una cuota: solo mueve campos
 * estructurales claramente identificables bajo el documento que los contiene.
 */
export function normalizeStructuredDocumentLearningDesign(
  response: StudyLearningDesignAIResponse,
  knowledgeItems: KnowledgeItem[],
  aliasToKnowledgeItemId: Record<string, string>
): StudyLearningDesignAIResponse {
  const idToAlias = new Map(Object.entries(aliasToKnowledgeItemId).map(([alias, id]) => [id, alias]));
  const itemByAlias = new Map(
    knowledgeItems
      .map(item => [idToAlias.get(item.id), item] as const)
      .filter((entry): entry is [string, KnowledgeItem] => Boolean(entry[0]))
  );
  const briefAnchor = Array.from(itemByAlias.entries()).find(([, item]) =>
    normalizeLearningTitle(item.title) === "brief creativo" &&
    item.type !== "example" &&
    item.type !== "case_study"
  )?.[0];

  if (!briefAnchor || !response.essentialAliases.includes(briefAnchor)) return response;

  const fieldsToMove = new Set(
    response.essentialAliases.filter(alias => {
      const item = itemByAlias.get(alias);
      return Boolean(item && alias !== briefAnchor && isBriefStructureField(item));
    })
  );
  if (fieldsToMove.size === 0) return response;

  const unique = (aliases: string[]) => Array.from(new Set(aliases));
  const groups = response.groups.map(group => ({
    ...group,
    essentialAliases: group.essentialAliases.filter(alias => !fieldsToMove.has(alias)),
    componentAliases: group.componentAliases.filter(alias => !fieldsToMove.has(alias)),
    supportAliases: [...group.supportAliases]
  }));
  let anchorGroup = groups.find(group =>
    group.essentialAliases.includes(briefAnchor) ||
    group.componentAliases.includes(briefAnchor) ||
    group.supportAliases.includes(briefAnchor)
  );
  if (!anchorGroup) {
    anchorGroup = {
      title: "Brief creativo",
      summary: "Idea principal y estructura del brief publicitario.",
      essentialAliases: [briefAnchor],
      componentAliases: [],
      supportAliases: []
    };
    groups.push(anchorGroup);
  }
  anchorGroup.componentAliases = unique([...anchorGroup.componentAliases, ...fieldsToMove]);

  const targetMappings = response.targetMappings.map(mapping => {
    if (!fieldsToMove.has(mapping.alias)) return { ...mapping, targetAliases: [...mapping.targetAliases] };
    return { ...mapping, targetAliases: [briefAnchor] };
  });
  const mappedAliases = new Set(targetMappings.map(mapping => mapping.alias));
  fieldsToMove.forEach(alias => {
    if (!mappedAliases.has(alias)) targetMappings.push({ alias, targetAliases: [briefAnchor] });
  });

  return {
    ...response,
    essentialAliases: response.essentialAliases.filter(alias => !fieldsToMove.has(alias)),
    componentAliases: unique([...response.componentAliases, ...fieldsToMove]),
    supportAliases: [...response.supportAliases],
    targetMappings,
    groups
  };
}

export function validateAndTranslateStudyLearningDesign(
  response: StudyLearningDesignAIResponse,
  knowledgeItems: KnowledgeItem[],
  aliasToKnowledgeItemId: Record<string, string>
): { design?: ValidatedStudyLearningDesign; errors: string[] } {
  const errors: string[] = [];
  if (!response || typeof response !== "object") {
    return { errors: ["La organización pedagógica no es un objeto válido."] };
  }

  const knownAliases = new Set(Object.keys(aliasToKnowledgeItemId));
  response = normalizeStructuredDocumentLearningDesign(response, knowledgeItems, aliasToKnowledgeItemId);
  const itemById = new Map(knowledgeItems.map(item => [item.id, item]));
  const essentialAliases = validateAliasArray(response.essentialAliases, "essentialAliases", knownAliases, errors);
  const componentAliases = validateAliasArray(response.componentAliases, "componentAliases", knownAliases, errors);
  const supportAliases = validateAliasArray(response.supportAliases, "supportAliases", knownAliases, errors);
  const roleLists: Array<[StudyLearningRole, string[]]> = [
    ["essential", essentialAliases],
    ["component", componentAliases],
    ["support", supportAliases]
  ];
  const roleByAlias = new Map<string, StudyLearningRole>();

  roleLists.forEach(([role, aliases]) => {
    aliases.forEach(alias => {
      const previous = roleByAlias.get(alias);
      if (previous) errors.push(`${alias} aparece como ${previous} y ${role}.`);
      else roleByAlias.set(alias, role);
    });
  });

  knownAliases.forEach(alias => {
    if (!roleByAlias.has(alias)) errors.push(`${alias} no recibió ningún rol educativo.`);
  });
  if (essentialAliases.length === 0) errors.push("La lección debe conservar al menos un conocimiento essential.");

  for (const alias of knownAliases) {
    const item = itemById.get(aliasToKnowledgeItemId[alias]);
    const role = roleByAlias.get(alias);
    if (!item || !role) continue;
    if (isSupportKnowledgeType(item.type) && role !== "support") {
      errors.push(`${alias} (${item.title}) es ${item.type} y debe ser support.`);
    }
  }

  const essentialSet = new Set(essentialAliases);
  const targetsByAlias = new Map<string, string[]>();
  if (!Array.isArray(response.targetMappings)) {
    errors.push("targetMappings debe ser un arreglo.");
  } else {
    response.targetMappings.forEach((mapping, index) => {
      if (!mapping || typeof mapping.alias !== "string" || !knownAliases.has(mapping.alias)) {
        errors.push(`targetMappings[${index}] contiene un alias desconocido.`);
        return;
      }
      if (roleByAlias.get(mapping.alias) === "essential") {
        errors.push(`targetMappings[${index}] no puede usar un essential como elemento dependiente.`);
        return;
      }
      if (targetsByAlias.has(mapping.alias)) {
        errors.push(`targetMappings repite ${mapping.alias}.`);
        return;
      }
      const targets = validateAliasArray(
        mapping.targetAliases,
        `targetMappings[${index}].targetAliases`,
        knownAliases,
        errors
      ).filter(alias => {
        if (!essentialSet.has(alias)) {
          errors.push(`${mapping.alias} apunta a ${alias}, que no es essential.`);
          return false;
        }
        return true;
      });
      targetsByAlias.set(mapping.alias, targets);
    });
  }

  componentAliases.forEach(alias => {
    if ((targetsByAlias.get(alias) || []).length === 0) {
      errors.push(`${alias} es component y necesita al menos un essential objetivo.`);
    }
  });

  const groupByAlias = new Map<string, StudyLearningGroupAssignment>();
  if (!Array.isArray(response.groups) || response.groups.length === 0) {
    errors.push("groups debe contener al menos una agrupación pedagógica.");
  } else {
    response.groups.forEach((group, index) => {
      if (!group || typeof group.title !== "string" || !group.title.trim()) {
        errors.push(`groups[${index}].title es obligatorio.`);
        return;
      }
      if (typeof group.summary !== "string" || !group.summary.trim()) {
        errors.push(`groups[${index}].summary es obligatorio.`);
        return;
      }
      const groupAliases = [
        ...validateAliasArray(group.essentialAliases, `groups[${index}].essentialAliases`, knownAliases, errors),
        ...validateAliasArray(group.componentAliases, `groups[${index}].componentAliases`, knownAliases, errors),
        ...validateAliasArray(group.supportAliases, `groups[${index}].supportAliases`, knownAliases, errors)
      ];
      if (groupAliases.length === 0) {
        errors.push(`groups[${index}] no contiene conocimientos.`);
      }
      const assignment: StudyLearningGroupAssignment = {
        id: stableGroupId(group.title, index),
        title: group.title.trim(),
        summary: group.summary.trim(),
        order: index
      };
      groupAliases.forEach(alias => {
        if (groupByAlias.has(alias)) errors.push(`${alias} aparece en más de un grupo.`);
        else groupByAlias.set(alias, assignment);
      });
    });
  }
  knownAliases.forEach(alias => {
    if (!groupByAlias.has(alias)) errors.push(`${alias} no pertenece a ningún grupo.`);
  });

  if (errors.length > 0) return { errors };

  const roleByKnowledgeItemId: Record<string, StudyLearningRole> = {};
  const masteryTargetsByKnowledgeItemId: Record<string, string[]> = {};
  const groupByKnowledgeItemId: Record<string, StudyLearningGroupAssignment> = {};
  for (const alias of knownAliases) {
    const id = aliasToKnowledgeItemId[alias];
    roleByKnowledgeItemId[id] = roleByAlias.get(alias)!;
    masteryTargetsByKnowledgeItemId[id] = (targetsByAlias.get(alias) || [])
      .map(targetAlias => aliasToKnowledgeItemId[targetAlias]);
    groupByKnowledgeItemId[id] = groupByAlias.get(alias)!;
  }

  return {
    errors: [],
    design: {
      roleByKnowledgeItemId,
      masteryTargetsByKnowledgeItemId,
      groupByKnowledgeItemId,
      essentialKnowledgeItemIds: essentialAliases.map(alias => aliasToKnowledgeItemId[alias]),
      componentKnowledgeItemIds: componentAliases.map(alias => aliasToKnowledgeItemId[alias]),
      supportKnowledgeItemIds: supportAliases.map(alias => aliasToKnowledgeItemId[alias])
    }
  };
}

export function buildStudyLearningDesignPrompt(
  knowledgeItems: KnowledgeItem[],
  reverseAliases: Record<string, string>,
  existingSupportTargets: Map<string, string[]>
): string {
  const formatted = knowledgeItems.map(item => {
    const alias = reverseAliases[item.id];
    const targetAliases = (existingSupportTargets.get(item.id) || [])
      .map(id => reverseAliases[id])
      .filter(Boolean);
    return `Alias: ${alias}
Tipo: ${item.type}
Título: ${item.title}
Explicación: ${item.explanation}
Importancia previa: ${item.importance}
Alcance: ${item.scope || "general"}
Relaciones de apoyo ya validadas: ${targetAliases.length > 0 ? targetAliases.join(", ") : "ninguna"}
---`;
  }).join("\n");

  return `Organiza pedagógicamente el siguiente inventario completo de la lección:

${formatted}

Devuelve exclusivamente el JSON válido sin markdown ni explicaciones adicionales.`;
}

export async function generateStudyLearningDesign(
  provider: AIProvider,
  knowledgeItems: KnowledgeItem[],
  existingSupportTargets: Map<string, string[]>,
  signal?: AbortSignal
): Promise<{ design?: ValidatedStudyLearningDesign; errors: string[] }> {
  const aliasToKnowledgeItemId: Record<string, string> = {};
  const reverseAliases: Record<string, string> = {};
  knowledgeItems.forEach((item, index) => {
    const alias = `K${String(index + 1).padStart(3, "0")}`;
    aliasToKnowledgeItemId[alias] = item.id;
    reverseAliases[item.id] = alias;
  });
  const prompt = buildStudyLearningDesignPrompt(knowledgeItems, reverseAliases, existingSupportTargets);
  let errors: string[] = [];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await provider.analyze(
        prompt + (attempt > 0 ? `\n\nCorrige estos errores del intento anterior:\n${errors.join("\n")}` : ""),
        studyLearningDesignSystemInstruction,
        studyLearningDesignResponseSchema,
        signal
      );
      const parsed = parseStudyLearningDesignAIResponse(raw);
      const validation = validateAndTranslateStudyLearningDesign(
        parsed,
        knowledgeItems,
        aliasToKnowledgeItemId
      );
      if (validation.design) return validation;
      errors = validation.errors;
    } catch (error: any) {
      errors = [error?.message || "No se pudo interpretar la organización pedagógica."];
    }
  }

  return { errors };
}

export function applyLearningDesignToGuideEntry(
  entry: StudyGuideEntry,
  design: ValidatedStudyLearningDesign
): StudyGuideEntry {
  const group = design.groupByKnowledgeItemId[entry.knowledgeItemId];
  const learningRole = design.roleByKnowledgeItemId[entry.knowledgeItemId];
  const designedTargets = design.masteryTargetsByKnowledgeItemId[entry.knowledgeItemId] || [];
  const existingTargets = entry.supportTargetKnowledgeItemIds || [];
  const masteryTargetKnowledgeItemIds = Array.from(new Set([...designedTargets, ...existingTargets])).sort();
  return {
    ...entry,
    learningRole,
    masteryTargetKnowledgeItemIds,
    learningGroupId: group.id,
    learningGroupTitle: group.title,
    learningGroupSummary: group.summary,
    learningGroupOrder: group.order
  };
}

/** Paquetes anteriores a la selección educativa conservan su comportamiento. */
export function isEssentialGuideEntry(entry: StudyGuideEntry): boolean {
  if (entry.learningRole) return entry.learningRole === "essential";
  return entry.isSupport !== true && !isSupportKnowledgeType(entry.type);
}

export function hasExplicitLearningDesign(entries: StudyGuideEntry[]): boolean {
  return entries.some(entry => entry.learningRole !== undefined);
}
