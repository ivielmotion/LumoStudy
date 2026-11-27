import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildQuestionSet } from "./question-authoring.mjs";
import { createExamHistory, recordExam } from "./exam-history.mjs";
import { planFirstExam, planNextExam } from "./exam-planner.mjs";
import { closeExam, startExam } from "./exam-session.mjs";
import { presentQuestion } from "./question-presentation.mjs";
import { assertExpectedLessonFiles, discoverLessons } from "./source-loader.mjs";
import { demoCourses } from "../demo/courses.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sourcesRoot = process.argv[2] ? resolve(process.argv[2]) : join(repositoryRoot, "Recursos para Codex");

console.log("SMA DEFINITIVO — demostración independiente");
console.log(`Fuentes: ${sourcesRoot}`);

for (const course of demoCourses) {
  const courseRoot = join(sourcesRoot, course.folder);
  const lessons = await discoverLessons(courseRoot);
  assertExpectedLessonFiles(lessons, course.lessons.map((lesson) => lesson.fileName));
  const result = await buildQuestionSet({
    course,
    candidateProvider: async ({ round }) => round === 1 ? course.questions : []
  });
  if (result.rejected.length > 0 || !result.covered) {
    throw new Error(`${course.title}: la cobertura o las puertas de calidad no se completaron.`);
  }
  console.log(`\n${course.title}: ${lessons.length} lecciones, ${result.accepted.length} preguntas aceptadas`);
  for (const question of result.accepted) {
    const visible = presentQuestion({ course, question });
    console.log(`  ${visible.courseLabel} · ${visible.lessonLabel}`);
    console.log(`- ${question.id}: ${visible.prompt}`);
  }

  const firstPlan = planFirstExam({ course });
  const firstReport = closeExam(startExam({ course, plan: firstPlan }));
  const history = recordExam(createExamHistory(), firstReport);
  const nextPlan = planNextExam({ course, previousReport: firstReport, history });
  const repeatedIds = nextPlan.questions.filter((question) => firstReport.questionIds.includes(question.id));
  const repeatedScenarios = nextPlan.questions.filter((question) => firstReport.scenarioKeys.includes(question.scenarioKey));
  console.log(`  Flujo comprobado: examen 1 (${firstPlan.questions.length}) → cierre → examen 2 (${nextPlan.questions.length} preguntas nuevas)`);
  console.log(`  Repeticiones bloqueadas: ${repeatedIds.length === 0 && repeatedScenarios.length === 0 ? "sí" : "no"}`);
}
