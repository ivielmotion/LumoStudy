const state = { sessionId: null, currentQuestion: null, nextQuestion: null, provider: "local", model: null, report: null };
const $ = (id) => document.getElementById(id);

async function request(path, options = {}) {
  const response = await fetch(path, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "No se pudo completar la solicitud.");
  return data;
}

function setError(id, message = "") { $(id).textContent = message; }

function renderDatabaseStatus(data) {
  const status = $("databaseStatus");
  status.className = `database-status ${data.connected ? "connected" : "disconnected"}`;
  status.textContent = data.connected
    ? "Base de datos del SMA: conexión confirmada."
    : `Base de datos del SMA: ${data.message}`;
}

function showProviderNote() {
  const option = $("providerSelect").selectedOptions[0];
  const provider = option?.value || "local";
  $("simulationBox").hidden = provider !== "local";
  $("providerNote").textContent = provider === "local"
    ? "La prueba local no llama a ninguna API."
    : `${option.textContent} generará y revisará las preguntas en el servidor aislado. Puede tardar más porque cada candidata debe pasar una revisión semántica.`;
}

function renderQuestion(question, progress) {
  state.currentQuestion = question;
  $("examTitle").textContent = `${question ? "Examen" : "Examen terminado"}`;
  $("progress").textContent = question ? `Pregunta ${progress.current} de ${progress.total}` : "Todas las preguntas registradas";
  $("progressBar").style.width = `${Math.min(100, ((progress.current - (question ? 1 : 0)) / progress.total) * 100)}%`;
  if (!question) return;
  $("courseLabel").textContent = question.courseLabel;
  $("lessonLabel").textContent = question.lessonLabel;
  $("questionRole").textContent = question.role === "integration" ? "Pregunta de integración" : "Pregunta de concepto o conexión";
  $("questionPrompt").textContent = question.prompt;
  $("choices").innerHTML = (question.choices || []).map((choice) => `<div class="choice">${choice}</div>`).join("");
  $("answer").value = "";
  $("answer").disabled = false;
  $("submitButton").hidden = false;
  $("submitButton").disabled = false;
  $("nextButton").hidden = true;
  $("closeButton").hidden = true;
  $("feedback").hidden = true;
  setError("examError");
}

function renderFeedback(data) {
  const labels = { demonstrated: "Respuesta demostrada", partial: "Respuesta parcial", incorrect: "Respuesta no demostrada", unclear: "Respuesta no clara" };
  $("feedbackTitle").textContent = data.nextAction === "evaluation_error"
    ? "No se pudo evaluar la respuesta"
    : labels[data.verdict] || "Respuesta registrada";
  $("feedbackReason").textContent = data.reason || "";
  $("criteriaFeedback").innerHTML = (data.judged || []).map((criterion) => `
    <div class="criterion"><strong>${criterion.criterionId}</strong><small>${criterion.status}: ${criterion.evidence || "Sin detalle"}</small></div>
  `).join("");
  $("feedback").hidden = false;
}

async function startExam() {
  setError("setupError");
  const startButton = $("startButton");
  const provider = $("providerSelect").value;
  startButton.disabled = true;
  startButton.textContent = provider === "local" ? "Iniciando..." : "Generando y revisando...";
  try {
    const model = $("providerSelect").selectedOptions[0]?.dataset.model || null;
    const data = await request("/api/exam/start", { method: "POST", body: JSON.stringify({ courseId: $("courseSelect").value, provider, model }) });
    state.sessionId = data.sessionId;
    state.provider = provider;
    state.model = model;
    $("setup").hidden = true;
    $("result").hidden = true;
    $("exam").hidden = false;
    renderQuestion(data.currentQuestion, data.progress);
  } catch (error) { setError("setupError", error.message); }
  finally {
    startButton.disabled = false;
    startButton.textContent = "Iniciar examen";
  }
}

async function submitAnswer() {
  setError("examError");
  const responseText = $("answer").value.trim();
  if (!responseText) { setError("examError", "Escribe una respuesta antes de continuar."); return; }
  $("submitButton").disabled = true;
  try {
    const data = await request("/api/exam/answer", {
      method: "POST",
      body: JSON.stringify({ sessionId: state.sessionId, responseText, provider: state.provider, model: state.model, simulationStatus: $("simulationSelect").value })
    });
    renderFeedback(data);
    if (data.nextAction === "continue_exam") {
      state.nextQuestion = data.nextQuestion;
      $("answer").disabled = true;
      $("submitButton").hidden = true;
      if (data.nextQuestion) $("nextButton").hidden = false;
      else $("closeButton").hidden = false;
    } else {
      $("submitButton").disabled = false;
    }
  } catch (error) { $("submitButton").disabled = false; setError("examError", error.message); }
}

function showNextQuestion() {
  if (!state.nextQuestion) return;
  const next = state.nextQuestion;
  const currentNumber = next.number;
  renderQuestion(next, { current: currentNumber, total: next.total });
}

function listInto(id, values, emptyText) {
  $(id).innerHTML = values.length ? values.map((value) => `<li>${value}</li>`).join("") : `<li>${emptyText}</li>`;
}

function renderReport(data) {
  state.report = data;
  const exam = data.exam;
  $("resultTitle").textContent = `${data.course.title} · Examen ${exam.number}`;
  $("resultSummary").textContent = exam.coverageComplete
    ? "La cobertura requerida quedó demostrada."
    : `Se registraron ${exam.answeredCount} de ${exam.plannedCount} respuestas; todavía hay cobertura pendiente.`;
  listInto("demonstratedList", [...data.demonstratedItems, ...data.demonstratedBridges], "Todavía no hay elementos demostrados.");
  listInto("unresolvedList", [...data.unresolvedItems, ...data.unresolvedBridges], "No quedan elementos pendientes.");
  $("nextExamButton").hidden = exam.coverageComplete || (!data.unresolvedItems.length && !data.unresolvedBridges.length);
}

async function closeExam() {
  setError("examError");
  try {
    const data = await request("/api/exam/close", { method: "POST", body: JSON.stringify({ sessionId: state.sessionId }) });
    renderReport(data);
    $("exam").hidden = true;
    $("result").hidden = false;
  } catch (error) { setError("examError", error.message); }
}

async function nextExam() {
  setError("resultError");
  try {
    const data = await request("/api/exam/next", { method: "POST", body: JSON.stringify({ sessionId: state.sessionId }) });
    if (data.noExamNeeded) {
      $("resultSummary").textContent = "No hace falta otro examen: toda la cobertura está demostrada.";
      $("nextExamButton").hidden = true;
      return;
    }
    $("result").hidden = true;
    $("exam").hidden = false;
    renderQuestion(data.currentQuestion, data.progress);
  } catch (error) { setError("resultError", error.message); }
}

async function loadSetup() {
  try {
    const [catalog, config] = await Promise.all([request("/api/catalog"), request("/api/config")]);
    $("courseSelect").innerHTML = catalog.map((course) => `<option value="${course.id}">${course.title} · ${course.lessonCount} lecciones · ${course.firstExamQuestionCount} preguntas</option>`).join("");
    $("providerSelect").innerHTML = config.providers.map((provider) => `<option value="${provider.id}" data-model="${provider.model || ""}" ${provider.configured ? "" : "disabled"}>${provider.label}${provider.configured ? "" : " · no configurado"}</option>`).join("");
    $("providerSelect").value = "local";
    showProviderNote();
  } catch (error) { setError("setupError", error.message); $("startButton").disabled = true; }
  try {
    renderDatabaseStatus(await request("/api/database/status"));
  } catch {
    renderDatabaseStatus({ connected: false, message: "no se pudo comprobar la conexión." });
  }
}

$("providerSelect").addEventListener("change", showProviderNote);
$("startButton").addEventListener("click", startExam);
$("submitButton").addEventListener("click", submitAnswer);
$("nextButton").addEventListener("click", showNextQuestion);
$("closeButton").addEventListener("click", closeExam);
$("nextExamButton").addEventListener("click", nextExam);
$("restartButton").addEventListener("click", () => { $("result").hidden = true; $("setup").hidden = false; state.sessionId = null; });
loadSetup();
