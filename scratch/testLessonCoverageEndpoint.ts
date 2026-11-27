import { getCourseRepository } from "../server/persistence/persistenceGateway";
import { getLessonContextAndFingerprint } from "../server/routes/courseRoutes";

async function testAllLessonsCoverage() {
  console.log("=== VERIFICACIÓN FUNCIONAL DE COBERTURA EN LAS 4 LECCIONES ===");

  const courseId = "course-1786675171502-9c5vsw7t6";
  const courseRepo = getCourseRepository();

  const units = await courseRepo.getUnits(courseId);
  const allLessons: any[] = [];
  for (const u of units) {
    const lessons = await courseRepo.getLessons(courseId, u.id);
    allLessons.push(...lessons);
  }

  console.log(`Lecciones encontradas en repositorio: ${allLessons.length}\n`);

  for (let i = 0; i < allLessons.length; i++) {
    const l = allLessons[i];
    console.log(`--- LECCIÓN ${i + 1}: "${l.title}" (${l.id}) ---`);
    console.log(`- KnowledgeItems locales en lección: ${l.knowledgeItems?.length || 0}`);

    const contextData = await getLessonContextAndFingerprint(l.id);
    const { fingerprint } = contextData;
    const pckg = await courseRepo.getStudyPackage(courseId, l.id);

    let status = "missing";
    if (!pckg) {
      status = "missing";
    } else if (pckg.sourceKnowledgeFingerprint !== fingerprint) {
      status = "stale";
    } else {
      status = pckg.status;
    }

    console.log(`- Estado Paquete (/api/lessons/:id/study-package): "${status}"`);
    if (pckg) {
      console.log(`  - Package ID: ${pckg.id}`);
      console.log(`  - Versión Generador: ${pckg.generatorVersion}`);
      console.log(`  - Modelo: ${pckg.model}`);
      console.log(`  - Guías: ${pckg.guideEntries?.length || 0}`);
      console.log(`  - Actividades: ${pckg.activities?.length || 0}`);
    } else {
      console.log(`  - Actividades: 0 (Esperado: missing)`);
    }
    console.log("");
  }
}

testAllLessonsCoverage().catch(console.error);
