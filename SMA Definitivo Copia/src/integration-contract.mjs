import { presentQuestion } from "./question-presentation.mjs";

export const SMA_INTEGRATION_VERSION = "1.0.0";

function questionPayload(course, question, index) {
  const visible = presentQuestion({ course, question });
  return {
    id: question.id,
    index,
    role: question.role || "targeted",
    courseLabel: visible.courseLabel,
    lessonLabel: visible.lessonLabel,
    prompt: visible.prompt,
    format: visible.format,
    choices: visible.choices
  };
}

export function makeExamStartPayload({ course, plan }) {
  return {
    contractVersion: SMA_INTEGRATION_VERSION,
    type: "sma_exam_start",
    course: { id: course.id, title: course.title },
    exam: {
      number: plan.examNumber,
      totalQuestions: plan.questions.length,
      targetItemIds: plan.targetItemIds,
      targetBridgeIds: plan.targetBridgeIds
    },
    questions: plan.questions.map((question, index) => questionPayload(course, question, index + 1))
  };
}

export function makeExamReportPayload({ course, report }) {
  return {
    contractVersion: SMA_INTEGRATION_VERSION,
    type: "sma_exam_report",
    course: { id: course.id, title: course.title },
    exam: {
      number: report.examNumber,
      answeredCount: report.answeredCount,
      plannedCount: report.plannedCount,
      complete: report.complete,
      coverageComplete: report.coverageComplete
    },
    coverage: {
      demonstratedItemIds: report.demonstratedCoverageItemIds,
      demonstratedBridgeIds: report.demonstratedCoverageBridgeIds,
      unresolvedItemIds: report.unresolvedCoverageItemIds,
      unresolvedBridgeIds: report.unresolvedCoverageBridgeIds
    },
    questionIds: report.questionIds,
    scenarioKeys: report.scenarioKeys,
    answers: report.answers
  };
}
