export function createExamHistory() {
  return {
    exams: [],
    usedQuestionIds: [],
    usedScenarioKeys: []
  };
}

export function recordExam(history, report) {
  const questionIds = report.questionIds || [];
  const scenarioKeys = report.scenarioKeys || [];
  return {
    exams: [...history.exams, report],
    usedQuestionIds: [...new Set([...history.usedQuestionIds, ...questionIds])],
    usedScenarioKeys: [...new Set([...history.usedScenarioKeys, ...scenarioKeys])]
  };
}

export function wasQuestionUsed(history, question) {
  return history.usedQuestionIds.includes(question.id) || history.usedScenarioKeys.includes(question.scenarioKey);
}
