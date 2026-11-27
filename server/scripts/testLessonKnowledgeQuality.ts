import assert from "node:assert/strict";
import {
  analyzeLesson,
  lessonAnalysisSystemInstruction,
  segmentText,
  validateAnalysis,
  type AIProvider
} from "../knowledge/lessonAnalyzer";
import {
  assignStableKnowledgeItemIds,
  buildFragmentBatches,
  mergeExactKnowledgeItems,
  normalizeForCoverage,
  validateBatchCoverage
} from "../knowledge/lessonDocumentPipeline";
import {
  applyKnowledgeConsolidation,
  type KnowledgeConsolidationResult
} from "../knowledge/lessonKnowledgeConsolidation";
import { lessonOmissionAuditSystemInstruction } from "../knowledge/lessonOmissionAudit";
import type { KnowledgeItem } from "../../src/types";

function ok(message: string): void {
  console.log(`[PASS] ${message}`);
}

class QualityPipelineMockProvider implements AIProvider {
  extractionCalls = 0;
  consolidationCalls = 0;
  auditCalls = 0;
  private omissionReturned = false;

  async analyze(textContent: string, systemInstruction: string): Promise<string> {
    if (systemInstruction.includes("auditor estricto de duplicados semánticos")) {
      this.consolidationCalls += 1;
      const jsonStart = textContent.indexOf("{");
      const payload = JSON.parse(textContent.slice(jsonStart));
      const shared = payload.knowledgeItems.filter((item: any) =>
        String(item.title).toLowerCase().includes("compartido")
      );
      return JSON.stringify({
        duplicateGroups: shared.length >= 2
          ? [{ canonicalAlias: shared[0].alias, duplicateAliases: [shared[1].alias] }]
          : []
      });
    }

    if (systemInstruction.includes("auditor independiente de cobertura pedagógica")) {
      this.auditCalls += 1;
      const jsonStart = textContent.indexOf("{");
      const payload = JSON.parse(textContent.slice(jsonStart));
      const exceptionFragment = payload.sourceFragments.find((fragment: any) =>
        String(fragment.text).includes("EXCEPCIÓN ESPECIAL")
      );
      if (exceptionFragment && !this.omissionReturned) {
        this.omissionReturned = true;
        return JSON.stringify({
          omissions: [{
            type: "rule",
            title: "Excepción especial",
            explanation: "La excepción especial modifica la regla cuando aparece la condición indicada en el documento.",
            importance: "high",
            sourceRefs: [exceptionFragment.id],
            scope: "general"
          }],
          supportedKnowledgeItemIds: payload.knowledgeItemsToGround.map((item: any) => item.id),
          unsupportedKnowledgeItemIds: []
        });
      }
      return JSON.stringify({
        omissions: [],
        supportedKnowledgeItemIds: payload.knowledgeItemsToGround.map((item: any) => item.id),
        unsupportedKnowledgeItemIds: []
      });
    }

    this.extractionCalls += 1;
    const fragmentIds = Array.from(textContent.matchAll(/\[FRAGMENT_ID: ([^\]]+)\]/g), match => match[1]);
    const firstRef = fragmentIds[0];
    const lastRef = fragmentIds[fragmentIds.length - 1];
    const sharedTitle = this.extractionCalls === 1
      ? "Principio compartido"
      : "Principio central compartido";
    const sharedExplanation = this.extractionCalls === 1
      ? "El principio compartido organiza la comprensión de todas las partes relevantes del documento."
      : "Un principio compartido organiza la comprensión de todas las partes relevantes del documento.";

    return JSON.stringify({
      title: "Documento denso de prueba",
      subject: "Calidad documental",
      summary: "Documento de prueba para comprobar cobertura completa y conocimientos atómicos.",
      knowledgeItems: [
        {
          id: "k1",
          type: "principle",
          title: sharedTitle,
          explanation: sharedExplanation,
          importance: "critical",
          sourceRefs: [firstRef],
          scope: "general"
        },
        {
          id: "k2",
          type: "concept",
          title: `Concepto específico ${this.extractionCalls}`,
          explanation: `Este concepto conserva el contenido particular recuperado durante el grupo número ${this.extractionCalls}.`,
          importance: "medium",
          sourceRefs: [lastRef],
          scope: "general"
        }
      ]
    });
  }
}

async function main(): Promise<void> {
  assert.match(lessonAnalysisSystemInstruction, /dobles significados/);
  assert.match(lessonOmissionAuditSystemInstruction, /dobles significados/);
  ok("La extracción y la auditoría revisan distinciones lingüísticas con valor educativo.");

  const longParagraph = Array.from(
    { length: 420 },
    (_, index) => `La idea ${index + 1} conserva información pedagógica verificable.`
  ).join(" ");
  const source = [
    "TÍTULO PRINCIPAL\n- Primer componente\n- Segundo componente",
    longParagraph,
    "REGLA GENERAL. EXCEPCIÓN ESPECIAL cuando se cumple la condición documentada.",
    "CASO FINAL con aplicación concreta del principio compartido."
  ].join("\n\n");

  const fragments = segmentText("material-test", "lesson-test", source);
  assert.ok(fragments.length > 4, "El bloque extenso debe dividirse en fragmentos seguros.");
  assert.equal(
    normalizeForCoverage(fragments.map(fragment => fragment.text).join(" ")),
    normalizeForCoverage(source),
    "La segmentación no debe perder contenido."
  );
  assert.deepEqual(fragments.map(fragment => fragment.order), fragments.map((_, index) => index + 1));
  ok("La segmentación conserva todo el TXT y mantiene el orden.");

  const batches = buildFragmentBatches(fragments, { maxCharacters: 3_500, overlapFragments: 1 });
  assert.ok(batches.length > 1, "El documento denso debe producir más de un grupo.");
  assert.deepEqual(validateBatchCoverage(fragments, batches), []);
  ok("La agrupación cubre todos los fragmentos y admite contexto solapado.");

  const duplicateItems: KnowledgeItem[] = [
    {
      id: "a",
      type: "concept",
      title: "Conexión emocional",
      explanation: "Las historias facilitan una conexión emocional duradera.",
      importance: "high",
      sourceRefs: [fragments[0].id],
      scope: "general"
    },
    {
      id: "b",
      type: "concept",
      title: "Conexión emocional",
      explanation: "Las historias facilitan una conexión emocional duradera.",
      importance: "high",
      sourceRefs: [fragments[1].id],
      scope: "general"
    }
  ];
  const merged = mergeExactKnowledgeItems(duplicateItems, fragments.map(fragment => fragment.id));
  assert.equal(merged.length, 1);
  assert.equal(merged[0].sourceRefs?.length, 2);
  const stableA = assignStableKnowledgeItemIds("lesson-test", merged, fragments.map(fragment => fragment.id));
  const stableB = assignStableKnowledgeItemIds("lesson-test", merged, fragments.map(fragment => fragment.id));
  assert.deepEqual(stableA, stableB);
  ok("Los duplicados exactos se unen y los IDs finales son estables.");

  const nearDuplicates: KnowledgeItem[] = [
    {
      id: "near-a",
      type: "subconcept",
      title: "Publicidad informativa (Infomerciales)",
      explanation: "La publicidad informativa presenta las características principales del producto.",
      importance: "medium",
      sourceRefs: [fragments[0].id],
      scope: "general"
    },
    {
      id: "near-b",
      type: "concept",
      title: "Publicidad informativa",
      explanation: "La publicidad informativa presenta características y testimonios sin crear una conexión emocional profunda.",
      importance: "high",
      sourceRefs: [fragments[0].id, fragments[1].id],
      scope: "general"
    }
  ];
  const nearMerged = mergeExactKnowledgeItems(nearDuplicates, fragments.map(fragment => fragment.id));
  assert.equal(nearMerged.length, 1);
  assert.equal(nearMerged[0].importance, "high");
  assert.equal(nearMerged[0].sourceRefs?.length, 2);
  ok("Los títulos casi idénticos con la misma evidencia se consolidan sin perder la versión más completa.");

  const semanticDuplicates: KnowledgeItem[] = [
    {
      id: "semantic-a",
      type: "subconcept",
      title: "Componente del brief: Público objetivo",
      explanation: "Define a quién se dirige la campaña.",
      importance: "medium",
      sourceRefs: [fragments[0].id],
      scope: "general"
    },
    {
      id: "semantic-b",
      type: "concept",
      title: "Público objetivo",
      explanation: "Define con precisión a quién se dirige la campaña para orientar el mensaje y las decisiones creativas.",
      importance: "critical",
      sourceRefs: [fragments[1].id],
      scope: "general"
    }
  ];
  const semanticResult: KnowledgeConsolidationResult = {
    duplicateGroups: [{ canonicalAlias: "K001", duplicateAliases: ["K002"] }]
  };
  const semanticMerged = applyKnowledgeConsolidation(
    semanticDuplicates,
    semanticResult,
    new Map([["K001", "semantic-a"], ["K002", "semantic-b"]]),
    fragments.map(fragment => fragment.id)
  );
  assert.equal(semanticMerged.length, 1);
  assert.equal(semanticMerged[0].importance, "critical");
  assert.equal(semanticMerged[0].type, "concept");
  assert.equal(semanticMerged[0].explanation, semanticDuplicates[1].explanation);
  assert.equal(semanticMerged[0].sourceRefs?.length, 2);
  ok("La consolidación semántica conserva la explicación más completa y la mayor importancia.");

  const invalidErrors = validateAnalysis({
    title: "Título válido",
    subject: "Materia válida",
    summary: "Resumen suficientemente largo para esta validación.",
    knowledgeItems: [{
      id: "k1",
      type: "concept",
      title: "Referencia inventada",
      explanation: "Esta afirmación contiene una referencia que no pertenece al documento original.",
      importance: "high",
      sourceRefs: ["F999"],
      scope: "general"
    }]
  }, ["F001"]);
  assert.ok(invalidErrors.some(error => error.includes("inventada")));
  ok("Las referencias inventadas son rechazadas.");

  const provider = new QualityPipelineMockProvider();
  const result = await analyzeLesson({
    lessonId: "lesson-test",
    fileName: "documento-denso.txt",
    textContent: source,
    validFragmentIds: fragments.map(fragment => fragment.id),
    sourceMaterials: [{ materialId: "material-test", fileName: "documento-denso.txt" }],
    sourceFragments: fragments
  }, provider);

  assert.ok(provider.extractionCalls > 1, "El motor debe leer documentos densos por grupos.");
  assert.equal(provider.consolidationCalls, 1, "El motor debe consolidar duplicados semánticos entre grupos.");
  assert.ok(provider.auditCalls > 1, "La auditoría debe revisar documentos densos por grupos.");
  assert.equal(result.knowledgeItems.filter(item => item.title.toLowerCase().includes("compartido")).length, 1);
  assert.ok(result.knowledgeItems.some(item => item.title === "Excepción especial"));
  assert.ok(result.knowledgeItems.every(item => item.id.startsWith("item-")));
  assert.ok(result.knowledgeItems.every(item => (item.sourceRefs || []).every(ref => fragments.some(fragment => fragment.id === ref))));
  assert.deepEqual(validateAnalysis(result, fragments.map(fragment => fragment.id)), []);
  ok("La extracción por grupos, consolidación, auditoría y traducción de referencias funcionan juntas.");

  console.log("\nTodas las pruebas del motor documental pasaron.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
