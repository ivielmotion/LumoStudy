import fs from "fs";
import path from "path";
import { CourseMutex } from "../server/data/coursePersistenceLock";
import { getLessonContextAndFingerprint } from "../server/routes/courseRoutes";
import { StudyPackageGenerator } from "../server/study/studyPackageGenerator";
import { getCourseRepository, getCourseWriteRepository } from "../server/persistence/persistenceGateway";

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    const key = parts[0].trim();
    const val = parts.slice(1).join("=").replace(/['"]/g, "").trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function runControlledGeneration() {
  console.log("=== FASE 9 BLOQUE T: GENERACIÓN CONTROLADA DE PAQUETES (LECCIONES 1 - 3) ===");
  loadEnv();

  const courseId = "course-1786675171502-9c5vsw7t6";
  const courseRepo = getCourseRepository();
  const writeRepo = getCourseWriteRepository();

  const targetLessons = [
    { num: 1, id: "lesson-1786675202238-fec5fud3r", title: "1 Los fundamentos de la publicidad", expectedKiCount: 13 },
    { num: 2, id: "lesson-1786675262963-qw0tdu2ag", title: "2 Reglas y brief 1", expectedKiCount: 10 },
    { num: 3, id: "lesson-1786676207253-xgo0vvzs2", title: "3 Reglas y brief 2", expectedKiCount: 27 }
  ];

  const lesson4Id = "lesson-1786677460148-4cfws35x0";

  // ETAPA 1: PREVALIDACIÓN
  console.log("\n--- ETAPA 1: PREVALIDACIÓN ---");
  for (const item of targetLessons) {
    const contextData = await getLessonContextAndFingerprint(item.id);
    const kiCount = contextData.lesson.knowledgeItems?.length || 0;
    if (kiCount !== item.expectedKiCount) {
      throw new Error(`[PREVAL] Conteo de KI no coincide para ${item.title}. Esperado: ${item.expectedKiCount}, Real: ${kiCount}`);
    }
    const pkg = await courseRepo.getStudyPackage(courseId, item.id);
    if (pkg) {
      console.log(`[PREVAL] AVISO: Lección ${item.num} ya tiene un paquete (Status: ${pkg.status})`);
    } else {
      console.log(`[PREVAL] Lección ${item.num} '${item.title}': KIs=${kiCount}, Paquete=missing (OK)`);
    }
  }

  // Verificar Lección 4
  const pkg4 = await courseRepo.getStudyPackage(courseId, lesson4Id);
  if (!pkg4 || pkg4.status !== "ready") {
    throw new Error(`[PREVAL] Lección 4 debe estar 'ready' antes de comenzar. Estado actual: ${pkg4?.status || 'missing'}`);
  }
  const activities4Count = (pkg4.activities || []).length;
  console.log(`[PREVAL] Lección 4 'Investigación': Paquete=ready, Actividades=${activities4Count} (OK)`);

  // ETAPA 2: GENERACIÓN SEQUENCIAL CONTROLADA (LECCIONES 1 -> 2 -> 3)
  console.log("\n--- ETAPA 2: GENERACIÓN SEQUENCIAL CONTROLADA ---");

  const results: any[] = [];

  for (const item of targetLessons) {
    console.log(`\n==================================================`);
    console.log(`>>> GENERANDO PAQUETE PARA LECCIÓN ${item.num}: "${item.title}" (${item.id})`);
    console.log(`==================================================`);

    const startTime = Date.now();

    const generatedPkg = await CourseMutex.run(courseId, async () => {
      const initialContext = await getLessonContextAndFingerprint(item.id);
      const generator = new StudyPackageGenerator();

      console.log(`- Solicitando inferencia a OpenRouter usando model: google/gemini-3.6-flash...`);
      const pkg = await generator.generate(
        courseId,
        item.id,
        initialContext.lesson.knowledgeItems || [],
        initialContext.contextItems,
        initialContext.contextRelations,
        initialContext.fingerprint
      );

      const finalContext = await getLessonContextAndFingerprint(item.id);
      if (finalContext.fingerprint !== initialContext.fingerprint) {
        pkg.status = "stale";
        pkg.sourceKnowledgeFingerprint = finalContext.fingerprint;
        pkg.errorMessage = "El conocimiento de la lección cambió durante la generación.";
      }

      console.log(`- Persistiendo paquete resultante (ID: ${pkg.id}, Status: ${pkg.status})...`);
      await writeRepo.saveStudyPackage(courseId, pkg);
      return pkg;
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`- Generación completada en ${duration}s.`);

    // ETAPA 3: REGLA DE DETENCIÓN ANTE ERROR
    if (generatedPkg.status !== "ready") {
      throw new Error(`[DETENCIÓN] La lección ${item.num} no quedó en estado 'ready'. Estado actual: '${generatedPkg.status}'. Error: ${generatedPkg.errorMessage || 'Ninguno'}`);
    }

    // Confirmación remota
    const persistedPkg = await courseRepo.getStudyPackage(courseId, item.id);
    if (!persistedPkg || persistedPkg.status !== "ready") {
      throw new Error(`[DETENCIÓN] El paquete de la lección ${item.num} no se encontró en la persistencia con estado 'ready'.`);
    }

    const guideEntries = persistedPkg.guideEntries || [];
    const activities = persistedPkg.activities || [];
    const coverage = persistedPkg.coverage || {};

    const coverageAny = (persistedPkg.coverage || {}) as any;
    const uncoveredPractice = coverageAny.practiceUncoveredKnowledgeItemIds || [];
    const uncoveredImportant = coverageAny.importantUncoveredKnowledgeItemIds || [];

    if (uncoveredPractice.length > 0 || uncoveredImportant.length > 0) {
      throw new Error(`[DETENCIÓN] La lección ${item.num} tiene cobertura incompleta. Cobertura práctica no cubierta: ${uncoveredPractice.length}, Importantes no cubiertos: ${uncoveredImportant.length}`);
    }

    if (activities.length === 0) {
      throw new Error(`[DETENCIÓN] La lección ${item.num} generó 0 actividades didácticas.`);
    }

    console.log(`[EXITO] Lección ${item.num} VERIFICADA:`);
    console.log(`  - Package ID: ${persistedPkg.id}`);
    console.log(`  - Generator Version: ${persistedPkg.generatorVersion}`);
    console.log(`  - Model: ${persistedPkg.model}`);
    console.log(`  - Guide Entries: ${guideEntries.length} (KIs: ${item.expectedKiCount})`);
    console.log(`  - Actividades Didácticas Totales: ${activities.length}`);
    console.log(`  - Cobertura Total KIs: ${coverageAny.totalKnowledgeItemIds?.length || 0}`);
    console.log(`  - KIs Práctica No Cubiertos: ${uncoveredPractice.length}`);
    console.log(`  - KIs Importantes No Cubiertos: ${uncoveredImportant.length}`);

    results.push({
      lessonNum: item.num,
      lessonId: item.id,
      title: item.title,
      packageId: persistedPkg.id,
      status: persistedPkg.status,
      guideEntriesCount: guideEntries.length,
      activitiesCount: activities.length,
      duration
    });
  }

  // Verificación final de Lección 4 (asegurar que no cambió)
  console.log("\n--- VERIFICACIÓN POSTERIOR DE LECCIÓN 4 ---");
  const pkg4Post = await courseRepo.getStudyPackage(courseId, lesson4Id);
  if (!pkg4Post || pkg4Post.status !== "ready" || (pkg4Post.activities || []).length !== activities4Count) {
    throw new Error(`[ERROR] La Lección 4 fue alterada durante el proceso. Actividades esperadas: ${activities4Count}, Actuales: ${(pkg4Post?.activities || []).length}`);
  }
  console.log(`[OK] Lección 4 intacata y conservando sus ${activities4Count} actividades didácticas.`);

  console.log("\n=== TODAS LAS 3 LECCIONES FUERON GENERADAS Y VERIFICADAS CON ÉXITO ===");
  console.table(results);
}

runControlledGeneration().catch((err) => {
  console.error("\n[FALLO EN GENERACIÓN CONTROLADA]:", err.message);
  process.exit(1);
});
