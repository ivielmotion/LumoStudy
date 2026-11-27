import fs from "fs";
import path from "path";

const relationalPath = path.resolve(process.cwd(), "server/data/migrations/courses.relational.json");
const coursesJsonPath = path.resolve(process.cwd(), "server/data/courses.json");

function auditLessons() {
  console.log("=== AUDITORÍA ESTRUCTURAL DE LAS 4 LECCIONES DE LUMOSTUDY ===");

  const relData = JSON.parse(fs.readFileSync(relationalPath, "utf8"));
  const coursesData = JSON.parse(fs.readFileSync(coursesJsonPath, "utf8"));

  const course = coursesData.courses[0];
  console.log(`Curso: "${course.title}" (${course.id})`);

  const lessons = coursesData.lessons || [];
  console.log(`Lecciones Totales: ${lessons.length}\n`);

  const relTables = relData.tables;

  lessons.forEach((l: any, idx: number) => {
    console.log(`--- LECCIÓN ${idx + 1}: "${l.title}" (ID: ${l.id}) ---`);

    // Knowledge Items locales en courses.json
    const localKisJson = l.knowledgeItems || [];
    
    // Knowledge Items en artefacto relacional
    const relLkis = (relTables.lessonKnowledgeItems || []).filter((ki: any) => ki.lessonId === l.id);

    console.log(`- KnowledgeItems (courses.json): ${localKisJson.length}`);
    console.log(`- KnowledgeItems (relational artifact): ${relLkis.length}`);

    // StudyPackages en courses.json
    const packagesInJson = (coursesData.studyPackages || []).filter((p: any) => p.lessonId === l.id);

    // StudyPackages en artefacto relacional
    const relPackages = (relTables.studyPackages || []).filter((p: any) => p.lessonId === l.id);

    console.log(`- StudyPackage en courses.json: ${packagesInJson.length > 0 ? `ID ${packagesInJson[0].id} (Status: ${packagesInJson[0].status})` : 'AUSENTE'}`);
    console.log(`- StudyPackage en artefacto relacional: ${relPackages.length > 0 ? `ID ${relPackages[0].id} (Status: ${relPackages[0].status})` : 'AUSENTE'}`);

    if (relPackages.length > 0) {
      const p = relPackages[0];
      const activities = Array.isArray(p.activities) ? p.activities : (typeof p.activities === 'string' ? JSON.parse(p.activities) : []);
      const guideEntries = Array.isArray(p.guideEntries) ? p.guideEntries : (typeof p.guideEntries === 'string' ? JSON.parse(p.guideEntries) : []);
      console.log(`  - Generator Version: ${p.generatorVersion}`);
      console.log(`  - Model: ${p.model}`);
      console.log(`  - Guide Entries: ${guideEntries.length}`);
      console.log(`  - Actividades Didácticas: ${activities.length}`);
    } else {
      console.log(`  - Actividades Didácticas: 0`);
    }
    console.log("");
  });
}

auditLessons();
