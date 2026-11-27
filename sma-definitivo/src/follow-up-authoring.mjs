import { acceptQuestionCandidates } from "./question-gate.mjs";
import { bindCandidatesToBlueprint, makeQuestionBlueprint } from "./question-blueprint.mjs";

function unique(values) {
  return [...new Set(values)];
}

function targetsOf(question) {
  return {
    itemIds: unique(question.criteria.flatMap((criterion) => criterion.coverageItemIds || [])),
    bridgeIds: unique(question.criteria.flatMap((criterion) => criterion.coverageBridgeIds || []))
  };
}

function intersects(values, targetIds) {
  const targetSet = new Set(targetIds);
  return values.some((value) => targetSet.has(value));
}

export async function buildFollowUpQuestionSet({ course, previousReport, history, candidateProvider, candidateReviewer = null }) {
  if (typeof candidateProvider !== "function") throw new Error("Falta el generador de preguntas de refuerzo.");
  const target = {
    itemIds: previousReport?.unresolvedCoverageItemIds || [],
    bridgeIds: previousReport?.unresolvedCoverageBridgeIds || []
  };
  const blueprint = makeQuestionBlueprint({ course, purpose: "follow_up", target });
  const options = {
    lessonIds: course.lessons.map((lesson) => lesson.id),
    coverageItemIds: course.coverageItems.map((item) => item.id),
    coverageBridgeIds: course.bridges.map((bridge) => bridge.id),
    coverageItems: course.coverageItems,
    coverageBridges: course.bridges
  };
  const result = await candidateProvider({ course, target, blueprint, history, accepted: [], purpose: "follow_up" });
  if (!Array.isArray(result)) throw new Error("El generador de refuerzo no devolvió una lista de preguntas.");
  const usedIds = new Set(history?.usedQuestionIds || []);
  const usedScenarios = new Set(history?.usedScenarioKeys || []);
  const eligibleCandidates = result.filter((question) => !usedIds.has(question?.id) && !usedScenarios.has(question?.scenarioKey));
  const aligned = bindCandidatesToBlueprint(eligibleCandidates, blueprint, course);
  const gated = acceptQuestionCandidates(aligned.filter((question) => !question.__blueprintError), options);
  const rejected = aligned
    .filter((question) => question.__blueprintError)
    .map((question) => ({ id: question.id || null, errors: [question.__blueprintError] }));
  let accepted = gated.accepted.filter((question) => {
    const targets = targetsOf(question);
    return !usedIds.has(question.id)
      && !usedScenarios.has(question.scenarioKey)
      && (intersects(targets.itemIds, target.itemIds) || intersects(targets.bridgeIds, target.bridgeIds));
  });
  if (candidateReviewer && accepted.length > 0) {
    const reviews = await candidateReviewer({ course, questions: accepted, target, blueprint, purpose: "follow_up", round: 1 });
    if (!Array.isArray(reviews)) throw new Error("El validador semántico no devolvió una lista de resultados.");
    const reviewsById = new Map(reviews.map((review) => [review.questionId, review]));
    accepted = accepted.filter((question) => {
      const review = reviewsById.get(question.id);
      const acceptedByReview = review?.accepted === true
        && review.checks?.sourceSupported === true
        && review.checks?.targetMatch === true
        && review.checks?.caseCoherent === true
        && review.checks?.clearTask === true;
      if (!acceptedByReview) {
        rejected.push({ id: question.id, errors: [`Revisión semántica: ${review?.reason || "la pregunta no demostró una relación clara con el material."}`] });
        return false;
      }
      return true;
    });
  }
  rejected.push(...gated.rejected);
  for (const question of gated.accepted) {
    if (!accepted.includes(question)) {
      rejected.push({ id: question.id, errors: ["La candidata repite una pregunta o no cubre un vacío pendiente."] });
    }
  }
  if (accepted.length === 0) throw new Error("La API no produjo preguntas nuevas y válidas para los vacíos pendientes.");
  return { accepted, rejected, target };
}
