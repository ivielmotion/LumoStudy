import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildQuestionSet } from "./question-authoring.mjs";
import { acceptQuestionCandidates } from "./question-gate.mjs";
import { isPlanCovered, makeCoveragePlan } from "./coverage-plan.mjs";
import { createApiCandidateProvider, createApiJudge, createApiQuestionReviewer, createLocalJudge, getProviderStatus } from "./ai-provider.mjs";
import { createExamHistory, recordExam } from "./exam-history.mjs";
import { buildFollowUpQuestionSet } from "./follow-up-authoring.mjs";
import { planFirstExam, planNextExam } from "./exam-planner.mjs";
import { closeExam, currentQuestion, startExam, submitCurrentAnswer } from "./exam-session.mjs";
import { makeExamReportPayload, makeExamStartPayload } from "./integration-contract.mjs";
import { presentQuestion } from "./question-presentation.mjs";
import { assertExpectedLessonFiles, discoverLessons } from "./source-loader.mjs";
import { checkSmaSupabaseConnection } from "./supabase-connection.mjs";
import { saveExamAnswer, saveExamReport, saveExamStart } from "./asr-persistence.mjs";
import { demoCourses } from "../demo/courses.mjs";

const smaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workspaceRoot = resolve(smaRoot, "..");
const defaultSourcesRoot = join(workspaceRoot, "Recursos para Codex");
const mimeTypes = { ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8" };

function describeGenerationFailure(generated) {
  const last = generated.diagnostics?.at(-1);
  if (!last || last.candidatesReceived === 0) return "el generador no devolvió preguntas";
  const reasons = [...new Set([
    ...(last.structuralRejections || []).flatMap((entry) => entry.errors || []),
    ...(last.semanticRejections || []).flatMap((entry) => entry.errors || [])
  ])].slice(0, 5);
  const reasonText = reasons.length > 0 ? ` Motivos exactos: ${reasons.join(" | ")}` : "";
  if (generated.missingRequiredSlots?.length > 0) {
    return `no se aceptaron todas las preguntas previstas${reasonText}`;
  }
  if (last.missingRequiredIntegration) return `no se aceptó una pregunta integradora válida${reasonText}`;
  if (last.structurallyAccepted === 0) {
    return `todas las candidatas fallaron la comprobación de formato y estructura.${reasonText}`;
  }
  if (last.acceptedAfterSemanticReview === 0) return `la revisión semántica rechazó todas las candidatas.${reasonText}`;
  return "algunas candidatas no superaron las comprobaciones necesarias";
}

async function loadCourses(sourcesRoot) {
  const courses = [];
  for (const originalCourse of demoCourses) {
    const course = structuredClone(originalCourse);
    const discovered = await discoverLessons(join(sourcesRoot, course.folder));
    assertExpectedLessonFiles(discovered, course.lessons.map((lesson) => lesson.fileName));
    const lessonByFileName = new Map(discovered.map((lesson) => [lesson.fileName, lesson]));
    course.lessons = course.lessons.map((lesson) => ({ ...lesson, text: lessonByFileName.get(lesson.fileName)?.text || "" }));
    const options = {
      lessonIds: course.lessons.map((lesson) => lesson.id),
      coverageItemIds: course.coverageItems.map((item) => item.id),
      coverageBridgeIds: course.bridges.map((bridge) => bridge.id),
      coverageItems: course.coverageItems,
      coverageBridges: course.bridges
    };
    const initial = await buildQuestionSet({ course, candidateProvider: async ({ round }) => round === 1 ? course.questions : [] });
    const followUpGated = acceptQuestionCandidates(course.followUpQuestions || [], options);
    const followUpCovered = isPlanCovered(makeCoveragePlan(course), followUpGated.accepted);
    if (!initial.covered || initial.rejected.length > 0 || !followUpCovered || followUpGated.rejected.length > 0) {
      throw new Error(`No se pudo validar el banco de preguntas de ${course.title}.`);
    }
    course.questions = initial.accepted;
    course.followUpQuestions = followUpGated.accepted;
    courses.push(course);
  }
  return courses;
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error("La solicitud es demasiado grande.");
  }
  return body.trim() ? JSON.parse(body) : {};
}

function sendJson(response, payload, status = 200) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

function questionView(course, question, index, total) {
  if (!question) return null;
  const visible = presentQuestion({ course, question });
  return { id: question.id, number: index + 1, total, role: question.role || "targeted", ...visible };
}

function reportView(course, report) {
  const itemLabels = new Map(course.coverageItems.map((item) => [item.id, item.label]));
  const bridgeLabels = new Map(course.bridges.map((bridge) => [bridge.id, bridge.label]));
  return {
    ...makeExamReportPayload({ course, report }),
    demonstratedItems: report.demonstratedCoverageItemIds.map((id) => itemLabels.get(id) || id),
    demonstratedBridges: report.demonstratedCoverageBridgeIds.map((id) => bridgeLabels.get(id) || id),
    unresolvedItems: report.unresolvedCoverageItemIds.map((id) => itemLabels.get(id) || id),
    unresolvedBridges: report.unresolvedCoverageBridgeIds.map((id) => bridgeLabels.get(id) || id)
  };
}

function startView(session, sessionId) {
  return {
    sessionId,
    ...makeExamStartPayload({ course: session.course, plan: session.plan }),
    currentQuestion: questionView(session.course, currentQuestion(session), session.currentIndex, session.plan.questions.length),
    progress: { current: session.currentIndex + 1, total: session.plan.questions.length }
  };
}

export async function createSmaWebServer({ sourcesRoot = defaultSourcesRoot, persistence = true } = {}) {
  const courses = await loadCourses(sourcesRoot);
  const sessions = new Map();
  const webRoot = join(smaRoot, "web");
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://localhost");
      if (url.pathname === "/api/config" && request.method === "GET") {
        return sendJson(response, await getProviderStatus({ workspaceRoot }));
      }
      if (url.pathname === "/api/database/status" && request.method === "GET") {
        return sendJson(response, await checkSmaSupabaseConnection({ workspaceRoot }));
      }
      if (url.pathname === "/api/catalog" && request.method === "GET") {
        return sendJson(response, courses.map((course) => ({
          id: course.id,
          title: course.title,
          lessonCount: course.lessons.length,
          firstExamQuestionCount: course.questions.length,
          followUpQuestionCount: course.followUpQuestions.length
        })));
      }
      if (url.pathname === "/api/exam/start" && request.method === "POST") {
        const body = await readJson(request);
        const course = courses.find((candidate) => candidate.id === body.courseId);
        if (!course) return sendJson(response, { error: "Curso no encontrado." }, 404);
        const provider = body.provider || "local";
        const model = body.model || null;
        let sessionCourse = course;
        if (provider !== "local") {
          sessionCourse = structuredClone(course);
          const candidateProvider = await createApiCandidateProvider({ provider, model, workspaceRoot });
          const candidateReviewer = await createApiQuestionReviewer({ provider, model, workspaceRoot });
          const generated = await buildQuestionSet({
            course: sessionCourse,
            candidateProvider,
            candidateReviewer,
            purpose: "initial",
            maxRounds: 1,
            requireIntegration: true,
            requireAllSlots: true
          });
          if (!generated.covered) {
            throw new Error(`No se pudo preparar un examen completo porque ${describeGenerationFailure(generated)}. Objetivos pendientes: ${JSON.stringify(generated.remaining)}`);
          }
          sessionCourse.questions = generated.accepted;
        }
        const history = createExamHistory();
        const plan = planFirstExam({ course: sessionCourse, history });
        const session = startExam({ course: sessionCourse, plan });
        const sessionId = crypto.randomUUID();
        session.history = history;
        session.provider = provider;
        session.model = model;
        session.persistence = persistence
          ? await saveExamStart({
            workspaceRoot,
            externalSessionId: `${sessionId}-exam-${session.examNumber}`,
            session
          })
          : null;
        sessions.set(sessionId, session);
        return sendJson(response, startView(session, sessionId));
      }
      if (url.pathname === "/api/exam/answer" && request.method === "POST") {
        const body = await readJson(request);
        const session = sessions.get(body.sessionId);
        if (!session) return sendJson(response, { error: "La sesión no existe o ya expiró." }, 404);
        const provider = body.provider || session.provider || "local";
        const model = body.model || null;
        const question = currentQuestion(session);
        const judge = provider === "local"
          ? createLocalJudge(body.simulationStatus)
          : await createApiJudge({ provider, model, workspaceRoot, timeoutMs: 150000 });
        const result = await submitCurrentAnswer(session, body.responseText, judge);
        if (persistence && result.judged && result.nextAction !== "evaluation_error") {
          await saveExamAnswer({
            workspaceRoot,
            session: result.session,
            question,
            responseText: body.responseText,
            result
          });
        }
        result.session.provider = provider;
        result.session.model = model;
        sessions.set(body.sessionId, result.session);
        return sendJson(response, {
          verdict: result.verdict,
          nextAction: result.nextAction,
          reason: result.reason,
          judged: result.judged?.criteria || [],
          nextQuestion: questionView(result.session.course, result.nextQuestion, result.session.currentIndex, result.session.plan.questions.length),
          progress: { current: Math.min(result.session.currentIndex + 1, result.session.plan.questions.length), total: result.session.plan.questions.length }
        });
      }
      if (url.pathname === "/api/exam/close" && request.method === "POST") {
        const body = await readJson(request);
        const session = sessions.get(body.sessionId);
        if (!session) return sendJson(response, { error: "La sesión no existe o ya expiró." }, 404);
        const report = closeExam(session);
        if (persistence) await saveExamReport({ workspaceRoot, session, report });
        session.lastReport = report;
        session.history = recordExam(session.history, report);
        sessions.set(body.sessionId, session);
        return sendJson(response, reportView(session.course, report));
      }
      if (url.pathname === "/api/exam/next" && request.method === "POST") {
        const body = await readJson(request);
        const session = sessions.get(body.sessionId);
        if (!session?.lastReport) return sendJson(response, { error: "Primero debes cerrar un examen." }, 400);
        const report = session.lastReport;
        const hasUnresolved = report.unresolvedCoverageItemIds.length > 0 || report.unresolvedCoverageBridgeIds.length > 0;
        if (!hasUnresolved) return sendJson(response, { noExamNeeded: true, report: reportView(session.course, report) });
        let questions;
        if (session.provider === "local") {
          questions = session.course.followUpQuestions || [];
        } else {
          const candidateProvider = await createApiCandidateProvider({ provider: session.provider, model: session.model, workspaceRoot });
          const candidateReviewer = await createApiQuestionReviewer({ provider: session.provider, model: session.model, workspaceRoot });
          const generated = await buildFollowUpQuestionSet({
            course: session.course,
            previousReport: report,
            history: session.history,
            candidateProvider,
            candidateReviewer
          });
          questions = generated.accepted;
        }
        const plan = planNextExam({ course: session.course, previousReport: report, history: session.history, questions });
        if (plan.noExamNeeded) return sendJson(response, { noExamNeeded: true, report: reportView(session.course, session.lastReport) });
        const nextSession = startExam({ course: session.course, plan, previousReport: session.lastReport });
        nextSession.history = session.history;
        nextSession.provider = session.provider || "local";
        nextSession.model = session.model || null;
        nextSession.persistence = persistence
          ? await saveExamStart({
            workspaceRoot,
            externalSessionId: `${body.sessionId}-exam-${nextSession.examNumber}`,
            session: nextSession
          })
          : null;
        sessions.set(body.sessionId, nextSession);
        return sendJson(response, startView(nextSession, body.sessionId));
      }
      if (request.method !== "GET") return sendJson(response, { error: "Ruta no encontrada." }, 404);
      const relativePath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const filePath = resolve(webRoot, `.${relativePath}`);
      if (filePath !== webRoot && !filePath.startsWith(`${webRoot}${sep}`)) return sendJson(response, { error: "Ruta no permitida." }, 403);
      const content = await readFile(filePath);
      response.writeHead(200, { "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream" });
      response.end(content);
    } catch (error) {
      const message = error?.message || "Error interno del laboratorio.";
      sendJson(response, { error: message }, 500);
    }
  });
  return { server, courses, sessions };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const port = Number(process.env.SMA_PORT || 4173);
  const { server } = await createSmaWebServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`SMA Definitivo aislado: http://127.0.0.1:${port}`);
    console.log("Modo API predeterminado: prueba local; no hay fallback automático a OpenRouter.");
  });
}
