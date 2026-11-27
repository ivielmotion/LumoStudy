export function presentQuestion({ course, question }) {
  if (!course?.title) throw new Error("No se puede mostrar una pregunta sin curso.");
  const lessonById = new Map((course.lessons || []).map((lesson) => [lesson.id, lesson]));
  const lessons = (question.sourceLessonIds || []).map((lessonId) => lessonById.get(lessonId)).filter(Boolean);
  if (lessons.length === 0) throw new Error("No se puede mostrar una pregunta sin lección relacionada.");

  return {
    courseLabel: `Curso: ${course.title}`,
    lessonLabel: lessons.length === 1 ? `Lección: ${lessons[0].title}` : `Lecciones: ${lessons.map((lesson) => lesson.title).join(" · ")}`,
    prompt: question.prompt,
    format: question.format,
    choices: question.choices || []
  };
}
