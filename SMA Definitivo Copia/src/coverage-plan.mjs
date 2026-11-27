function requiredIds(entries) {
  return entries.filter((entry) => entry.required !== false).map((entry) => entry.id);
}

export function makeCoveragePlan(course) {
  return {
    courseId: course.id,
    lessonCount: course.lessons.length,
    requiredCoverageItemIds: requiredIds(course.coverageItems),
    requiredCoverageBridgeIds: requiredIds(course.bridges)
  };
}

export function coverageFromQuestions(questions) {
  return {
    itemIds: [...new Set(questions.flatMap((question) => question.criteria.flatMap((criterion) => criterion.coverageItemIds || [])))],
    bridgeIds: [...new Set(questions.flatMap((question) => question.criteria.flatMap((criterion) => criterion.coverageBridgeIds || [])))]
  };
}

export function getUncoveredTargets(plan, questions) {
  const covered = coverageFromQuestions(questions);
  const itemSet = new Set(covered.itemIds);
  const bridgeSet = new Set(covered.bridgeIds);
  return {
    itemIds: plan.requiredCoverageItemIds.filter((id) => !itemSet.has(id)),
    bridgeIds: plan.requiredCoverageBridgeIds.filter((id) => !bridgeSet.has(id))
  };
}

export function isPlanCovered(plan, questions) {
  const target = getUncoveredTargets(plan, questions);
  return target.itemIds.length === 0 && target.bridgeIds.length === 0;
}
