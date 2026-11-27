import { createCoverageState, evaluateAnswer as evaluateAdaptiveAnswer, evaluateExamAnswer } from "./adaptive-engine.mjs";

function seedCoverageFromReport(state, previousReport) {
  if (!previousReport) return state;
  const next = structuredClone(state);
  next.demonstratedCoverageItemIds = [...new Set(previousReport.demonstratedCoverageItemIds || [])];
  next.demonstratedCoverageBridgeIds = [...new Set(previousReport.demonstratedCoverageBridgeIds || [])];
  next.unresolvedCoverageItemIds = next.requiredCoverageItemIds.filter((id) => !next.demonstratedCoverageItemIds.includes(id));
  next.unresolvedCoverageBridgeIds = next.requiredCoverageBridgeIds.filter((id) => !next.demonstratedCoverageBridgeIds.includes(id));
  return next;
}

export function startExam({ course, plan, policy = {}, previousReport = null }) {
  return {
    courseId: course.id,
    course,
    examNumber: plan.examNumber,
    plan,
    currentIndex: 0,
    state: seedCoverageFromReport(createCoverageState(course, policy), previousReport),
    previousReport,
    answers: []
  };
}

export function currentQuestion(session) {
  return session.plan.questions[session.currentIndex] || null;
}

export async function submitCurrentAnswer(session, responseText, judge) {
  const question = currentQuestion(session);
  if (!question) return { session, nextQuestion: null, nextAction: "exam_finished", reason: "No quedan preguntas en este examen." };
  const evaluation = await evaluateExamAnswer({
    ...session,
    question,
    responseText,
    judge
  });
  if (evaluation.nextAction !== "continue_exam") {
    return { ...evaluation, session, nextQuestion: question };
  }
  const nextSession = {
    ...session,
    currentIndex: session.currentIndex + 1,
    state: evaluation.state,
    answers: [...session.answers, { questionId: question.id, scenarioKey: question.scenarioKey, verdict: evaluation.verdict, judged: evaluation.judged }]
  };
  return { ...evaluation, session: nextSession, nextQuestion: currentQuestion(nextSession) };
}

export function closeExam(session) {
  const questionIds = session.plan.questions.map((question) => question.id);
  const scenarioKeys = session.plan.questions.map((question) => question.scenarioKey);
  return {
    examNumber: session.examNumber,
    courseId: session.courseId,
    questionIds,
    scenarioKeys,
    answeredCount: session.answers.length,
    plannedCount: session.plan.questions.length,
    complete: session.currentIndex >= session.plan.questions.length,
    coverageComplete: session.state.unresolvedCoverageItemIds.length === 0 && session.state.unresolvedCoverageBridgeIds.length === 0,
    demonstratedCoverageItemIds: session.state.demonstratedCoverageItemIds,
    demonstratedCoverageBridgeIds: session.state.demonstratedCoverageBridgeIds,
    unresolvedCoverageItemIds: session.state.unresolvedCoverageItemIds,
    unresolvedCoverageBridgeIds: session.state.unresolvedCoverageBridgeIds,
    answers: session.answers
  };
}

export { evaluateAdaptiveAnswer, evaluateExamAnswer };
