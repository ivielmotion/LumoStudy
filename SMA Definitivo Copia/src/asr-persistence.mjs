import { requestSmaSupabase } from "./supabase-connection.mjs";

function filterValue(value) {
  return encodeURIComponent(String(value));
}

function sessionRow({ externalSessionId, session }) {
  return {
    external_session_id: externalSessionId,
    course_id: session.course.id,
    course_title: session.course.title,
    exam_number: session.examNumber,
    provider: session.provider || "local",
    model: session.model || null,
    status: "started",
    planned_count: session.plan.questions.length,
    answered_count: 0,
    demonstrated_item_ids: session.state.demonstratedCoverageItemIds,
    demonstrated_bridge_ids: session.state.demonstratedCoverageBridgeIds,
    unresolved_item_ids: session.state.unresolvedCoverageItemIds,
    unresolved_bridge_ids: session.state.unresolvedCoverageBridgeIds
  };
}

function questionRows({ databaseSessionId, session }) {
  return session.plan.questions.map((question, index) => ({
    session_id: databaseSessionId,
    course_id: session.course.id,
    question_id: question.id,
    position: index + 1,
    role: question.role || "targeted",
    prompt: question.prompt,
    format: question.format || "open",
    choices: question.choices || [],
    scenario_key: question.scenarioKey,
    source_lesson_ids: question.sourceLessonIds || [],
    coverage_item_ids: question.criteria.flatMap((criterion) => criterion.coverageItemIds || []),
    coverage_bridge_ids: question.criteria.flatMap((criterion) => criterion.coverageBridgeIds || []),
    criteria: question.criteria
  }));
}

export async function saveExamStart({ workspaceRoot, externalSessionId, session } = {}) {
  const created = await requestSmaSupabase({
    workspaceRoot,
    path: "/rest/v1/asr_sma_exam_sessions",
    method: "POST",
    body: sessionRow({ externalSessionId, session })
  });
  const databaseSession = Array.isArray(created.payload) ? created.payload[0] : null;
  if (!databaseSession?.id) throw new Error("La base no devolvió el identificador del examen.");
  try {
    const questions = questionRows({ databaseSessionId: databaseSession.id, session });
    const insertedQuestions = questions.length === 0 ? { payload: [] } : await requestSmaSupabase({
      workspaceRoot,
      path: "/rest/v1/asr_sma_exam_questions",
      method: "POST",
      body: questions
    });
    const rows = Array.isArray(insertedQuestions.payload) ? insertedQuestions.payload : [];
    const questionRowsById = Object.fromEntries(rows.map((row) => [row.question_id, row.id]));
    if (Object.keys(questionRowsById).length !== questions.length) {
      throw new Error("La base no devolvió todas las preguntas guardadas.");
    }
    return { databaseSessionId: databaseSession.id, questionRowsById };
  } catch (error) {
    await requestSmaSupabase({
      workspaceRoot,
      path: `/rest/v1/asr_sma_exam_sessions?id=eq.${filterValue(databaseSession.id)}`,
      method: "DELETE"
    }).catch(() => {});
    throw error;
  }
}

export async function saveExamAnswer({ workspaceRoot, session, question, responseText, result } = {}) {
  const databaseSessionId = session.persistence?.databaseSessionId;
  const questionRowId = session.persistence?.questionRowsById?.[question.id];
  if (!databaseSessionId || !questionRowId) throw new Error("No se encontró la pregunta persistida.");
  await requestSmaSupabase({
    workspaceRoot,
    path: "/rest/v1/asr_sma_exam_answers",
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: {
      session_id: databaseSessionId,
      question_row_id: questionRowId,
      question_id: question.id,
      response_text: responseText,
      verdict: result.verdict,
      reason: result.reason || "",
      criteria: result.judged?.criteria || []
    }
  });
}

export async function saveExamReport({ workspaceRoot, session, report } = {}) {
  const databaseSessionId = session.persistence?.databaseSessionId;
  if (!databaseSessionId) throw new Error("No se encontró el examen persistido.");
  await requestSmaSupabase({
    workspaceRoot,
    path: `/rest/v1/asr_sma_exam_sessions?id=eq.${filterValue(databaseSessionId)}`,
    method: "PATCH",
    body: {
      status: "closed",
      answered_count: report.answeredCount,
      coverage_complete: report.coverageComplete,
      demonstrated_item_ids: report.demonstratedCoverageItemIds,
      demonstrated_bridge_ids: report.demonstratedCoverageBridgeIds,
      unresolved_item_ids: report.unresolvedCoverageItemIds,
      unresolved_bridge_ids: report.unresolvedCoverageBridgeIds,
      closed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  });
}

export async function runAsrConnectionProbe({ workspaceRoot, probeId = crypto.randomUUID() } = {}) {
  const externalSessionId = `connection-probe-${probeId}`;
  const row = {
    external_session_id: externalSessionId,
    course_id: "__connection_probe__",
    course_title: "ASR connection probe",
    exam_number: 1,
    provider: "probe",
    status: "started",
    planned_count: 0,
    answered_count: 0
  };
  let created = false;
  try {
    const insert = await requestSmaSupabase({
      workspaceRoot,
      path: "/rest/v1/asr_sma_exam_sessions",
      method: "POST",
      body: row
    });
    created = true;
    const rows = await requestSmaSupabase({
      workspaceRoot,
      path: `/rest/v1/asr_sma_exam_sessions?select=external_session_id,course_id&external_session_id=eq.${filterValue(externalSessionId)}`
    });
    const found = Array.isArray(rows.payload) && rows.payload.length === 1;
    if (!found) throw new Error("El registro de prueba no se pudo leer después de guardarlo.");
    await requestSmaSupabase({
      workspaceRoot,
      path: `/rest/v1/asr_sma_exam_sessions?external_session_id=eq.${filterValue(externalSessionId)}`,
      method: "DELETE"
    });
    created = false;
    return { inserted: true, readBack: true, deleted: true, cleaned: true };
  } catch (error) {
    if (created) {
      try {
        await requestSmaSupabase({
          workspaceRoot,
          path: `/rest/v1/asr_sma_exam_sessions?external_session_id=eq.${filterValue(externalSessionId)}`,
          method: "DELETE"
        });
      } catch {
        // El resultado deja claro que la limpieza requiere revisión manual.
      }
    }
    throw error;
  }
}
