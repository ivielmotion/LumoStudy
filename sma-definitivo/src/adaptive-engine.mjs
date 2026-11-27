const STATUSES = new Set(["demonstrated", "partial", "not_demonstrated", "unclear"]);

function unique(values) {
  return [...new Set(values)];
}

function difference(values, excluded) {
  const excludedSet = new Set(excluded);
  return values.filter((value) => !excludedSet.has(value));
}

function intersection(left, right) {
  const rightSet = new Set(right);
  return left.filter((value) => rightSet.has(value));
}

function normalizeJudgeResult(question, judged) {
  if (!judged || !Array.isArray(judged.criteria)) return judged;
  const definitions = new Map(question.criteria.map((criterion) => [criterion.id, criterion]));
  return {
    ...judged,
    criteria: judged.criteria.map((judgment) => {
      const definition = definitions.get(judgment?.criterionId);
      if (!definition) return judgment;
      const sourceLessonIds = definition.sourceLessonIds?.length
        ? definition.sourceLessonIds
        : question.sourceLessonIds || [];
      return { ...judgment, evidenceLessonIds: [...sourceLessonIds] };
    })
  };
}

export function createCoverageState(course, policy = {}) {
  return {
    requiredCoverageItemIds: course.coverageItems.filter((item) => item.required !== false).map((item) => item.id),
    requiredCoverageBridgeIds: course.bridges.filter((bridge) => bridge.required !== false).map((bridge) => bridge.id),
    demonstratedCoverageItemIds: [],
    demonstratedCoverageBridgeIds: [],
    unresolvedCoverageItemIds: course.coverageItems.filter((item) => item.required !== false).map((item) => item.id),
    unresolvedCoverageBridgeIds: course.bridges.filter((bridge) => bridge.required !== false).map((bridge) => bridge.id),
    answeredQuestionIds: [],
    questionCount: 0,
    followUpsByTargetId: {},
    policy: {
      maxTotalQuestions: policy.maxTotalQuestions ?? 20,
      maxFollowUpsPerTarget: policy.maxFollowUpsPerTarget ?? 2
    }
  };
}

export function isCoverageComplete(state) {
  return state.unresolvedCoverageItemIds.length === 0 && state.unresolvedCoverageBridgeIds.length === 0;
}

function validateJudgeResult(course, question, judged) {
  const errors = [];
  if (!judged || !Array.isArray(judged.criteria)) return ["El evaluador no devolvió criterios."];
  const expected = question.criteria.map((criterion) => criterion.id);
  const received = judged.criteria.map((criterion) => criterion.criterionId);
  if (new Set(received).size !== received.length || received.length !== expected.length || received.some((id) => !expected.includes(id))) {
    errors.push("El evaluador no devolvió exactamente todos los criterios.");
  }
  for (const judgment of judged.criteria) {
    if (!STATUSES.has(judgment.status)) errors.push(`Estado inválido en ${judgment.criterionId}.`);
    if (!String(judgment.evidence || "").trim()) errors.push(`Falta evidencia en ${judgment.criterionId}.`);
    const evidenceLessonIds = Array.isArray(judgment.evidenceLessonIds) ? judgment.evidenceLessonIds : [];
    if (evidenceLessonIds.length === 0) errors.push(`Falta la fuente de evidencia en ${judgment.criterionId}.`);
    const knownLessonIds = new Set(course.lessons.map((lesson) => lesson.id));
    if (evidenceLessonIds.some((id) => !knownLessonIds.has(id))) errors.push(`La evidencia de ${judgment.criterionId} apunta a una lección inexistente.`);
    const definition = question.criteria.find((criterion) => criterion.id === judgment.criterionId);
    if (!definition) continue;
    const allowedItems = new Set(definition.coverageItemIds || []);
    const allowedBridges = new Set(definition.coverageBridgeIds || []);
    if ((judgment.demonstratedCoverageItemIds || []).some((id) => !allowedItems.has(id))) {
      errors.push(`El criterio ${judgment.criterionId} declaró un concepto que no evaluaba.`);
    }
    if ((judgment.demonstratedCoverageBridgeIds || []).some((id) => !allowedBridges.has(id))) {
      errors.push(`El criterio ${judgment.criterionId} declaró una conexión que no evaluaba.`);
    }
  }
  return errors;
}

function applyJudgments(state, question, judged) {
  const next = structuredClone(state);
  next.answeredQuestionIds = unique([...next.answeredQuestionIds, question.id]);
  next.questionCount += 1;

  for (const judgment of judged.criteria) {
    const definition = question.criteria.find((criterion) => criterion.id === judgment.criterionId);
    if (!definition || !["demonstrated", "partial"].includes(judgment.status)) continue;
    const itemIds = judgment.demonstratedCoverageItemIds?.length
      ? judgment.demonstratedCoverageItemIds
      : judgment.status === "demonstrated" ? definition.coverageItemIds || [] : [];
    const bridgeIds = judgment.demonstratedCoverageBridgeIds?.length
      ? judgment.demonstratedCoverageBridgeIds
      : judgment.status === "demonstrated" ? definition.coverageBridgeIds || [] : [];
    next.demonstratedCoverageItemIds = unique([...next.demonstratedCoverageItemIds, ...itemIds]);
    next.demonstratedCoverageBridgeIds = unique([...next.demonstratedCoverageBridgeIds, ...bridgeIds]);
  }
  next.unresolvedCoverageItemIds = difference(next.requiredCoverageItemIds, next.demonstratedCoverageItemIds);
  next.unresolvedCoverageBridgeIds = difference(next.requiredCoverageBridgeIds, next.demonstratedCoverageBridgeIds);
  return next;
}

export function selectNextQuestion(questions, state) {
  const answered = new Set(state.answeredQuestionIds);
  const unresolvedItems = new Set(state.unresolvedCoverageItemIds);
  const unresolvedBridges = new Set(state.unresolvedCoverageBridgeIds);
  return questions
    .filter((question) => !answered.has(question.id))
    .map((question) => {
      const itemScore = intersection(question.criteria.flatMap((criterion) => criterion.coverageItemIds || []), [...unresolvedItems]).length;
      const bridgeScore = intersection(question.criteria.flatMap((criterion) => criterion.coverageBridgeIds || []), [...unresolvedBridges]).length;
      return { question, score: bridgeScore * 3 + itemScore };
    })
    .sort((left, right) => right.score - left.score || left.question.id.localeCompare(right.question.id))[0]?.question || null;
}

export async function evaluateAnswer({ course, question, responseText, state, availableQuestions, judge, navigation = "adaptive", stopWhenCoverageComplete = true }) {
  if (!String(responseText || "").trim()) {
    return { verdict: "unclear", nextAction: "clarify", reason: "La respuesta está vacía.", state };
  }
  if (state.answeredQuestionIds.includes(question.id)) {
    return { verdict: "unclear", nextAction: "duplicate", reason: "La pregunta ya fue evaluada.", state };
  }
  if (state.questionCount >= state.policy.maxTotalQuestions) {
    return { verdict: "partial", nextAction: "blocked", reason: "Se alcanzó el límite de seguridad.", state };
  }

  let judged;
  try {
    judged = await judge({ course, question, responseText });
  } catch (error) {
    return { verdict: "unclear", nextAction: "evaluation_error", reason: error.message || "El evaluador no respondió.", state };
  }
  judged = normalizeJudgeResult(question, judged);
  const errors = validateJudgeResult(course, question, judged);
  if (errors.length > 0) {
    return { verdict: "unclear", nextAction: "evaluation_error", reason: errors.join(" "), state };
  }

  const nextState = applyJudgments(state, question, judged);
  const hasIncompleteJudgment = judged.criteria.some((criterion) => criterion.status !== "demonstrated");
  const hasIncorrect = judged.criteria.some((criterion) => criterion.status === "not_demonstrated");
  const hasUnclear = judged.criteria.some((criterion) => criterion.status === "unclear");
  if (navigation === "exam") {
    return {
      verdict: hasIncorrect ? "incorrect" : hasUnclear ? "unclear" : hasIncompleteJudgment ? "partial" : "demonstrated",
      nextAction: "continue_exam",
      reason: "La respuesta fue registrada; la adaptación se decidirá al cerrar el examen.",
      judged,
      state: nextState,
      nextQuestion: null
    };
  }
  if (stopWhenCoverageComplete && isCoverageComplete(nextState) && !hasIncompleteJudgment) {
    return { verdict: "complete", nextAction: "complete", reason: "Toda la cobertura requerida quedó demostrada.", judged, state: nextState, nextQuestion: null };
  }

  const nextQuestion = selectNextQuestion(availableQuestions, nextState);
  const nextAction = hasUnclear ? "clarify" : hasIncorrect ? "reinforce" : "targeted_follow_up";
  if (!nextQuestion) {
    return { verdict: hasIncorrect ? "incorrect" : "partial", nextAction: "blocked", reason: "Aún falta cobertura y no hay otra pregunta disponible.", judged, state: nextState, nextQuestion: null };
  }
  return {
    verdict: hasIncorrect ? "incorrect" : hasUnclear ? "unclear" : "partial",
    nextAction,
    reason: "Se seleccionó una pregunta para cubrir el vacío pendiente.",
    judged,
    state: nextState,
    nextQuestion
  };
}

export async function evaluateExamAnswer(input) {
  return evaluateAnswer({
    ...input,
    navigation: "exam",
    stopWhenCoverageComplete: false
  });
}
