import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";

export async function discoverLessons(courseRoot) {
  const entries = await readdir(courseRoot, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === ".txt")
    .sort((left, right) => left.name.localeCompare(right.name, "es", { numeric: true }));

  if (files.length === 0) {
    throw new Error(`No se encontraron lecciones TXT en ${courseRoot}`);
  }

  return Promise.all(files.map(async (file, index) => ({
    id: `lesson-${index + 1}`,
    fileName: file.name,
    path: join(courseRoot, file.name),
    text: await readFile(join(courseRoot, file.name), "utf8")
  })));
}

export function makeSourceIndex(lessons) {
  return new Map(lessons.map((lesson) => [lesson.id, lesson]));
}

export function assertExpectedLessonFiles(lessons, expectedFileNames) {
  const available = new Set(lessons.map((lesson) => lesson.fileName));
  const missing = expectedFileNames.filter((fileName) => !available.has(fileName));
  if (missing.length > 0) {
    throw new Error(`Faltan lecciones esperadas: ${missing.join(", ")}`);
  }
}
