import { wasQuestionUsed } from "./exam-history.mjs";

function questionTargets(question) {
  return {
    itemIds: [...new Set(question.criteria.flatMap((criterion) => criterion.coverageItemIds || []))],
    bridgeIds: [...new Set(question.criteria.flatMap((criterion) => criterion.coverageBridgeIds || []))]
  };
}

function intersects(values, targetSet) {
  return values.some((value) => targetSet.has(value));
}

export function planExam({ course, questions, examNumber = 1, previousReport = null, history = { usedQuestionIds: [], usedScenarioKeys: [] } }) {
  const targetItemIds = previousReport?.unresolvedCoverageItemIds || course.coverageItems.filter((item) => item.required !== false).map((item) => item.id);
  const targetBridgeIds = previousReport?.unresolvedCoverageBridgeIds || course.bridges.filter((bridge) => bridge.required !== false).map((bridge) => bridge.id);
  const targetItems = new Set(targetItemIds);
  const targetBridges = new Set(targetBridgeIds);
  const eligible = questions.filter((question) => !wasQuestionUsed(history, question));
  const relevant = examNumber === 1
    ? eligible
    : eligible.filter((question) => {
      const targets = questionTargets(question);
      return intersects(targets.itemIds, targetItems) || intersects(targets.bridgeIds, targetBridges);
    });
  const ordered = [...relevant].sort((left, right) => {
    const leftIntegration = left.role === "integration" ? 1 : 0;
    const rightIntegration = right.role === "integration" ? 1 : 0;
    return leftIntegration - rightIntegration || left.id.localeCompare(right.id);
  });
  return {
    examNumber,
    courseId: course.id,
    targetItemIds,
    targetBridgeIds,
    questions: ordered,
    hasQuestions: ordered.length > 0,
    noExamNeeded: examNumber > 1 && targetItemIds.length === 0 && targetBridgeIds.length === 0
  };
}

export function planFirstExam({ course, history = { usedQuestionIds: [], usedScenarioKeys: [] } }) {
  return planExam({ course, questions: course.questions, examNumber: 1, history });
}

export function planNextExam({ course, previousReport, history, questions = course.followUpQuestions || [] }) {
  return planExam({
    course,
    questions,
    examNumber: (previousReport?.examNumber || 1) + 1,
    previousReport,
    history
  });
}
