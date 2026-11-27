import assert from "node:assert/strict";
import type {
  CourseKnowledge,
  KnowledgeItem,
  StudyPackageAIResponse
} from "../../src/types";
import {
  MockAIProvider,
  StudyPackageGenerator,
  calculateLessonFingerprint
} from "../study/studyPackageGenerator";
import {
  normalizeStructuredDocumentLearningDesign,
  type StudyLearningDesignAIResponse
} from "../study/studyLearningDesign";
import { filterCourseKnowledgeToEssential } from "../study/learningDesignScope";
import { buildSRSSummary } from "../study/srsDomain";

const items: KnowledgeItem[] = [
  { id: "brief", type: "concept", title: "Brief creativo", explanation: "Define el problema y la dirección estratégica de la campaña.", importance: "critical", scope: "general", sourceRefs: ["f1"] },
  { id: "kpi", type: "technical_term", title: "KPI", explanation: "Mide el resultado esperado dentro del brief creativo.", importance: "critical", scope: "general", sourceRefs: ["f2"] },
  { id: "cta", type: "technical_term", title: "CTA", explanation: "Indica la acción que debe realizar el público objetivo.", importance: "high", scope: "general", sourceRefs: ["f2"] },
  { id: "native", type: "concept", title: "Publicidad nativa", explanation: "Integra el anuncio en el entorno natural del contenido.", importance: "high", scope: "general", sourceRefs: ["f3"] },
  { id: "advertorial", type: "technical_term", title: "Advertorial", explanation: "Presenta publicidad con apariencia editorial.", importance: "medium", scope: "general", sourceRefs: ["f3"] },
  { id: "miracle", type: "example", title: "Miracle-Gro", explanation: "Ejemplifica publicidad integrada en un artículo de jardinería.", importance: "low", scope: "case_specific", sourceRefs: ["f4"], exampleOfKnowledgeItemIds: ["native"] }
];

const learningDesign: StudyLearningDesignAIResponse = {
  essentialAliases: ["K001", "K004"],
  componentAliases: ["K002", "K003", "K005"],
  supportAliases: ["K006"],
  targetMappings: [
    { alias: "K002", targetAliases: ["K001"] },
    { alias: "K003", targetAliases: ["K001"] },
    { alias: "K005", targetAliases: ["K004"] },
    { alias: "K006", targetAliases: ["K004"] }
  ],
  groups: [
    {
      title: "Brief creativo",
      summary: "Estructura estratégica del trabajo publicitario.",
      essentialAliases: ["K001"],
      componentAliases: ["K002", "K003"],
      supportAliases: []
    },
    {
      title: "Formas publicitarias",
      summary: "Formatos que el estudiante debe distinguir.",
      essentialAliases: ["K004"],
      componentAliases: ["K005"],
      supportAliases: ["K006"]
    }
  ]
};

const activities: StudyPackageAIResponse = {
  flashcards: [
    { kind: "flashcard", knowledgeAliases: ["K001"], difficulty: "hard", front: "¿Qué organiza el brief?", back: "El problema y la dirección estratégica." },
    { kind: "flashcard", knowledgeAliases: ["K002"], difficulty: "medium", front: "¿Qué caracteriza la publicidad nativa?", back: "Su integración en el contenido." }
  ],
  quizzes: [],
  matches: [
    { kind: "match", knowledgeAliases: ["K001"], difficulty: "medium", term: "Brief creativo", definition: "Define el problema y la dirección estratégica." },
    { kind: "match", knowledgeAliases: ["K002"], difficulty: "medium", term: "Publicidad nativa", definition: "Integra el anuncio en el entorno natural del contenido." }
  ],
  speedQuestions: [
    { kind: "speed", knowledgeAliases: ["K001"], difficulty: "medium", statement: "El brief define la dirección estratégica.", isTrue: true, explanation: "Es una de sus funciones principales." },
    { kind: "speed", knowledgeAliases: ["K002"], difficulty: "medium", statement: "La publicidad nativa se integra en el entorno natural del contenido.", isTrue: true, explanation: "Su característica principal es integrarse en el contenido." }
  ],
  clozeItems: [
    { kind: "cloze", knowledgeAliases: ["K001"], difficulty: "easy", sentenceWithBlank: "El [BLANK] define el problema y la dirección estratégica.", targetWord: "brief", distractors: ["banner", "público"], fullSentence: "El brief define el problema y la dirección estratégica." },
    { kind: "cloze", knowledgeAliases: ["K002"], difficulty: "easy", sentenceWithBlank: "La publicidad [BLANK] se integra en el entorno natural del contenido.", targetWord: "nativa", distractors: ["intrusiva", "aislada"], fullSentence: "La publicidad nativa se integra en el entorno natural del contenido." }
  ]
};

async function run() {
  const structuredItems: KnowledgeItem[] = [
    { id: "brief-core", type: "concept", title: "Brief creativo", explanation: "Documento que define el problema publicitario.", importance: "critical", scope: "general", sourceRefs: ["s1"] },
    { id: "brief-client", type: "subconcept", title: "Campo del cliente", explanation: "Identifica quién encarga la campaña.", importance: "high", scope: "general", sourceRefs: ["s2"] },
    { id: "brief-budget", type: "subconcept", title: "Presupuesto de campaña", explanation: "Indica los recursos económicos disponibles.", importance: "medium", scope: "general", sourceRefs: ["s3"] },
    { id: "audience", type: "concept", title: "Público objetivo", explanation: "Grupo al que se dirige el mensaje.", importance: "high", scope: "general", sourceRefs: ["s4"] }
  ];
  const structuredResponse: StudyLearningDesignAIResponse = {
    essentialAliases: ["K001", "K002", "K003", "K004"],
    componentAliases: [],
    supportAliases: [],
    targetMappings: [],
    groups: [{
      title: "Brief creativo",
      summary: "Problema y estructura de la campaña.",
      essentialAliases: ["K001", "K002", "K003", "K004"],
      componentAliases: [],
      supportAliases: []
    }]
  };
  const normalizedStructured = normalizeStructuredDocumentLearningDesign(
    structuredResponse,
    structuredItems,
    { K001: "brief-core", K002: "brief-client", K003: "brief-budget", K004: "audience" }
  );
  assert.deepEqual(normalizedStructured.essentialAliases, ["K001", "K004"]);
  assert.deepEqual(normalizedStructured.componentAliases.sort(), ["K002", "K003"]);
  assert.deepEqual(normalizedStructured.targetMappings, [
    { alias: "K002", targetAliases: ["K001"] },
    { alias: "K003", targetAliases: ["K001"] }
  ]);

  const provider = new MockAIProvider(activities, learningDesign);
  const generator = new StudyPackageGenerator(provider, "mock-model");
  const fingerprint = calculateLessonFingerprint(items, [], [], "2.0.0-essential-learning-design");
  const studyPackage = await generator.generate(
    "course-1",
    "lesson-1",
    items,
    [],
    [],
    fingerprint
  );

  assert.equal(studyPackage.status, "ready");
  assert.deepEqual(studyPackage.coverage.totalKnowledgeItemIds.sort(), ["brief", "native"]);
  assert.equal(studyPackage.guideEntries.length, items.length, "La información completa debe permanecer en la guía persistida.");
  assert.equal(studyPackage.guideEntries.find(entry => entry.knowledgeItemId === "kpi")?.learningRole, "component");
  assert.deepEqual(
    studyPackage.guideEntries.find(entry => entry.knowledgeItemId === "kpi")?.masteryTargetKnowledgeItemIds,
    ["brief"]
  );
  assert.ok(studyPackage.activities.every(activity =>
    activity.knowledgeItemIds.every(id => id === "brief" || id === "native")
  ));

  const courseKnowledge: CourseKnowledge = {
    courseId: "course-1",
    updatedAt: new Date().toISOString(),
    items: items.map(item => ({
      id: `course-${item.id}`,
      courseId: "course-1",
      type: item.type,
      title: item.title,
      explanation: item.explanation,
      importance: item.importance,
      scope: item.scope || "general",
      evidence: [{ lessonId: "lesson-1", lessonKnowledgeItemId: item.id, sourceRefs: item.sourceRefs || [] }]
    }))
  };
  const essentialCourseKnowledge = filterCourseKnowledgeToEssential(courseKnowledge, [studyPackage]);
  assert.deepEqual(
    essentialCourseKnowledge.items.map(item => item.title).sort(),
    ["Brief creativo", "Publicidad nativa"]
  );

  const lesson2Package = {
    ...studyPackage,
    id: "package-lesson-2",
    lessonId: "lesson-2",
    guideEntries: [{
      ...studyPackage.guideEntries[0],
      knowledgeItemId: "shared-detail",
      learningRole: "component" as const,
      masteryTargetKnowledgeItemIds: ["lesson-2-core"]
    }]
  };
  const sharedCourseKnowledge: CourseKnowledge = {
    ...courseKnowledge,
    items: [{
      ...courseKnowledge.items[0],
      evidence: [
        ...courseKnowledge.items[0].evidence,
        { lessonId: "lesson-2", lessonKnowledgeItemId: "shared-detail", sourceRefs: ["f-shared"] }
      ]
    }]
  };
  assert.equal(
    filterCourseKnowledgeToEssential(sharedCourseKnowledge, [studyPackage, lesson2Package]).items.length,
    1,
    "Un concepto compartido sigue existiendo globalmente si es esencial en al menos una lección."
  );
  assert.equal(
    filterCourseKnowledgeToEssential(
      sharedCourseKnowledge,
      [studyPackage, lesson2Package],
      new Set(["lesson-2"])
    ).items.length,
    0,
    "El concepto compartido no debe entrar al SRS de una lección donde solo es componente."
  );

  const summary = buildSRSSummary("course-1", "default-profile", [], essentialCourseKnowledge, new Date("2026-08-23T00:00:00.000Z"));
  assert.equal(summary.items.length, 2, "SRS solo debe crear pendientes para conceptos esenciales.");
  assert.equal(summary.dueCount, 2);

  console.log("OK: selección educativa, actividades y SRS usan solo conceptos esenciales sin perder componentes.");
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
