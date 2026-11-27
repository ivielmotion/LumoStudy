import { acceptQuestionCandidates } from "./question-gate.mjs";
import { getUncoveredTargets, isPlanCovered, makeCoveragePlan } from "./coverage-plan.mjs";
import { bindCandidatesToBlueprint, makeQuestionBlueprint } from "./question-blueprint.mjs";

function unique(values) {
  return [...new Set(values)];
}

function targetsFromSlots(slots) {
  return {
    itemIds: unique(slots.flatMap((slot) => slot.itemIds || [])),
    bridgeIds: unique(slots.flatMap((slot) => slot.bridgeIds || []))
  };
}

function isInitialExamComplete({ plan, accepted, requiredInitialSlots, requireIntegration, requireAllSlots, purpose }) {
  if (!isPlanCovered(plan, accepted)) return false;
  if (requireIntegration && purpose === "initial" && !accepted.some((question) => question.role === "integration")) return false;
  if (requireAllSlots && purpose === "initial" && !requiredInitialSlots.every((slot) => accepted.some((question) => question.slotId === slot.slotId))) return false;
  return true;
}

function missingInitialSlots(requiredInitialSlots, accepted) {
  const acceptedSlotIds = new Set(accepted.map((question) => question.slotId));
  return requiredInitialSlots.filter((slot) => !acceptedSlotIds.has(slot.slotId));
}

function makeReplacementBlueprint(requiredInitialSlots, accepted) {
  const slots = missingInitialSlots(requiredInitialSlots, accepted);
  return {
    purpose: "initial-repair",
    target: targetsFromSlots(slots),
    slots,
    totalQuestions: slots.length
  };
}

export async function buildQuestionSet({ course, candidateProvider, candidateReviewer = null, purpose = "initial", maxRounds = 1, requireIntegration = false, requireAllSlots = false }) {
  if (typeof candidateProvider !== "function") throw new Error("Falta el generador de candidatas.");
  const plan = makeCoveragePlan(course);
  const accepted = [];
  const rejected = [];
  const seenIds = new Set();
  const seenPrompts = new Set();
  const seenScenarios = new Set();
  const candidateHistory = [];
  const knownLessonIds = course.lessons.map((lesson) => lesson.id);
  const knownItemIds = course.coverageItems.map((item) => item.id);
  const knownBridgeIds = course.bridges.map((bridge) => bridge.id);
  const diagnostics = [];
  const requiredInitialSlots = (requireAllSlots || requireIntegration) && purpose === "initial"
    ? makeQuestionBlueprint({ course, purpose: "initial", target: null }).slots
    : [];

  for (let round = 1; round <= maxRounds && !isInitialExamComplete({ plan, accepted, requiredInitialSlots, requireIntegration, requireAllSlots, purpose }); round += 1) {
    const coverageTarget = getUncoveredTargets(plan, accepted);
    const repairingInitialExam = purpose === "initial" && round > 1 && requiredInitialSlots.length > 0;
    const blueprint = repairingInitialExam
      ? makeReplacementBlueprint(requiredInitialSlots, accepted)
      : makeQuestionBlueprint({
        course,
        purpose,
        target: purpose === "initial" && round === 1 ? null : coverageTarget
      });
    const target = repairingInitialExam ? blueprint.target : coverageTarget;
    const candidates = await candidateProvider({ course, plan, target, blueprint, round, accepted: [...accepted, ...candidateHistory] });
    if (!Array.isArray(candidates) || candidates.length === 0) {
      diagnostics.push({
        round,
        plannedSlots: blueprint.slots.length,
        candidatesReceived: 0,
        structurallyAccepted: 0,
        rejectedBeforeSemanticReview: 0,
        failureStage: "generation",
        failureReason: "El generador no devolvió preguntas.",
        missingRequiredIntegration: requireIntegration && purpose === "initial",
        structuralRejections: [],
        semanticRejections: []
      });
      break;
    }
    candidateHistory.push(...candidates);
    const alignedCandidates = bindCandidatesToBlueprint(candidates, blueprint, course);
    const result = acceptQuestionCandidates(alignedCandidates.filter((candidate) => !candidate.__blueprintError), {
      lessonIds: knownLessonIds,
      coverageItemIds: knownItemIds,
      coverageBridgeIds: knownBridgeIds,
      coverageItems: course.coverageItems,
      coverageBridges: course.bridges
    });
    const blueprintRejections = alignedCandidates
      .filter((candidate) => candidate.__blueprintError)
      .map((candidate, index) => ({ id: candidate.id || null, candidateIndex: index + 1, errors: [candidate.__blueprintError], round }));
    const structuralRejections = [
      ...blueprintRejections,
      ...result.rejected.map((entry) => ({ ...entry, round }))
    ];
    rejected.push(...structuralRejections);
    diagnostics.push({
      round,
      plannedSlots: blueprint.slots.length,
      candidatesReceived: candidates.length,
      structurallyAccepted: result.accepted.length,
      rejectedBeforeSemanticReview: structuralRejections.length,
      structuralRejections,
      semanticRejections: [],
      missingRequiredIntegration: false,
      firstStructuralReason: [
        ...structuralRejections.flatMap((entry) => entry.errors || [])
      ][0] || null
    });
    let acceptedThisRound = result.accepted;
    if (candidateReviewer && acceptedThisRound.length > 0) {
      const reviews = await candidateReviewer({ course, questions: acceptedThisRound, target, blueprint, purpose, round });
      if (!Array.isArray(reviews)) throw new Error("El validador semántico no devolvió una lista de resultados.");
      const reviewsById = new Map(reviews.map((review) => [review.questionId, review]));
      acceptedThisRound = acceptedThisRound.filter((question) => {
        const review = reviewsById.get(question.id);
        const acceptedByReview = review?.accepted === true
          && review.checks?.sourceSupported === true
          && review.checks?.targetMatch === true
          && review.checks?.caseCoherent === true
          && review.checks?.clearTask === true;
      if (!acceptedByReview) {
          const errors = [`Revisión semántica: ${review?.reason || "la pregunta no demostró una relación clara con el material."}`];
          rejected.push({
            id: question.id,
            errors,
            round
          });
          diagnostics.at(-1).semanticRejections.push({ id: question.id, errors });
          return false;
        }
        return true;
      });
      diagnostics.at(-1).acceptedAfterSemanticReview = acceptedThisRound.length;
    }
    diagnostics.at(-1).missingRequiredIntegration = requireIntegration
      && purpose === "initial"
      && ![...accepted, ...acceptedThisRound].some((question) => question.role === "integration");
    for (const question of acceptedThisRound) {
      const normalizedPrompt = question.prompt.trim().toLowerCase();
      const scenarioKey = question.scenarioKey.trim().toLowerCase();
      const duplicateErrors = [];
      if (seenIds.has(question.id)) duplicateErrors.push("El identificador está repetido entre rondas.");
      if (seenPrompts.has(normalizedPrompt)) duplicateErrors.push("La pregunta está repetida entre rondas.");
      if (seenScenarios.has(scenarioKey)) duplicateErrors.push("La situación está repetida entre rondas.");
      if (duplicateErrors.length > 0) {
        rejected.push({ id: question.id, errors: duplicateErrors, round });
        continue;
      }
      accepted.push(question);
      seenIds.add(question.id);
      seenPrompts.add(normalizedPrompt);
      seenScenarios.add(scenarioKey);
    }
  }

  return {
    plan,
    accepted,
    rejected,
    covered: isInitialExamComplete({ plan, accepted, requiredInitialSlots, requireIntegration, requireAllSlots, purpose }),
    remaining: getUncoveredTargets(plan, accepted),
    diagnostics,
    missingRequiredSlots: requiredInitialSlots
      .filter((slot) => !accepted.some((question) => question.slotId === slot.slotId))
      .map((slot) => slot.slotId)
  };
}
