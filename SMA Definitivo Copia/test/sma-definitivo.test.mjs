import assert from "node:assert/strict";
import { test } from "node:test";
import { join, resolve } from "node:path";
import { acceptQuestionCandidates } from "../src/question-gate.mjs";
import { buildQuestionSet } from "../src/question-authoring.mjs";
import { makeQuestionBlueprint } from "../src/question-blueprint.mjs";
import { presentQuestion } from "../src/question-presentation.mjs";
import { createCoverageState, evaluateAnswer, isCoverageComplete } from "../src/adaptive-engine.mjs";
import { createExamHistory, recordExam } from "../src/exam-history.mjs";
import { buildFollowUpQuestionSet } from "../src/follow-up-authoring.mjs";
import { planFirstExam, planNextExam } from "../src/exam-planner.mjs";
import { closeExam, currentQuestion, startExam, submitCurrentAnswer } from "../src/exam-session.mjs";
import { createSmaWebServer } from "../src/web-server.mjs";
import { assertExpectedLessonFiles, discoverLessons } from "../src/source-loader.mjs";
import { demoCourses } from "../demo/courses.mjs";

const repositoryRoot = resolve(import.meta.dirname, "..", "..");
const sourcesRoot = join(repositoryRoot, "Recursos para Codex");

test("descubre las 10 lecciones reales sin depender del SMA antiguo", async () => {
  let total = 0;
  for (const course of demoCourses) {
    const lessons = await discoverLessons(join(sourcesRoot, course.folder));
    assertExpectedLessonFiles(lessons, course.lessons.map((lesson) => lesson.fileName));
    total += lessons.length;
  }
  assert.equal(total, 10);
});

test("las preguntas de prueba pasan las puertas de calidad", () => {
  const counts = [];
  for (const course of demoCourses) {
    const result = { accepted: course.questions.filter((question) => acceptQuestionCandidates([question], {
      lessonIds: course.lessons.map((lesson) => lesson.id),
      coverageItemIds: course.coverageItems.map((item) => item.id),
      coverageBridgeIds: course.bridges.map((bridge) => bridge.id)
    }).accepted.length === 1) };
    counts.push(result.accepted.length);
  }
  assert.deepEqual(counts, [5, 5, 5]);
});

test("el plan previo asigna objetivos concretos y conserva una integración final", () => {
  for (const course of demoCourses) {
    const blueprint = makeQuestionBlueprint({ course });
    const targetItems = new Set(blueprint.slots.flatMap((slot) => slot.itemIds));
    const targetBridges = new Set(blueprint.slots.flatMap((slot) => slot.bridgeIds));
    assert.deepEqual([...targetItems].sort(), course.coverageItems.map((item) => item.id).sort());
    assert.deepEqual([...targetBridges].sort(), course.bridges.map((bridge) => bridge.id).sort());
    assert.equal(blueprint.slots.at(-1).role, "integration");
    assert.ok(blueprint.slots.slice(0, -1).every((slot) => slot.itemIds.length <= 2 && slot.bridgeIds.length <= 1));
  }
});

test("toda pregunta visible identifica curso y lección", () => {
  for (const course of demoCourses) {
    for (const question of course.questions) {
      const visible = presentQuestion({ course, question });
      assert.match(visible.courseLabel, /^Curso: /);
      assert.match(visible.lessonLabel, /^(Lección|Lecciones): /);
      assert.ok(visible.prompt.trim());
    }
  }
  const storytelling = demoCourses.find((item) => item.id === "storytelling");
  const first = presentQuestion({ course: storytelling, question: storytelling.questions[0] });
  assert.equal(first.courseLabel, "Curso: Storytelling");
  assert.equal(first.lessonLabel, "Lección: Big Data vs Big Stories");
});

test("el autor separa la planificación de cobertura de la aceptación de candidatas", async () => {
  const course = demoCourses.find((item) => item.id === "publicidad");
  const result = await buildQuestionSet({
    course,
    candidateProvider: async ({ round }) => round === 1 ? course.questions : []
  });
  assert.equal(result.covered, true);
  assert.equal(result.accepted.length, 5);
  assert.deepEqual(result.remaining, { itemIds: [], bridgeIds: [] });
});

test("el motor completa sus metadatos y no reintenta una generación fallida por defecto", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const source = course.questions[0];
  const { id, format, newScenario, scenarioKey, sourceLessonIds, criteria, role, ...content } = source;
  let calls = 0;
  const result = await buildQuestionSet({
    course,
    candidateProvider: async () => {
      calls += 1;
      return [content];
    }
  });
  assert.equal(calls, 1);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].role, "targeted");
  assert.deepEqual(result.accepted[0].sourceLessonIds, [course.lessons[0].id]);
  assert.ok(result.accepted[0].id);
  assert.ok(result.accepted[0].scenarioKey);
});

test("vincula cada candidata al espacio que declara, aunque llegue en otro orden", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const blueprint = makeQuestionBlueprint({ course });
  const candidates = blueprint.slots.map((slot, index) => ({
    ...course.questions[index],
    slotId: slot.slotId
  })).reverse();
  const result = await buildQuestionSet({
    course,
    requireIntegration: true,
    candidateProvider: async () => candidates
  });
  assert.equal(result.covered, true);
  assert.equal(result.accepted.length, 5);
  assert.equal(result.accepted.find((question) => question.role === "integration")?.slotId, blueprint.slots.at(-1).slotId);
});

test("el examen API exige una integración válida antes de abrirse", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const result = await buildQuestionSet({
    course,
    requireIntegration: true,
    candidateProvider: async () => course.questions.filter((question) => question.role !== "integration")
  });
  assert.equal(result.covered, false);
  assert.equal(result.diagnostics[0].missingRequiredIntegration, true);
});

test("el examen inicial no abre si falta una pregunta prevista", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const blueprint = makeQuestionBlueprint({ course });
  const candidates = blueprint.slots
    .map((slot, index) => ({ ...course.questions[index], slotId: slot.slotId }))
    .filter((_, index) => index !== 0);
  const result = await buildQuestionSet({
    course,
    requireIntegration: true,
    requireAllSlots: true,
    candidateProvider: async () => candidates
  });
  assert.equal(result.covered, false);
  assert.equal(result.missingRequiredSlots.length, 1);
});

test("el examen inicial conserva las válidas y repone solo el espacio rechazado", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const blueprint = makeQuestionBlueprint({ course });
  const replacement = {
    ...course.questions[0],
    id: "storytelling-reemplazo-slot-1",
    scenarioKey: "mercado-nocturno-reemplazo",
    prompt: "En un mercado nocturno, la organización solo muestra el dato de que perdió el 15% de sus visitantes y nadie decide actuar. ¿Cómo convertirías ese dato en un relato breve que explique la situación y motive una acción concreta?"
  };
  const requests = [];
  const result = await buildQuestionSet({
    course,
    maxRounds: 2,
    requireIntegration: true,
    requireAllSlots: true,
    candidateProvider: async ({ round, blueprint: requestedBlueprint }) => {
      requests.push(requestedBlueprint);
      return round === 1
        ? blueprint.slots.map((slot, index) => ({ ...course.questions[index], slotId: slot.slotId })).filter((_, index) => index !== 0)
        : [{ ...replacement, slotId: blueprint.slots[0].slotId }];
    }
  });
  assert.equal(requests.length, 2);
  assert.equal(requests[0].slots.length, 5);
  assert.equal(requests[1].slots.length, 1);
  assert.equal(requests[1].slots[0].slotId, blueprint.slots[0].slotId);
  assert.equal(result.accepted.length, 5);
  assert.equal(result.covered, true);
  assert.equal(result.accepted.filter((question) => question.id === replacement.id).length, 1);
});

test("el diagnóstico conserva el motivo exacto de cada rechazo estructural", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const result = await buildQuestionSet({
    course,
    candidateProvider: async () => [{ id: "invalida", prompt: "Texto corto." }]
  });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].structuralRejections.length, 1);
  assert.ok(result.diagnostics[0].structuralRejections[0].errors.includes("La pregunta debe tener al menos 200 caracteres."));
});

test("una corrección posterior solo solicita el espacio que quedó pendiente", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const requests = [];
  const repair = {
    ...course.questions[2],
    id: "storytelling-reparacion-promesa",
    scenarioKey: "huerto-comunitario-promesa"
  };
  const result = await buildQuestionSet({
    course,
    maxRounds: 2,
    candidateProvider: async ({ round, blueprint }) => {
      requests.push(blueprint);
      return round === 1 ? course.questions : [repair];
    },
    candidateReviewer: async ({ questions }) => questions.map((question) => ({
      questionId: question.id,
      accepted: !["storytelling-q3", "storytelling-q5"].includes(question.id),
      reason: "Objetivo pendiente para la prueba.",
      checks: { sourceSupported: true, targetMatch: !["storytelling-q3", "storytelling-q5"].includes(question.id), caseCoherent: true, clearTask: true }
    }))
  });
  assert.equal(requests.length, 2);
  assert.equal(requests[0].slots.length, 5);
  assert.equal(requests[1].slots.length, 1);
  assert.deepEqual(requests[1].target.itemIds, ["story-promesa-experiencia"]);
  assert.deepEqual(requests[1].target.bridgeIds, ["story-promesa-a-experiencia"]);
  assert.equal(result.covered, true);
});

test("una candidata sin fuente o sin situación nueva es rechazada", () => {
  const result = acceptQuestionCandidates([
    { id: "mala-1", format: "open", newScenario: false, prompt: "¿Qué recuerdas?", sourceLessonIds: [], criteria: [] }
  ], { lessonIds: ["lesson-1"] });
  assert.equal(result.accepted.length, 0);
  assert.ok(result.rejected[0].errors.length >= 3);
});

test("una candidata corta o sin pregunta visible es rechazada", () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const candidate = {
    ...course.questions[0],
    id: "storytelling-corta",
    scenarioKey: "caso-corto",
    prompt: "Un caso breve sin suficiente contexto."
  };
  const result = acceptQuestionCandidates([candidate], {
    lessonIds: course.lessons.map((lesson) => lesson.id),
    coverageItemIds: course.coverageItems.map((item) => item.id),
    coverageBridgeIds: course.bridges.map((bridge) => bridge.id),
    coverageItems: course.coverageItems,
    coverageBridges: course.bridges
  });
  assert.equal(result.accepted.length, 0);
  assert.ok(result.rejected[0].errors.includes("La pregunta debe tener al menos 200 caracteres."));
  assert.ok(result.rejected[0].errors.includes("Falta una pregunta claramente formulada."));
});

test("el límite de longitud distingue preguntas normales de la integración", () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const normal = { ...course.questions[0], id: "storytelling-normal-larga", scenarioKey: "normal-larga", prompt: `${course.questions[0].prompt} ${"x".repeat(80)}` };
  const integration = { ...course.questions[4], id: "storytelling-integracion-larga", scenarioKey: "integracion-larga", prompt: `${course.questions[4].prompt} ${"x".repeat(150)}` };
  const options = {
    lessonIds: course.lessons.map((lesson) => lesson.id),
    coverageItemIds: course.coverageItems.map((item) => item.id),
    coverageBridgeIds: course.bridges.map((bridge) => bridge.id),
    coverageItems: course.coverageItems,
    coverageBridges: course.bridges
  };
  const normalResult = acceptQuestionCandidates([normal], options);
  const integrationResult = acceptQuestionCandidates([integration], options);
  assert.ok(normalResult.rejected[0].errors.some((error) => error.includes("máximo 300")));
  assert.ok(integrationResult.rejected[0].errors.some((error) => error.includes("máximo 500")));
});

test("el validador semántico puede rechazar una candidata aunque tenga metadatos válidos", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const result = await buildQuestionSet({
    course,
    maxRounds: 1,
    candidateProvider: async () => [course.questions[0]],
    candidateReviewer: async ({ questions }) => questions.map((question) => ({
      questionId: question.id,
      accepted: false,
      reason: "El caso no comprueba el concepto declarado.",
      checks: { sourceSupported: true, targetMatch: false, caseCoherent: true, clearTask: true }
    }))
  });
  assert.equal(result.accepted.length, 0);
  assert.match(result.rejected.at(-1).errors[0], /no comprueba el concepto/);
});

test("una pregunta que pide elegir datos debe proporcionar esos datos", () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const candidate = {
    ...course.followUpQuestions[0],
    id: "storytelling-sin-datos",
    scenarioKey: "biblioteca-sin-datos",
    scenarioFacts: []
  };
  const result = acceptQuestionCandidates([candidate], {
    lessonIds: course.lessons.map((lesson) => lesson.id),
    coverageItemIds: course.coverageItems.map((item) => item.id),
    coverageBridgeIds: course.bridges.map((bridge) => bridge.id)
  });
  assert.equal(result.accepted.length, 0);
  assert.ok(result.rejected[0].errors.includes("La pregunta pide elegir datos, pero no proporciona datos suficientes."));
});

test("la respuesta parcial dirige la siguiente pregunta al vacío pendiente", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const state = createCoverageState(course);
  const question = course.questions.find((item) => item.id === "storytelling-q1");
  const result = await evaluateAnswer({
    course,
    question,
    responseText: "Usaría la cifra y pediría una acción, pero no explicaría qué cambia para una persona.",
    state,
    availableQuestions: course.questions,
    judge: async () => ({
      criteria: [{
        criterionId: "datos-a-relato",
        status: "partial",
        evidence: "Menciona una cifra y una acción, pero no demuestra transformación.",
        evidenceLessonIds: ["story-l1"],
        demonstratedCoverageItemIds: [],
        demonstratedCoverageBridgeIds: []
      }]
    })
  });
  assert.equal(result.verdict, "partial");
  assert.equal(result.nextAction, "targeted_follow_up");
  assert.notEqual(result.nextQuestion?.id, question.id);
  assert.equal(result.state.demonstratedCoverageItemIds.length, 0);
});

test("las fuentes del criterio se conservan aunque el evaluador no las repita", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const state = createCoverageState(course);
  const question = course.questions.find((item) => item.id === "storytelling-q1");
  const result = await evaluateAnswer({
    course,
    question,
    responseText: "Convertiría los datos en una historia breve y pediría una acción.",
    state,
    availableQuestions: course.questions,
    navigation: "exam",
    judge: async () => ({
      criteria: [{
        criterionId: "datos-a-relato",
        status: "partial",
        evidence: "Relaciona los datos con una historia, aunque falta desarrollar el caso.",
        demonstratedCoverageItemIds: [],
        demonstratedCoverageBridgeIds: []
      }]
    })
  });
  assert.equal(result.verdict, "partial");
  assert.equal(result.nextAction, "continue_exam");
  assert.deepEqual(result.judged.criteria[0].evidenceLessonIds, ["story-l1"]);
});

test("un resultado de evaluación con un criterio inexistente sigue siendo rechazado", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const question = course.questions.find((item) => item.id === "storytelling-q1");
  const result = await evaluateAnswer({
    course,
    question,
    responseText: "Respuesta de prueba.",
    state: createCoverageState(course),
    availableQuestions: course.questions,
    judge: async () => ({
      criteria: [{
        criterionId: "criterio-inventado",
        status: "demonstrated",
        evidence: "Evidencia.",
        demonstratedCoverageItemIds: [],
        demonstratedCoverageBridgeIds: []
      }]
    })
  });
  assert.equal(result.verdict, "unclear");
  assert.equal(result.nextAction, "evaluation_error");
  assert.match(result.reason, /exactamente todos los criterios/);
});

test("la respuesta parcialmente correcta conserva la cobertura que sí demostró", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const state = createCoverageState(course);
  const question = course.questions.find((item) => item.role === "integration");
  const result = await evaluateAnswer({
    course,
    question,
    responseText: "Usaría la cifra para introducir el problema, pero todavía no desarrollaría toda la historia.",
    state,
    availableQuestions: course.questions,
    judge: async () => ({
      criteria: [{
        criterionId: "integracion-storytelling",
        status: "partial",
        evidence: "Demuestra el uso de datos, pero deja pendientes la transformación y la práctica.",
        evidenceLessonIds: ["story-l1"],
        demonstratedCoverageItemIds: ["story-datos-relato"],
        demonstratedCoverageBridgeIds: ["story-datos-a-historia"]
      }]
    })
  });
  assert.equal(result.verdict, "partial");
  assert.deepEqual(result.state.demonstratedCoverageItemIds, ["story-datos-relato"]);
  assert.deepEqual(result.state.demonstratedCoverageBridgeIds, ["story-datos-a-historia"]);
  assert.ok(result.state.unresolvedCoverageItemIds.includes("story-estructura-transformacion"));
});

test("el autor rechaza una situación repetida entre rondas", async () => {
  const course = demoCourses.find((item) => item.id === "publicidad");
  const repeated = { ...course.questions[0], id: "publicidad-q1-repetida" };
  const result = await buildQuestionSet({
    course,
    maxRounds: 2,
    candidateProvider: async ({ round }) => round === 1 ? [course.questions[0] ] : [repeated]
  });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.rejected.some((entry) => entry.errors.includes("La situación está repetida entre rondas.")), true);
});

test("la cobertura completa detiene el examen", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const state = createCoverageState(course);
  const question = course.questions.find((item) => item.role === "integration");
  const result = await evaluateAnswer({
    course,
    question,
    responseText: "La historia usa una persona, transformación, promesa, apoyos y una acción final.",
    state,
    availableQuestions: course.questions,
    judge: async () => ({
      criteria: [{
        criterionId: "integracion-storytelling",
        status: "demonstrated",
        evidence: "La respuesta demuestra cada criterio de la integración.",
        evidenceLessonIds: ["story-l1", "story-l2", "story-l3"],
        demonstratedCoverageItemIds: course.coverageItems.map((item) => item.id),
        demonstratedCoverageBridgeIds: course.bridges.map((bridge) => bridge.id)
      }]
    })
  });
  assert.equal(result.verdict, "complete");
  assert.equal(result.nextAction, "complete");
  assert.equal(result.nextQuestion, null);
  assert.equal(isCoverageComplete(result.state), true);
});

test("el examen mantiene su secuencia aunque una respuesta sea parcial", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const plan = planFirstExam({ course });
  const session = startExam({ course, plan });
  const firstQuestion = currentQuestion(session);
  const result = await submitCurrentAnswer(
    session,
    "Usaría el dato, pero todavía no explicaría el cambio para una persona.",
    async () => ({
      criteria: [{
        criterionId: "datos-a-relato",
        status: "partial",
        evidence: "Usa el dato, pero no demuestra todavía la transformación.",
        evidenceLessonIds: ["story-l1"],
        demonstratedCoverageItemIds: [],
        demonstratedCoverageBridgeIds: []
      }]
    })
  );
  assert.equal(firstQuestion.id, "storytelling-q1");
  assert.equal(result.nextAction, "continue_exam");
  assert.equal(result.verdict, "partial");
  assert.equal(result.nextQuestion.id, "storytelling-q2");
  assert.equal(result.session.currentIndex, 1);
});

test("el cierre conserva lo demostrado y prepara un segundo examen nuevo", () => {
  for (const course of demoCourses) {
    const firstPlan = planFirstExam({ course });
    const firstSession = startExam({ course, plan: firstPlan });
    const firstReport = closeExam(firstSession);
    const history = recordExam(createExamHistory(), firstReport);
    const nextPlan = planNextExam({ course, previousReport: firstReport, history });
    assert.equal(nextPlan.examNumber, 2);
    assert.equal(nextPlan.hasQuestions, true);
    assert.ok(nextPlan.questions.every((question) => !firstReport.questionIds.includes(question.id)));
    assert.ok(nextPlan.questions.every((question) => !firstReport.scenarioKeys.includes(question.scenarioKey)));

    const completeReport = {
      ...firstReport,
      demonstratedCoverageItemIds: course.coverageItems.map((item) => item.id),
      demonstratedCoverageBridgeIds: course.bridges.map((bridge) => bridge.id),
      unresolvedCoverageItemIds: [],
      unresolvedCoverageBridgeIds: []
    };
    const noExam = planNextExam({ course, previousReport: completeReport, history });
    assert.equal(noExam.noExamNeeded, true);
    assert.equal(noExam.questions.length, 0);
  }
});

test("el segundo examen parte de la cobertura anterior", () => {
  const course = demoCourses.find((item) => item.id === "publicidad");
  const report = {
    examNumber: 1,
    demonstratedCoverageItemIds: ["pub-forma-medio-idea"],
    demonstratedCoverageBridgeIds: [],
    unresolvedCoverageItemIds: ["pub-brief-publico-mensaje", "pub-responsabilidad", "pub-cultura-investigacion", "pub-tono"],
    unresolvedCoverageBridgeIds: ["pub-brief-a-mensaje", "pub-cultura-a-tono"],
    questionIds: ["publicidad-q1"],
    scenarioKeys: ["cuadernos-digitales"]
  };
  const plan = planNextExam({ course, previousReport: report, history: recordExam(createExamHistory(), report) });
  const session = startExam({ course, plan, previousReport: report });
  assert.deepEqual(session.state.demonstratedCoverageItemIds, ["pub-forma-medio-idea"]);
  assert.ok(plan.questions.every((question) => question.criteria.some((criterion) =>
    [...(criterion.coverageItemIds || []), ...(criterion.coverageBridgeIds || [])].some((id) =>
      [...report.unresolvedCoverageItemIds, ...report.unresolvedCoverageBridgeIds].includes(id)
    )
  )));
});

test("las variantes del segundo examen también pasan las puertas de calidad", () => {
  for (const course of demoCourses) {
    const result = acceptQuestionCandidates(course.followUpQuestions, {
      lessonIds: course.lessons.map((lesson) => lesson.id),
      coverageItemIds: course.coverageItems.map((item) => item.id),
      coverageBridgeIds: course.bridges.map((bridge) => bridge.id)
    });
    assert.equal(result.rejected.length, 0);
    assert.ok(result.accepted.length >= 2);
  }
});

test("un examen incompleto produce otro examen y no repite las situaciones", async () => {
  for (const course of demoCourses) {
    const firstPlan = planFirstExam({ course });
    let firstSession = startExam({ course, plan: firstPlan });
    while (currentQuestion(firstSession)) {
      const result = await submitCurrentAnswer(
        firstSession,
        "Todavía no puedo demostrar este criterio.",
        async ({ question }) => ({
          criteria: question.criteria.map((criterion) => ({
            criterionId: criterion.id,
            status: "not_demonstrated",
            evidence: "La respuesta no aporta evidencia suficiente.",
            evidenceLessonIds: question.sourceLessonIds,
            demonstratedCoverageItemIds: [],
            demonstratedCoverageBridgeIds: []
          }))
        })
      );
      firstSession = result.session;
    }
    const firstReport = closeExam(firstSession);
    assert.equal(firstReport.complete, true);
    assert.equal(firstReport.coverageComplete, false);

    const history = recordExam(createExamHistory(), firstReport);
    const secondPlan = planNextExam({ course, previousReport: firstReport, history });
    assert.equal(secondPlan.noExamNeeded, false);
    assert.ok(secondPlan.questions.length >= 2);
    assert.ok(secondPlan.questions.every((question) => !firstReport.questionIds.includes(question.id)));
    assert.ok(secondPlan.questions.every((question) => !firstReport.scenarioKeys.includes(question.scenarioKey)));

    let secondSession = startExam({ course, plan: secondPlan, previousReport: firstReport });
    while (currentQuestion(secondSession)) {
      const result = await submitCurrentAnswer(
        secondSession,
        "La respuesta demuestra cómo aplicaría el concepto en este caso.",
        async ({ question }) => ({
          criteria: question.criteria.map((criterion) => ({
            criterionId: criterion.id,
            status: "demonstrated",
            evidence: "La respuesta aplica el criterio a la situación nueva.",
            evidenceLessonIds: question.sourceLessonIds
          }))
        })
      );
      secondSession = result.session;
    }
    const secondReport = closeExam(secondSession);
    assert.equal(secondReport.coverageComplete, true);
  }
});

test("la interfaz web expone el flujo del laboratorio sin tocar la aplicación", async () => {
  const { server } = await createSmaWebServer({ sourcesRoot, persistence: false });
  await new Promise((resolveReady) => server.listen(0, "127.0.0.1", resolveReady));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const catalog = await fetch(`${baseUrl}/api/catalog`).then((response) => response.json());
    assert.deepEqual(catalog.map((course) => course.id), ["publicidad", "storytelling", "direccion-de-arte"]);
    const started = await fetch(`${baseUrl}/api/exam/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId: "storytelling" })
    }).then((response) => response.json());
    assert.equal(started.currentQuestion.courseLabel, "Curso: Storytelling");
    const answered = await fetch(`${baseUrl}/api/exam/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: started.sessionId, responseText: "Una respuesta de prueba.", simulationStatus: "partial" })
    }).then((response) => response.json());
    assert.equal(answered.nextAction, "continue_exam");
    assert.equal(answered.nextQuestion.id, "storytelling-q2");
    const closed = await fetch(`${baseUrl}/api/exam/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: started.sessionId })
    }).then((response) => response.json());
    assert.equal(closed.type, "sma_exam_report");
    assert.equal(closed.course.title, "Storytelling");
  } finally {
    await new Promise((resolveClosed) => server.close(resolveClosed));
  }
});

test("la generación API de refuerzo se filtra por vacíos, fuentes y no repetición", async () => {
  const course = demoCourses.find((item) => item.id === "storytelling");
  const previousReport = {
    unresolvedCoverageItemIds: ["story-datos-relato"],
    unresolvedCoverageBridgeIds: ["story-datos-a-historia"]
  };
  const history = {
    usedQuestionIds: ["storytelling-q1"],
    usedScenarioKeys: ["biblioteca-municipal"]
  };
  const result = await buildFollowUpQuestionSet({
    course,
    previousReport,
    history,
    candidateProvider: async () => [
      course.questions[0],
      course.followUpQuestions[0],
      course.followUpQuestions[1]
    ]
  });
  assert.deepEqual(result.accepted.map((question) => question.id), ["storytelling-followup-q1"]);
  assert.ok(result.rejected.length >= 1);
});
