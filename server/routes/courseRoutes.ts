import { Router } from "express";
import crypto from "crypto";
import * as pdfParse from "pdf-parse";
import { validateStudyActivityOutcome } from "../study/masteryDomain";
import { buildCourseLearningState } from "../study/courseLearningState";
import { analyzeLesson, getAIProvider, segmentText } from "../knowledge/lessonAnalyzer";
import type { SourceMaterialAuditMetadata } from "../knowledge/lessonOmissionAudit";
import { processLessonKnowledge } from "../knowledge/courseKnowledgeOrchestrator";
import {
  StudyPackageGenerator,
  calculateLessonFingerprint,
  GENERATOR_VERSION
} from "../study/studyPackageGenerator";
import { CourseMutex } from "../data/coursePersistenceLock";
import { selectStudySessionActivities } from "../study/studySessionSelector";
import {
  getCourseRepository,
  getCourseWriteRepository,
  getCourseIdForLesson,
  getCourseIdForUnit,
  getCourseIdForMaterial,
  getCourseIdForFragment,
  getPersistenceMode
} from "../persistence/persistenceGateway";
import {
  Lesson,
  StudyPackage,
  StudyPackageDeliveryState,
  StudyActivityOutcome,
  SRSSummary
} from "../../src/types";
import reviewRoutes from "./reviewRoutes";
import { filterCourseKnowledgeToEssential } from "../study/learningDesignScope";
import { getSmaUnitIdForMaterial, invalidateSmaExamForUnit } from "../sma/invalidation";

const router = Router();
router.use(reviewRoutes);

// Reutiliza en memoria el paquete que acaba de prepararse. La base de datos
// sigue siendo la fuente permanente; esta caché solo evita repetir lecturas
// lentas durante la navegación inmediata del usuario.
const studyPackageRuntimeCache = new Map<string, StudyPackage>();
const lessonCourseRuntimeCache = new Map<string, string>();

async function resolveCourseIdForLesson(lessonId: string): Promise<string | undefined> {
  const cachedCourseId = lessonCourseRuntimeCache.get(lessonId);
  if (cachedCourseId) return cachedCourseId;

  const courseId = await getCourseIdForLesson(lessonId);
  if (courseId) lessonCourseRuntimeCache.set(lessonId, courseId);
  return courseId;
}

// --- HELPERS INTERNOS ASÍNCRONOS ---
async function getLessonById(courseId: string, lessonId: string): Promise<Lesson | undefined> {
  const courseRepo = getCourseRepository();
  // La lección ya tiene un identificador único. Buscar primero de forma
  // directa evita recorrer todas las unidades y lecciones por red.
  return courseRepo.getLesson(courseId, lessonId);
}

async function findLesson(lessonId: string): Promise<{ lesson: Lesson; courseId: string } | undefined> {
  const courseId = await resolveCourseIdForLesson(lessonId);
  if (!courseId) return undefined;
  const lesson = await getLessonById(courseId, lessonId);
  if (!lesson) return undefined;
  return { lesson, courseId };
}

async function invalidateSmaExamAfterUnitChange(courseId: string, unitId: string): Promise<void> {
  try {
    await invalidateSmaExamForUnit(courseId, unitId);
  } catch (error) {
    // The hierarchy mutation already succeeded. The workspace performs a
    // second structural check, so a temporary invalidation failure cannot
    // leave the old package usable silently.
    console.error("No se pudo marcar como desactualizado el examen SMA:", error);
  }
}

async function getSrsPriorityLessonKnowledgeItemIds(
  courseId: string,
  lessonId: string
): Promise<Set<string>> {
  const repo = getCourseRepository();
  const [summary, courseKnowledge] = await Promise.all([
    getScopedSRSSummary(courseId, "default-profile", undefined, lessonId),
    repo.getCourseKnowledge(courseId)
  ]);
  const dueConceptIds = new Set(
    summary.items
      .filter(item => item.status === "new" || item.status === "due")
      .map(item => item.courseKnowledgeItemId)
  );
  const priorityIds = new Set<string>();
  for (const item of courseKnowledge?.items || []) {
    if (!dueConceptIds.has(item.id)) continue;
    for (const evidence of item.evidence || []) {
      if (evidence.lessonId === lessonId) priorityIds.add(evidence.lessonKnowledgeItemId);
    }
    if (item.id === lessonId) priorityIds.add(item.id);
  }
  return priorityIds;
}

async function getScopedSRSSummary(
  courseId: string,
  profileId: string,
  unitId?: string,
  lessonId?: string
): Promise<SRSSummary> {
  const repo = getCourseRepository();
  const summary = await repo.getSRSSummary(courseId, profileId);
  if (!unitId && !lessonId) return summary;

  const [courseKnowledge, studyPackages] = await Promise.all([
    repo.getCourseKnowledge(courseId),
    repo.getStudyPackagesForCourse(courseId)
  ]);
  const allowedLessonIds = new Set<string>();

  if (lessonId) {
    const lesson = await repo.getLesson(courseId, lessonId);
    if (lesson && (!unitId || lesson.unitId === unitId)) {
      allowedLessonIds.add(lesson.id);
    }
  } else if (unitId) {
    const lessons = await repo.getLessons(courseId, unitId);
    for (const lesson of lessons) allowedLessonIds.add(lesson.id);
  }

  const scopedCourseKnowledge = courseKnowledge
    ? filterCourseKnowledgeToEssential(courseKnowledge, studyPackages, allowedLessonIds)
    : undefined;
  const allowedCourseKnowledgeItemIds = new Set(
    scopedCourseKnowledge?.items.map(item => item.id) || []
  );
  const scopedItems = summary.items.filter(item =>
    allowedCourseKnowledgeItemIds.has(item.courseKnowledgeItemId)
  );
  const dueItems = scopedItems.filter(item => item.status === "due" || item.status === "new");
  const nextDueAt = dueItems
    .map(item => item.nextReviewAt)
    .filter(Boolean)
    .sort()[0];

  return {
    ...summary,
    totalConcepts: scopedItems.length,
    newCount: scopedItems.filter(item => item.status === "new").length,
    dueCount: dueItems.length,
    learningCount: scopedItems.filter(item => item.status === "learning").length,
    masteredCount: scopedItems.filter(item => item.status === "mastered").length,
    nextDueAt,
    items: scopedItems
  };
}

export async function getLessonContextAndFingerprint(
  lessonId: string,
  knownCourseId?: string,
  generatorVersion: string = GENERATOR_VERSION
) {
  const courseId = knownCourseId || await resolveCourseIdForLesson(lessonId);
  if (!courseId) {
    throw new Error(`No se pudo obtener el ID de curso para la lección: ${lessonId}`);
  }
  const courseRepo = getCourseRepository();
  const [lesson, courseKnowledge, allRelations] = await Promise.all([
    getLessonById(courseId, lessonId),
    courseRepo.getCourseKnowledge(courseId),
    courseRepo.getKnowledgeRelations(courseId)
  ]);
  if (!lesson) {
    throw new Error(`Lección no encontrada: ${lessonId}`);
  }

  const contextItems = courseKnowledge
    ? courseKnowledge.items.filter(item => item.evidence.some(ev => ev.lessonId === lessonId))
    : [];

  const contextItemIds = new Set(contextItems.map(item => item.id));
  const contextRelations = allRelations.filter(rel =>
    rel.originLessonId === lessonId ||
    contextItemIds.has(rel.sourceItemId) ||
    contextItemIds.has(rel.targetItemId)
  );

  const fingerprint = calculateLessonFingerprint(
    lesson.knowledgeItems || [],
    contextItems,
    contextRelations,
    generatorVersion
  );

  return { fingerprint, contextItems, contextRelations, courseId, lesson };
}

/**
 * Prepara y guarda las actividades antes de que el usuario abra la lección.
 * Así la entrada al modo de estudio no depende de una llamada de IA en ese momento.
 */
async function generateAndSaveStudyPackage(
  courseId: string,
  lessonId: string,
  cacheForImmediateNavigation = false
): Promise<StudyPackage> {
  return CourseMutex.run(courseId, async () => {
    const courseRepo = getCourseRepository();
    const [initialContext, previousPackage] = await Promise.all([
      getLessonContextAndFingerprint(lessonId, courseId),
      courseRepo.getStudyPackage(courseId, lessonId)
    ]);
    const generator = new StudyPackageGenerator();

    const generatedPackage = await generator.generate(
      courseId,
      lessonId,
      initialContext.lesson.knowledgeItems || [],
      initialContext.contextItems,
      initialContext.contextRelations,
      initialContext.fingerprint
    );

    const finalContext = await getLessonContextAndFingerprint(lessonId, courseId);
    if (finalContext.fingerprint !== initialContext.fingerprint) {
      generatedPackage.status = "stale";
      generatedPackage.sourceKnowledgeFingerprint = finalContext.fingerprint;
      generatedPackage.errorMessage = "El conocimiento de la lección cambió durante la generación.";
    }

    const writeRepo = getCourseWriteRepository();
    const shouldPreservePreviousReady = generatedPackage.status !== "ready" && previousPackage?.status === "ready";
    if (!shouldPreservePreviousReady) {
      await writeRepo.saveStudyPackage(courseId, generatedPackage);
    }
    if (cacheForImmediateNavigation && generatedPackage.status === "ready") {
      studyPackageRuntimeCache.set(lessonId, generatedPackage);
    } else if (cacheForImmediateNavigation && shouldPreservePreviousReady && previousPackage) {
      studyPackageRuntimeCache.set(lessonId, previousPackage);
    }
    return generatedPackage;
  });
}

/**
 * Comprobación rápida para el caso normal: si el paquete se generó después
 * del último material válido, no hace falta reconstruir todo el conocimiento
 * del curso solo para abrir una lección.
 */
async function isStudyPackageFreshForMaterials(
  courseId: string,
  lessonId: string,
  studyPackage: StudyPackage
): Promise<boolean> {
  if (
    studyPackage.status !== "ready" ||
    !studyPackage.generatedAt ||
    studyPackage.generatorVersion !== GENERATOR_VERSION
  ) return false;

  const materials = await getCourseRepository().getMaterialsForLesson(courseId, lessonId);
  if (materials.length === 0 || materials.some(material => material.status === "error")) return false;

  const latestMaterialAt = materials.reduce((latest, material) => {
    return material.uploadedAt > latest ? material.uploadedAt : latest;
  }, "");

  return latestMaterialAt <= studyPackage.generatedAt;
}

/**
 * Deja preparada la primera lección válida del curso seleccionado. No recorre
 * todos los cursos ni genera actividades: solo reutiliza un paquete ya
 * guardado para que el primer clic no tenga que esperar a la base de datos.
 */
async function preloadFirstReadyStudyPackage(
  courseId: string,
  units: Array<{ lessons?: Array<{ id: string; materials?: Array<{ uploadedAt: string; status?: string }> }> }>,
  preferredLessonId?: string
): Promise<void> {
  const lessons = units.flatMap(unit => unit.lessons || []);
  const hasReadyMaterial = (candidate: { materials?: Array<{ status?: string }> }) =>
    candidate.materials?.some(material => !material.status || material.status === "ready");
  const lesson = lessons.find(candidate => candidate.id === preferredLessonId && hasReadyMaterial(candidate))
    || lessons.find(candidate => hasReadyMaterial(candidate));

  if (!lesson) return;

  const studyPackage = await getCourseRepository().getStudyPackage(courseId, lesson.id);
  if (!studyPackage || studyPackage.status !== "ready" || !studyPackage.generatedAt) return;
  // Nunca precargar un paquete generado con reglas antiguas. En particular,
  // los paquetes previos podían tratar ejemplos/casos como tarjetas SRS.
  if (studyPackage.generatorVersion !== GENERATOR_VERSION) return;

  const latestMaterialAt = (lesson.materials || []).reduce(
    (latest, material) => material.uploadedAt > latest ? material.uploadedAt : latest,
    ""
  );

  if (latestMaterialAt <= studyPackage.generatedAt) {
    studyPackageRuntimeCache.set(lesson.id, studyPackage);
  }
}

// --- ENDPOINTS ---

// Listar todos los cursos
router.get("/courses", async (req, res) => {
  try {
    const courseRepo = getCourseRepository();
    const courses = await courseRepo.getCourses();
    res.json(courses);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Obtener jerarquía completa de un curso
router.get("/courses/:courseId/hierarchy", async (req, res) => {
  try {
    const { courseId } = req.params;
    const courseRepo = getCourseRepository();
    const course = await courseRepo.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: "Curso no encontrado" });
    }
    const units = await courseRepo.getUnits(courseId);
    const unitsWithLessons = await Promise.all(units.map(async u => ({
      ...u,
      lessons: await courseRepo.getLessons(courseId, u.id)
    })));
    const preferredLessonId = typeof req.query.preloadLessonId === "string"
      ? req.query.preloadLessonId
      : undefined;
    await preloadFirstReadyStudyPackage(courseId, unitsWithLessons, preferredLessonId);
    res.json({
      ...course,
      units: unitsWithLessons
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Crear un nuevo curso
router.post("/courses", async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res.status(400).json({ error: "El título es obligatorio" });
    }
    const writeRepo = getCourseWriteRepository();
    const newCourse = await writeRepo.createCourse(title, description);
    res.status(201).json(newCourse);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Renombrar un curso
router.patch("/courses/:courseId", async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "El título es obligatorio" });
    }
    const writeRepo = getCourseWriteRepository();
    const updatedCourse = await writeRepo.renameCourse(courseId, title);
    res.json(updatedCourse);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar un curso
router.delete("/courses/:courseId", async (req, res) => {
  try {
    const { courseId } = req.params;
    await CourseMutex.run(courseId, async () => {
      const writeRepo = getCourseWriteRepository();
      await writeRepo.deleteCourse(courseId);
    });
    studyPackageRuntimeCache.clear();
    lessonCourseRuntimeCache.clear();
    res.json({ success: true, message: "Curso eliminado con éxito" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Crear una unidad en un curso
router.post("/courses/:courseId/units", async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "El título de la unidad es obligatorio" });
    }
    const courseRepo = getCourseRepository();
    const course = await courseRepo.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: "Curso no encontrado" });
    }
    const writeRepo = getCourseWriteRepository();
    const newUnit = await writeRepo.createUnit(courseId, title);
    res.status(201).json(newUnit);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Renombrar una unidad
router.patch("/units/:unitId", async (req, res) => {
  try {
    const { unitId } = req.params;
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "El título es obligatorio" });
    }
    const courseId = await getCourseIdForUnit(unitId);
    if (!courseId) {
      return res.status(404).json({ error: "Unidad no encontrada" });
    }
    const writeRepo = getCourseWriteRepository();
    const updatedUnit = await writeRepo.renameUnit(courseId, unitId, title);
    res.json(updatedUnit);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar una unidad
router.delete("/units/:unitId", async (req, res) => {
  try {
    const { unitId } = req.params;
    const courseId = await getCourseIdForUnit(unitId);
    if (courseId) {
      await CourseMutex.run(courseId, async () => {
        const writeRepo = getCourseWriteRepository();
        await writeRepo.deleteUnit(courseId, unitId);
      });
    } else {
      return res.status(404).json({ error: "Unidad no encontrada" });
    }
    // La unidad puede contener varias lecciones; invalidar todo evita dejar
    // paquetes antiguos en memoria después de una eliminación estructural.
    studyPackageRuntimeCache.clear();
    lessonCourseRuntimeCache.clear();
    res.json({ success: true, message: "Unidad eliminada con éxito" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Crear una lección en una unidad
router.post("/units/:unitId/lessons", async (req, res) => {
  try {
    const { unitId } = req.params;
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "El título de la lección es obligatorio" });
    }
    const courseId = await getCourseIdForUnit(unitId);
    if (!courseId) {
      return res.status(404).json({ error: "Unidad no encontrada" });
    }
    const writeRepo = getCourseWriteRepository();
    const newLesson = await writeRepo.createLesson(courseId, unitId, title);
    await invalidateSmaExamAfterUnitChange(courseId, unitId);
    res.status(201).json(newLesson);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Renombrar una lección
router.patch("/lessons/:lessonId", async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "El título es obligatorio" });
    }
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (!courseId) {
      return res.status(404).json({ error: "Lección no encontrada" });
    }
    const writeRepo = getCourseWriteRepository();
    const updatedLesson = await writeRepo.renameLesson(courseId, lessonId, title);
    const renamedLesson = await getLessonById(courseId, lessonId);
    if (renamedLesson) await invalidateSmaExamAfterUnitChange(courseId, renamedLesson.unitId);
    res.json(updatedLesson);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar una lección
router.delete("/lessons/:lessonId", async (req, res) => {
  try {
    const { lessonId } = req.params;
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (courseId) {
      const lessonBeforeDelete = await getLessonById(courseId, lessonId);
      await CourseMutex.run(courseId, async () => {
        const writeRepo = getCourseWriteRepository();
        await writeRepo.deleteLesson(courseId, lessonId);
      });
      if (lessonBeforeDelete) await invalidateSmaExamAfterUnitChange(courseId, lessonBeforeDelete.unitId);
    } else {
      return res.status(404).json({ error: "Lección no encontrada" });
    }
    studyPackageRuntimeCache.delete(lessonId);
    lessonCourseRuntimeCache.delete(lessonId);
    res.json({ success: true, message: "Lección eliminada con éxito" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Subir y analizar material para una lección
router.post("/lessons/:lessonId/materials", async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { fileName, fileType, fileContentBase64, textContent } = req.body;

    const resolved = await findLesson(lessonId);
    if (!resolved) {
      return res.status(404).json({ error: "Lección no encontrada" });
    }
    const { lesson, courseId } = resolved;
    // El material nuevo cambia el contenido de la lección. El paquete viejo
    // no se puede reutilizar mientras se prepara el nuevo.
    studyPackageRuntimeCache.delete(lessonId);

    let extractedText = "";

    if (textContent && textContent.trim().length > 0) {
      extractedText = textContent;
    } else if (fileContentBase64) {
      const buffer = Buffer.from(fileContentBase64, "base64");
      if (fileType === "application/pdf" || fileName?.endsWith(".pdf")) {
        try {
          const parseFn = (pdfParse as unknown as { default?: (b: Buffer) => Promise<{ text: string }>; (b: Buffer): Promise<{ text: string }> });
          const pdfData = typeof parseFn.default === 'function' ? await parseFn.default(buffer) : await parseFn(buffer);
          extractedText = pdfData.text;
        } catch (pdfErr) {
          console.error("Error parsing PDF file in CourseRoutes:", pdfErr);
          extractedText = buffer.toString("utf-8");
        }
      } else {
        extractedText = buffer.toString("utf-8");
      }
    }

    if (!extractedText || extractedText.trim().length < 20) {
      return res.status(400).json({
        error: "El material no contiene suficiente texto legible (mínimo 20 caracteres).",
      });
    }

    const writeRepo = getCourseWriteRepository();
    const courseRepo = getCourseRepository();

    let material;
    try {
      material = await writeRepo.addSourceMaterial(courseId, lessonId, fileName, fileName, fileType || "text/plain", extractedText);
    } catch (dupErr: any) {
      if (dupErr.message?.startsWith("DUPLICATE_MATERIAL:") || dupErr.message?.includes("ya existe en esta lección")) {
        const existingMats = await courseRepo.getMaterialsForLesson(courseId, lessonId);
        const found = existingMats.find(m => m.title === fileName);
        return res.status(409).json({ error: "DUPLICATE_MATERIAL", existingMaterialId: found?.id || "unknown" });
      }
      throw dupErr;
    }

    await invalidateSmaExamAfterUnitChange(courseId, lesson.unitId);

    const fragments = segmentText(material.id, lessonId, extractedText);
    await writeRepo.saveFragments(courseId, lessonId, fragments);

    const allFragments = await courseRepo.getFragmentsForLesson(courseId, lessonId);

    const materialIdsInFragments: string[] = [];
    for (const f of allFragments) {
      if (f.materialId === material.id && !materialIdsInFragments.includes(f.materialId)) {
        materialIdsInFragments.push(f.materialId);
      }
    }
    for (const f of allFragments) {
      if (!materialIdsInFragments.includes(f.materialId)) {
        materialIdsInFragments.push(f.materialId);
      }
    }

    const lessonMaterials = await courseRepo.getMaterialsForLesson(courseId, lessonId);

    const sourceMaterials: SourceMaterialAuditMetadata[] = materialIdsInFragments.map(matId => {
      const foundMat = lessonMaterials.find(m => m.id === matId);
      if (!foundMat) {
        throw new Error(`SourceMaterial no encontrado para el materialId: ${matId}`);
      }
      return {
        materialId: foundMat.id,
        fileName: foundMat.fileName
      };
    });

    const annotatedText = allFragments.map(f => {
      return `[FRAGMENT_ID: ${f.id}]\n${f.text}\n[END_FRAGMENT]`;
    }).join("\n\n");

    const validFragmentIds = allFragments.map(f => f.id);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.warn(`[CourseRoutes] Timeout de 420s alcanzado para lección ${lessonId}. Abortando petición de IA.`);
      controller.abort("AI_PROVIDER_TIMEOUT");
    }, 420000);

    const onClientClose = () => {
      console.warn(`[CourseRoutes] Conexión cerrada por el cliente. Abortando procesamiento de IA.`);
      clearTimeout(timeoutId);
      controller.abort("CLIENT_CANCELLED");
    };

    res.on("close", onClientClose);

    try {
      const provider = getAIProvider();
      const analysisResult = await analyzeLesson({
        lessonId,
        fileName,
        textContent: annotatedText,
        validFragmentIds,
        sourceMaterials,
        sourceFragments: allFragments
      }, provider, controller.signal);

      await processLessonKnowledge({
        lessonId,
        materialId: material.id,
        analysisResult,
        validFragmentIds,
        provider,
        signal: controller.signal
      });

      // La preparación pesada se hace aquí, una sola vez, antes de que el
      // usuario entre a la lección. Al abrirla después, el paquete ya está listo.
      const studyPackage = await generateAndSaveStudyPackage(courseId, lessonId, true);
      let preparedSession: { session: any } | undefined;
      try {
        preparedSession = await createAndSaveStudySession(courseId, lessonId);
      } catch (sessionError) {
        // La lección y sus actividades siguen siendo válidas aunque falle
        // solo la precarga de la sesión; el cliente puede reintentarlo al abrir.
        console.error("No se pudo precargar la sesión de estudio:", sessionError);
      }

      clearTimeout(timeoutId);
      res.off("close", onClientClose);

      const updatedLesson = await getLessonById(courseId, lessonId);

      res.json({
        success: true,
        material: {
          id: material.id,
          title: material.title,
          fileName: material.fileName,
          uploadedAt: material.uploadedAt
        },
        lesson: updatedLesson,
        studyPackage,
        studySession: preparedSession?.session
      });

    } catch (err: any) {
      clearTimeout(timeoutId);
      res.off("close", onClientClose);
      await writeRepo.updateMaterialStatus(courseId, material.id, "error");

      if (err.name === "AbortError" || controller.signal.aborted) {
        const reason = controller.signal.reason || "CLIENT_CANCELLED";
        if (reason === "AI_PROVIDER_TIMEOUT") {
          return res.status(504).json({ error: "AI_PROVIDER_TIMEOUT" });
        }
        return res.status(499).json({ error: "CLIENT_CANCELLED" });
      }
      throw err;
    }

  } catch (err: any) {
    console.error("Error processing material in CourseRoutes:", err);
    res.status(500).json({ error: err.message });
  }
});

// Eliminar un material
router.delete("/materials/:materialId", async (req, res) => {
  try {
    const { materialId } = req.params;
    const courseId = await getCourseIdForMaterial(materialId);
    if (!courseId) {
      return res.status(404).json({ error: "Material no encontrado" });
    }
    const unitId = await getSmaUnitIdForMaterial(courseId, materialId);
    const result = await CourseMutex.run(courseId, async () => {
      const writeRepo = getCourseWriteRepository();
      return writeRepo.deleteMaterial(courseId, materialId);
    });
    if (!result.deleted) {
      return res.status(403).json({ error: result.reason });
    }
    // No necesitamos averiguar aquí qué lección contenía el material: borrar
    // todo el caché es pequeño y garantiza que no se reutilice un paquete viejo.
    studyPackageRuntimeCache.clear();
    if (result.deleted && unitId) await invalidateSmaExamAfterUnitChange(courseId, unitId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Obtener el contenido de un fragmento por su ID
router.get("/fragments/:fragmentId", async (req, res) => {
  try {
    const { fragmentId } = req.params;
    const courseId = await getCourseIdForFragment(fragmentId);
    if (!courseId) {
      return res.status(404).json({ error: "Fragmento no encontrado" });
    }
    const courseRepo = getCourseRepository();
    const fragment = await courseRepo.getFragment(courseId, fragmentId);
    if (!fragment) {
      return res.status(404).json({ error: "Fragmento no encontrado" });
    }
    res.json(fragment);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Obtener el conocimiento acumulativo y relaciones de un curso
router.get("/courses/:courseId/knowledge", async (req, res) => {
  try {
    const { courseId } = req.params;
    const courseRepo = getCourseRepository();
    const course = await courseRepo.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: "Curso no encontrado" });
    }
    const knowledge = await courseRepo.getCourseKnowledge(courseId);
    const relations = await courseRepo.getKnowledgeRelations(courseId);

    res.json({
      courseId,
      items: knowledge ? knowledge.items : [],
      updatedAt: knowledge?.updatedAt ?? null,
      relations: relations || []
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/lessons/:lessonId/study-package
router.get("/lessons/:lessonId/study-package", async (req, res) => {
  try {
    const { lessonId } = req.params;
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (!courseId) {
      return res.status(404).json({ error: `No se pudo obtener el ID de curso para la lección: ${lessonId}` });
    }

    const result = await CourseMutex.run(courseId, async () => {
      const courseRepo = getCourseRepository();
      const cachedPackage = studyPackageRuntimeCache.get(lessonId);

      // Supabase es la fuente de verdad. La memoria del servidor solo acelera
      // el proceso de generación; nunca puede ocultar una limpieza o una
      // regeneración hecha en la persistencia.
      const pckg = await courseRepo.getStudyPackage(courseId, lessonId);

      if (cachedPackage && (!pckg || cachedPackage.id !== pckg.id)) {
        studyPackageRuntimeCache.delete(lessonId);
      }

      if (!pckg) {
        return { status: "missing" };
      }

      const { fingerprint } = await getLessonContextAndFingerprint(lessonId, courseId);

      if (
        pckg.generatorVersion !== GENERATOR_VERSION ||
        pckg.sourceKnowledgeFingerprint !== fingerprint
      ) {
        studyPackageRuntimeCache.delete(lessonId);
        if (pckg.status === "ready") {
          pckg.status = "stale";
          pckg.updatedAt = new Date().toISOString();
        }
        return { status: "stale", studyPackage: pckg };
      }

      return { status: pckg.status, studyPackage: pckg };
    });

    res.json(result);
  } catch (err: any) {
    console.error("Error en GET /study-package:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/lessons/:lessonId/study-package/generate
router.post("/lessons/:lessonId/study-package/generate", async (req, res) => {
  try {
    const { lessonId } = req.params;
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (!courseId) {
      return res.status(404).json({ error: `No se pudo obtener el ID de curso para la lección: ${lessonId}` });
    }

    const pckg = await generateAndSaveStudyPackage(courseId, lessonId);

    res.json({
      success: pckg.status === "ready",
      studyPackage: pckg
    });
  } catch (err: any) {
    console.error("Error en POST /study-package/generate:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Crea la primera sesión cuando el paquete ya está listo. Esto permite que
 * una lección recién cargada entre al estudio sin esperar una segunda ronda.
 */
async function createAndSaveStudySession(courseId: string, lessonId: string) {
  return CourseMutex.run(courseId, async () => {
    const courseRepo = getCourseRepository();
    const writeRepo = getCourseWriteRepository();
    const cachedPackage = studyPackageRuntimeCache.get(lessonId);
    const pckg = await courseRepo.getStudyPackage(courseId, lessonId);

    if (cachedPackage && (!pckg || cachedPackage.id !== pckg.id)) {
      studyPackageRuntimeCache.delete(lessonId);
    }

    if (!pckg) {
      throw new Error("No existe un paquete de estudio para esta lección. Debe generarse primero.");
    }
    if (pckg.status !== "ready") {
      throw new Error(`El paquete de estudio no está listo. Estado actual: ${pckg.status}. Motivo: ${pckg.errorMessage || 'desconocido'}`);
    }

    const packageIsFresh = await isStudyPackageFreshForMaterials(courseId, lessonId, pckg);
    if (!packageIsFresh) {
      const contextData = await getLessonContextAndFingerprint(lessonId, courseId);
      if (
        pckg.generatorVersion !== GENERATOR_VERSION ||
        pckg.sourceKnowledgeFingerprint !== contextData.fingerprint
      ) {
        throw new Error("El paquete de estudio está desactualizado (stale). Debe regenerarse.");
      }
    }

    let deliveryState = await courseRepo.getDeliveryState(courseId, lessonId);
    if (!deliveryState || deliveryState.packageId !== pckg.id) {
      deliveryState = {
        packageId: pckg.id,
        lessonId,
        sequence: 0,
        deliveredActivityIds: [],
        activityExposureCount: {},
        knowledgeExposureCount: {},
        updatedAt: new Date().toISOString()
      };
    }

      deliveryState.sequence += 1;
      const srsPriorityIds = await getSrsPriorityLessonKnowledgeItemIds(courseId, lessonId);
      const studyOutcomes = await courseRepo.getStudyActivityOutcomes(courseId);
      const { selectedActivities, selectedKnowledgeItemIds } = selectStudySessionActivities(
        {
          studyPackage: pckg,
          deliveryState,
          outcomes: studyOutcomes,
          priorityKnowledgeItemIds: srsPriorityIds,
          maxActiveConcepts: 8
        }
      );
    if (selectedActivities.length === 0) {
      throw new Error("El paquete de estudio no contiene actividades.");
    }

    selectedActivities.forEach(act => {
      if (!deliveryState!.deliveredActivityIds.includes(act.id)) {
        deliveryState!.deliveredActivityIds.push(act.id);
      }
      deliveryState!.activityExposureCount[act.id] = (deliveryState!.activityExposureCount[act.id] || 0) + 1;
      act.knowledgeItemIds.forEach(id => {
        deliveryState!.knowledgeExposureCount[id] = (deliveryState!.knowledgeExposureCount[id] || 0) + 1;
      });
    });

    deliveryState.lastSessionAt = new Date().toISOString();
    deliveryState.updatedAt = new Date().toISOString();
    const session = {
      id: `session-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      packageId: pckg.id,
      sequence: deliveryState.sequence,
      activityIds: selectedActivities.map(a => a.id),
      selectedKnowledgeItemIds,
      uncoveredKnowledgeItemIds: pckg.coverage.totalKnowledgeItemIds.filter(id => !deliveryState!.knowledgeExposureCount[id]),
      createdAt: new Date().toISOString()
    };

    const [, persistedSession] = await Promise.all([
      writeRepo.saveDeliveryState(courseId, deliveryState),
      writeRepo.saveStudySession(courseId, lessonId, session)
    ]);

    return { success: true, session: persistedSession, deliveryState };
  });
}

// POST /api/lessons/:lessonId/study-session
router.post("/lessons/:lessonId/study-session", async (req, res) => {
  try {
    const { lessonId } = req.params;
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (!courseId) {
      return res.status(404).json({ error: `No se pudo obtener el ID de curso para la lección: ${lessonId}` });
    }

    const result = await CourseMutex.run(courseId, async () => {
      const courseRepo = getCourseRepository();
      const writeRepo = getCourseWriteRepository();
      const cachedPackage = studyPackageRuntimeCache.get(lessonId);
      const pckg = await courseRepo.getStudyPackage(courseId, lessonId);

      if (cachedPackage && (!pckg || cachedPackage.id !== pckg.id)) {
        studyPackageRuntimeCache.delete(lessonId);
      }

      if (!pckg) {
        throw new Error("No existe un paquete de estudio para esta lección. Debe generarse primero.");
      }

      if (pckg.status !== "ready") {
        throw new Error(`El paquete de estudio no está listo. Estado actual: ${pckg.status}. Motivo: ${pckg.errorMessage || 'desconocido'}`);
      }

      const packageIsFresh = await isStudyPackageFreshForMaterials(courseId, lessonId, pckg);
      if (!packageIsFresh) {
        const contextData = await getLessonContextAndFingerprint(lessonId, courseId);
        if (
          pckg.generatorVersion !== GENERATOR_VERSION ||
          pckg.sourceKnowledgeFingerprint !== contextData.fingerprint
        ) {
          throw new Error("El paquete de estudio está desactualizado (stale). Debe regenerarse.");
        }
      }

      let deliveryState = await courseRepo.getDeliveryState(courseId, lessonId);
      if (!deliveryState || deliveryState.packageId !== pckg.id) {
        deliveryState = {
          packageId: pckg.id,
          lessonId,
          sequence: 0,
          deliveredActivityIds: [],
          activityExposureCount: {},
          knowledgeExposureCount: {},
          updatedAt: new Date().toISOString()
        };
      }

      deliveryState.sequence += 1;

      const srsPriorityIds = await getSrsPriorityLessonKnowledgeItemIds(courseId, lessonId);
      const studyOutcomes = await courseRepo.getStudyActivityOutcomes(courseId);
      const { selectedActivities, selectedKnowledgeItemIds } = selectStudySessionActivities(
        {
          studyPackage: pckg,
          deliveryState,
          outcomes: studyOutcomes,
          priorityKnowledgeItemIds: srsPriorityIds,
          maxActiveConcepts: 8
        }
      );

      if (selectedActivities.length === 0) {
        throw new Error("El paquete de estudio no contiene actividades.");
      }

      selectedActivities.forEach(act => {
        if (!deliveryState!.deliveredActivityIds.includes(act.id)) {
          deliveryState!.deliveredActivityIds.push(act.id);
        }
        deliveryState!.activityExposureCount[act.id] = (deliveryState!.activityExposureCount[act.id] || 0) + 1;
        act.knowledgeItemIds.forEach(id => {
          deliveryState!.knowledgeExposureCount[id] = (deliveryState!.knowledgeExposureCount[id] || 0) + 1;
        });
      });

      deliveryState.lastSessionAt = new Date().toISOString();
      deliveryState.updatedAt = new Date().toISOString();

      const session = {
        id: `session-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
        packageId: pckg.id,
        sequence: deliveryState.sequence,
        activityIds: selectedActivities.map(a => a.id),
        selectedKnowledgeItemIds,
        uncoveredKnowledgeItemIds: pckg.coverage.totalKnowledgeItemIds.filter(id => !deliveryState!.knowledgeExposureCount[id]),
        createdAt: new Date().toISOString()
      };

      const [, persistedSession] = await Promise.all([
        writeRepo.saveDeliveryState(courseId, deliveryState),
        writeRepo.saveStudySession(courseId, lessonId, session)
      ]);

      return {
        success: true,
        session: persistedSession,
        deliveryState
      };
    });

    res.json(result);
  } catch (err: any) {
    console.error("Error en POST /study-session:", err);
    res.status(400).json({ error: err.message });
  }
});

// GET /api/lessons/:lessonId/study-sessions/:sessionId/outcomes
// Comprueba si una sesión cacheada ya tiene respuestas persistidas. El
// navegador puede reutilizar un paquete vigente, pero nunca una sesión que
// ya empezó, porque eso provocaría conflictos de idempotencia al responderla
// otra vez después de una recarga.
router.get("/lessons/:lessonId/study-sessions/:sessionId/outcomes", async (req, res) => {
  try {
    const { lessonId, sessionId } = req.params;
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (!courseId) {
      return res.status(404).json({ error: "Lección no encontrada." });
    }

    const outcomes = await getCourseRepository().getStudyActivityOutcomes(courseId);
    const completedActivityIds = [...new Set(
      outcomes
        .filter(outcome => outcome.lessonId === lessonId && outcome.sessionId === sessionId)
        .map(outcome => outcome.activityId)
    )];

    res.json({
      success: true,
      sessionId,
      hasPersistedOutcomes: completedActivityIds.length > 0,
      completedActivityIds
    });
  } catch (err: any) {
    console.error("Error en GET /study-session/outcomes:", err);
    res.status(500).json({ error: err.message || "No se pudo comprobar el estado de la sesión." });
  }
});

// POST /api/lessons/:lessonId/study-outcomes
router.post("/lessons/:lessonId/study-outcomes", async (req, res) => {
  const { lessonId } = req.params;
  const outcome = req.body;

  try {
    const courseId = await resolveCourseIdForLesson(lessonId);
    if (!courseId) {
      return res.status(404).json({ error: "Lección no encontrada." });
    }

    validateStudyActivityOutcome(outcome, courseId);

    if (outcome.lessonId !== lessonId) {
      return res.status(400).json({ error: "El lessonId del outcome no coincide con la ruta." });
    }
    if (outcome.courseId !== courseId) {
      return res.status(400).json({ error: "El courseId del outcome es inválido para esta lección." });
    }

    const result = await CourseMutex.run(courseId, async () => {
      const courseRepo = getCourseRepository();
      const writeRepo = getCourseWriteRepository();
      const pckg = await courseRepo.getStudyPackage(courseId, lessonId);
      if (!pckg) {
        throw new Error("No existe paquete de estudio para esta lección.");
      }
      if (pckg.status !== "ready") {
        throw new Error("El paquete de estudio no está listo.");
      }

      if (pckg.courseId !== courseId) {
        throw new Error("El courseId del paquete no coincide con el del curso.");
      }
      if (outcome.packageId !== pckg.id) {
        throw new Error("El packageId del outcome no coincide con el del paquete real.");
      }

      const { fingerprint: currentFingerprint } = await getLessonContextAndFingerprint(lessonId, courseId);
      if (pckg.sourceKnowledgeFingerprint !== currentFingerprint) {
        throw new Error("El paquete de estudio es obsoleto (stale).");
      }

      const act = pckg.activities.find(a => a.id === outcome.activityId);
      if (!act) {
        throw new Error(`Actividad '${outcome.activityId}' no encontrada en el paquete.`);
      }

      if (outcome.kind !== act.kind) {
        throw new Error("El kind del outcome no coincide con el de la actividad real.");
      }

      const actItemIds = [...act.knowledgeItemIds].sort();
      const outcomeItemIds = [...outcome.lessonKnowledgeItemIds].sort();
      const arraysEqual = actItemIds.length === outcomeItemIds.length &&
        actItemIds.every((val, index) => val === outcomeItemIds[index]);
      if (!arraysEqual) {
        throw new Error("Los lessonKnowledgeItemIds del outcome no coinciden exactamente con los de la actividad.");
      }

      const atomicResult = await writeRepo.submitStudyActivityOutcomeAtomic(
        courseId,
        outcome,
        req.body.gamification,
        (req.query.profileId as string) || "default-profile"
      );

      return {
        success: true,
        savedOutcome: atomicResult.savedOutcome,
        srsSummary: atomicResult.srsSummary,
        gamificationState: atomicResult.gamificationState,
        status: atomicResult.status
      };
    });

    res.status(201).json(result);
  } catch (err: any) {
    console.error("Error en POST /study-outcomes:", err);
    if (err.message && err.message.includes("Conflicto de idempotencia")) {
      return res.status(409).json({ error: err.message });
    }
    res.status(400).json({ error: err.message });
  }
});

// GET /api/courses/:courseId/learning-state
router.get("/courses/:courseId/learning-state", async (req, res) => {
  try {
    const { courseId } = req.params;
    const courseRepo = getCourseRepository();
    const course = await courseRepo.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: `Curso '${courseId}' no encontrado.` });
    }

    const courseKnowledge = await courseRepo.getCourseKnowledge(courseId);
    if (!courseKnowledge) {
      return res.status(404).json({ error: `Conocimientos del curso '${courseId}' no encontrados.` });
    }

    const units = await courseRepo.getUnits(courseId);
    const lessons: any[] = [];
    for (const u of units) {
      const unitLessons = await courseRepo.getLessons(courseId, u.id);
      lessons.push(...unitLessons);
    }

    const outcomes = await courseRepo.getStudyActivityOutcomes(courseId);
    const relations = await courseRepo.getKnowledgeRelations(courseId);

    const learningState = buildCourseLearningState({
      course,
      units,
      lessons,
      courseKnowledge,
      outcomes,
      relations
    });

    res.json(learningState);
  } catch (err: any) {
    console.error("Error en GET /courses/:courseId/learning-state:", err);
    res.status(500).json({ error: `Error inesperado: ${err.message}` });
  }
});

// -------------------------------------------------------------
// Reiniciar progreso de estudio de una unidad (Fase 1 y 2)
// -------------------------------------------------------------
router.post(["/units/:unitId/reset-progress", "/courses/:courseId/units/:unitId/reset-progress"], async (req, res) => {
  try {
    const { unitId } = req.params;
    let courseId = req.params.courseId;
    if (!courseId) {
      courseId = (await getCourseIdForUnit(unitId)) || "";
    }
    if (!courseId) {
      return res.status(404).json({ error: `Unidad con ID '${unitId}' no encontrada.` });
    }

    const result = await CourseMutex.run(courseId, async () => {
      const writeRepo = getCourseWriteRepository();
      return writeRepo.resetUnitProgress(courseId, unitId, req.body?.profileId || "default-profile");
    });

    studyPackageRuntimeCache.clear();
    lessonCourseRuntimeCache.clear();

    res.json({
      success: true,
      message: "Progreso de la unidad restablecido con éxito.",
      ...result
    });
  } catch (err: any) {
    console.error("Error en POST reset-progress:", err);
    res.status(500).json({ error: err.message || "Error al reiniciar el progreso de la unidad." });
  }
});

// -------------------------------------------------------------
// Consultar estado agregado de gamificación (Fase 2)
// -------------------------------------------------------------
router.get(["/gamification/state", "/courses/:courseId/gamification/state"], async (req, res) => {
  try {
    const profileId = (req.query.profileId as string) || "default-profile";
    const courseId = req.params.courseId as string | undefined;
    const repo = getCourseRepository();
    const state = await repo.getGamificationState(profileId, courseId);
    res.json({ success: true, state });
  } catch (err: any) {
    console.error("Error en GET /gamification/state:", err);
    res.status(500).json({ error: err.message || "Error al obtener estado de gamificación." });
  }
});

// -------------------------------------------------------------
// Registrar evento de gamificación vinculado a un outcome (Fase 2)
// -------------------------------------------------------------
router.post(["/gamification/events", "/courses/:courseId/gamification/events"], async (req, res) => {
  try {
    const { event, profileId } = req.body;
    if (!event || !event.idempotencyKey || !event.outcomeKey || !event.courseId) {
      return res.status(400).json({ error: "Payload de evento de gamificación inválido (requiere idempotencyKey, outcomeKey y courseId)." });
    }

    const courseId = event.courseId;
    const result = await CourseMutex.run(courseId, async () => {
      const writeRepo = getCourseWriteRepository();
      return writeRepo.recordGamificationEvent(event, profileId || "default-profile");
    });

    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error("Error en POST /gamification/events:", err);
    res.status(500).json({ error: err.message || "Error al registrar evento de gamificación." });
  }
});

// -------------------------------------------------------------
// Rutas de Repetición Espaciada (SRS por Concepto)
// -------------------------------------------------------------

// Resumen agregado de SRS para un curso
router.get("/courses/:courseId/srs/summary", async (req, res) => {
  try {
    const { courseId } = req.params;
    const profileId = (req.query.profileId as string) || "default-profile";
    const unitId = req.query.unitId as string | undefined;
    const lessonId = req.query.lessonId as string | undefined;
    const summary = await getScopedSRSSummary(courseId, profileId, unitId, lessonId);
    res.json({ success: true, summary });
  } catch (err: any) {
    console.error("Error en GET /courses/:courseId/srs/summary:", err);
    res.status(500).json({ error: err.message || "Error al obtener resumen de SRS." });
  }
});

// Conceptos vencidos o pendientes para un curso
router.get("/courses/:courseId/srs/due", async (req, res) => {
  try {
    const { courseId } = req.params;
    const profileId = (req.query.profileId as string) || "default-profile";
    const unitId = req.query.unitId as string | undefined;
    const lessonId = req.query.lessonId as string | undefined;
    const summary = await getScopedSRSSummary(courseId, profileId, unitId, lessonId);
    const limitValue = Number(req.query.limit || 50);
    const limit = Number.isFinite(limitValue) ? Math.min(Math.max(Math.floor(limitValue), 1), 100) : 50;
    const dueItems = (summary.items || [])
      .filter(item => item.status === "due" || item.status === "new")
      .slice(0, limit);
    res.json({ success: true, dueItems, dueCount: dueItems.length, totalDueCount: summary.dueCount });
  } catch (err: any) {
    console.error("Error en GET /courses/:courseId/srs/due:", err);
    res.status(500).json({ error: err.message || "Error al obtener conceptos pendientes de SRS." });
  }
});

// Reconstrucción determinista de la proyección SRS de un curso
router.post("/courses/:courseId/srs/reconstruct", async (req, res) => {
  try {
    const { courseId } = req.params;
    const profileId = req.body?.profileId || "default-profile";
    const result = await CourseMutex.run(courseId, async () => {
      const writeRepo = getCourseWriteRepository();
      return writeRepo.reconstructCourseSRS(courseId, profileId);
    });
    res.json({ success: true, summary: result });
  } catch (err: any) {
    console.error("Error en POST /courses/:courseId/srs/reconstruct:", err);
    res.status(500).json({ error: err.message || "Error al reconstruir proyección de SRS." });
  }
});

export default router;
