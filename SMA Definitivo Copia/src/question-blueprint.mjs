function unique(values) {
  return [...new Set(values)];
}

function requiredEntries(entries, targetIds = null) {
  const allowed = targetIds ? new Set(targetIds) : null;
  return entries.filter((entry) => entry.required !== false && (!allowed || allowed.has(entry.id)));
}

function overlaps(left, right) {
  const rightSet = new Set(right);
  return left.some((value) => rightSet.has(value));
}

function labelWords(value) {
  return new Set(String(value || "").toLowerCase().split(/[^a-záéíóúüñ0-9]+/).filter((word) => word.length > 3));
}

function labelScore(bridge, slot, itemLabels) {
  const bridgeWords = labelWords(bridge.label);
  const slotWords = new Set(slot.itemIds.flatMap((itemId) => [...labelWords(itemLabels.get(itemId))]));
  return [...bridgeWords].filter((word) => slotWords.has(word)).length;
}

function fingerprint(value) {
  let hash = 0;
  for (const character of String(value || "").trim().toLowerCase()) {
    hash = ((hash * 31) + character.codePointAt(0)) >>> 0;
  }
  return hash.toString(36) || "vacio";
}

function candidatePrompt(candidate) {
  if (typeof candidate?.prompt === "string") return candidate.prompt;
  if (typeof candidate?.question === "string") return candidate.question;
  return candidate?.prompt || "";
}

function lessonIdsForTargets(course, itemIds, bridgeIds) {
  const entries = [
    ...course.coverageItems.filter((item) => itemIds.includes(item.id)),
    ...course.bridges.filter((bridge) => bridgeIds.includes(bridge.id))
  ];
  return unique(entries.flatMap((entry) => entry.sourceLessonIds || []));
}

function makeSlot({ purpose, index, itemIds = [], bridgeIds = [], sourceLessonIds, role = "targeted" }) {
  const targetKey = [...itemIds, ...bridgeIds].join("-") || `slot-${index}`;
  return {
    slotId: `${purpose}-${role}-${targetKey}`,
    order: index,
    role,
    itemIds: [...itemIds],
    bridgeIds: [...bridgeIds],
    sourceLessonIds: unique(sourceLessonIds)
  };
}

function splitSlot(slot, itemId, index) {
  return makeSlot({
    purpose: slot.slotId.split("-")[0],
    index,
    itemIds: [itemId],
    bridgeIds: [],
    sourceLessonIds: slot.sourceLessonIds,
    role: slot.role
  });
}

/**
 * Crea el plano de objetivos antes de pedir texto a la IA. La IA redacta cada
 * espacio, pero no decide qué conceptos debe cubrir ese espacio.
 */
export function makeQuestionBlueprint({ course, purpose = "initial", target = null } = {}) {
  const itemTargetIds = target?.itemIds || null;
  const bridgeTargetIds = target?.bridgeIds || null;
  const isFullInitial = purpose === "initial" && target === null;
  const items = requiredEntries(course.coverageItems, itemTargetIds);
  const bridges = requiredEntries(course.bridges, bridgeTargetIds);
  const itemIds = items.map((item) => item.id);
  const bridgeIds = bridges.map((bridge) => bridge.id);
  const slots = [];
  const groups = new Map();

  for (const item of items) {
    const groupKey = item.sourceLessonIds?.[0] || "sin-leccion";
    const group = groups.get(groupKey) || [];
    group.push(item);
    groups.set(groupKey, group);
  }

  for (const group of groups.values()) {
    for (let index = 0; index < group.length; index += 2) {
      const groupedItems = group.slice(index, index + 2);
      slots.push(makeSlot({
        purpose,
        index: slots.length,
        itemIds: groupedItems.map((item) => item.id),
        sourceLessonIds: groupedItems.flatMap((item) => item.sourceLessonIds || [])
      }));
    }
  }

  if (purpose === "initial") {
    const desiredTargetedSlots = Math.max(slots.length, Math.ceil((itemIds.length + bridgeIds.length) / 2));
    while (slots.length < desiredTargetedSlots) {
      const splitIndex = slots.findIndex((slot) => slot.itemIds.length > 1);
      if (splitIndex < 0) break;
      const sourceSlot = slots[splitIndex];
      const itemId = sourceSlot.itemIds.pop();
      slots.splice(splitIndex + 1, 0, splitSlot(sourceSlot, itemId, slots.length));
    }
  }

  const itemLabels = new Map(items.map((item) => [item.id, item.label]));
  for (const bridge of bridges) {
    const compatible = slots
      .filter((slot) => slot.bridgeIds.length === 0 && overlaps(slot.sourceLessonIds, bridge.sourceLessonIds || []))
      .sort((left, right) => labelScore(bridge, right, itemLabels) - labelScore(bridge, left, itemLabels) || left.order - right.order)[0];
    if (compatible) {
      compatible.bridgeIds.push(bridge.id);
      compatible.sourceLessonIds = unique([...compatible.sourceLessonIds, ...(bridge.sourceLessonIds || [])]);
    } else {
      slots.push(makeSlot({
        purpose,
        index: slots.length,
        bridgeIds: [bridge.id],
        sourceLessonIds: bridge.sourceLessonIds || []
      }));
    }
  }

  const normalizedSlots = slots.map((slot, index) => ({ ...slot, order: index }));
  const shouldIntegrate = isFullInitial && (itemIds.length > 0 || bridgeIds.length > 0) && course.lessons.length > 1;
  if (shouldIntegrate) {
    normalizedSlots.push(makeSlot({
      purpose,
      index: normalizedSlots.length,
      role: "integration",
      itemIds,
      bridgeIds,
      sourceLessonIds: course.lessons.map((lesson) => lesson.id)
    }));
  }

  return {
    purpose,
    target: { itemIds, bridgeIds },
    slots: normalizedSlots,
    totalQuestions: normalizedSlots.length
  };
}

export function bindCandidatesToBlueprint(candidates, blueprint, course) {
  const itemLabels = new Map(course.coverageItems.map((item) => [item.id, item.label]));
  const bridgeLabels = new Map(course.bridges.map((bridge) => [bridge.id, bridge.label]));
  const slotsById = new Map(blueprint.slots.map((slot) => [slot.slotId, slot]));

  return candidates.map((candidate, index) => {
    const source = candidate && typeof candidate === "object" ? candidate : {};
    const declaredSlotId = String(source.slotId || "").trim();
    const slot = declaredSlotId ? slotsById.get(declaredSlotId) : blueprint.slots[index];
    if (!slot) {
      const reason = declaredSlotId
        ? `La candidata declara un espacio inexistente: ${declaredSlotId}.`
        : "La candidata no pertenece a un espacio del plan.";
      return { ...source, __blueprintError: reason };
    }
    const prompt = candidatePrompt(source);
    const candidateCriteria = Array.isArray(source.criteria) ? source.criteria : [];
    const criteria = [
      ...slot.itemIds.map((itemId, index) => ({
        id: candidateCriteria[index]?.id || `${slot.slotId}-concepto-${index + 1}`,
        label: candidateCriteria[index]?.label || `Demuestra: ${itemLabels.get(itemId) || itemId}`,
        coverageItemIds: [itemId],
        coverageBridgeIds: [],
        sourceLessonIds: [...slot.sourceLessonIds]
      })),
      ...slot.bridgeIds.map((bridgeId, index) => {
        const candidateCriterion = candidateCriteria[slot.itemIds.length + index];
        return {
          id: candidateCriterion?.id || `${slot.slotId}-conexion-${index + 1}`,
          label: candidateCriterion?.label || `Relaciona: ${bridgeLabels.get(bridgeId) || bridgeId}`,
          coverageItemIds: [],
          coverageBridgeIds: [bridgeId],
          sourceLessonIds: [...slot.sourceLessonIds]
        };
      })
    ];
    return {
      ...source,
      id: String(source.id || `${course.id || "curso"}-${slot.slotId}-${fingerprint(prompt)}`),
      prompt,
      format: source.format || (source.type === "choice" ? "choice" : "open"),
      newScenario: source.newScenario !== false,
      scenarioKey: String(source.scenarioKey || `scenario-${fingerprint(prompt)}`),
      slotId: slot.slotId,
      role: slot.role,
      sourceLessonIds: slot.sourceLessonIds,
      criteria
    };
  });
}
