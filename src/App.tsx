import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, ArrowLeft, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import {
  ProcessedDocument,
  UserStats,
  Course,
  Lesson,
  CourseUnit,
  StudyPackage,
  StudySession,
  CourseLearningState,
  StudyActivityResult,
  StudyActivityOutcome,
  ReviewPackage,
  ReviewSession,
  ReviewPackageDeliveryState,
  UnitMasterySummary,
  ReviewActivityOutcome,
  GamificationEvent,
  DEFAULT_INITIAL_GAMIFICATION,
  SRSSummary
} from './types';
import { Navbar, StudyMode } from './components/Navbar';
import { DocumentUploader } from './components/DocumentUploader';
import { StudyGuideView } from './components/StudyGuideView';
import { FlashcardsView } from './components/FlashcardsView';
import { QuizView } from './components/QuizView';
import { ArcadeView } from './components/ArcadeView';
import { TutorChatView } from './components/TutorChatView';
import { AnalyticsView } from './components/AnalyticsView';
import { SmaExamView } from './components/sma/SmaExamView';
import { MisCursosPage } from './components/MisCursosPage';
import {
  fetchCourses,
  fetchCourseHierarchy,
  createCourse as createCourseApi,
  deleteCourse as deleteCourseApi,
  createUnit as createUnitApi,
  createLesson as createLessonApi,
  uploadMaterialToLesson,
  deleteMaterial as deleteMaterialApi,
  renameCourse as renameCourseApi,
  renameUnit as renameUnitApi,
  deleteUnit as deleteUnitApi,
  renameLesson as renameLessonApi,
  deleteLesson as deleteLessonApi,
  fetchStudyPackage,
  generateStudyPackage,
  fetchStudySession,
  fetchStudySessionOutcomeState,
  fetchCourseLearningState,
  submitStudyActivityOutcome,
  fetchUnitReviewWorkspace,
  generateUnitReviewPackage,
  fetchUnitReviewSession,
  submitUnitReviewOutcome,
  fetchGamificationState,
  resetUnitProgressApi,
  fetchSRSSummary
} from './services/api';
import { adaptStudyPackageGuideToProcessedDocument, adaptStudyPackageToProcessedDocument } from './studyPackageAdapter';
import { adaptReviewPackageToProcessedDocument, getUnitKeyConcepts } from './reviewPackageAdapter';
import { sound } from './utils/audio';
import { useAiProviderConfig } from './hooks/useAiProviderConfig';

const lessonTitleFromFileName = (fileName: string): string => {
  const finalDotIndex = fileName.lastIndexOf('.');
  return finalDotIndex > 0 ? fileName.slice(0, finalDotIndex) : fileName;
};

const readFileAsBase64 = (file: File): Promise<string> => (
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] || result);
    };
    reader.onerror = () => reject(reader.error || new Error(`No se pudo leer ${file.name}.`));
    reader.readAsDataURL(file);
  })
);

const mapLessonToProcessedDocument = (lesson: any): ProcessedDocument => {
  // Generate key concepts
  const lessonKnowledgeItems = lesson.knowledgeItems || [];
  const supportByTarget = new Map<string, any[]>();
  lessonKnowledgeItems.forEach((item: any) => {
    if (!['example', 'case_study'].includes(item.type)) return;
    (item.exampleOfKnowledgeItemIds || []).forEach((targetId: string) => {
      const current = supportByTarget.get(targetId) || [];
      current.push({ id: item.id, term: item.title, definition: item.explanation, category: item.type });
      supportByTarget.set(targetId, current);
    });
  });

  const keyConcepts = lessonKnowledgeItems
    .map((item: any) => {
      const isSupport = ['example', 'case_study'].includes(item.type);
      return {
        id: item.id,
        term: item.title,
        definition: item.explanation,
        category: item.type,
        importance: item.importance === 'critical' || item.importance === 'high' ? 'alta' : 'normal',
        sourceQuote: item.sourceQuote,
        knowledgeItemIds: [item.id],
        isSupport,
        supportTargetKnowledgeItemIds: isSupport ? (item.exampleOfKnowledgeItemIds || []) : undefined,
        supportingItems: !isSupport ? supportByTarget.get(item.id) : undefined
      };
    });

  // Generate flashcards
  const flashcards = (lesson.knowledgeItems || [])
    .filter((item: any) => ['definition', 'concept', 'technical_term', 'principle', 'rule'].includes(item.type))
    .map((item: any) => ({
      id: `fc-${item.id}`,
      front: `¿Qué es o en qué consiste: "${item.title}"?`,
      back: item.explanation,
      hint: item.type,
      category: item.type,
      difficulty: 'medio' as const,
      sourceQuote: item.sourceQuote
    }));

  // Generate quiz questions
  const quizQuestions = (lesson.knowledgeItems || [])
    .filter((item: any) => ['definition', 'concept', 'principle', 'rule'].includes(item.type))
    .map((item: any, idx: number, arr: any[]) => {
      const distractors = arr
        .filter((x: any) => x.id !== item.id)
        .map((x: any) => x.explanation)
        .slice(0, 3);
      while (distractors.length < 3) {
        distractors.push("Definición alternativa no relacionada con el tema.");
      }
      const options = [item.explanation, ...distractors].sort(() => Math.random() - 0.5);
      const correctIndex = options.indexOf(item.explanation);
      return {
        id: `qz-${item.id}`,
        question: `¿Cuál de las siguientes afirmaciones describe de manera más precisa a: "${item.title}"?`,
        options,
        correctIndex,
        explanation: `La opción correcta define "${item.title}": ${item.explanation}`,
        sourceQuote: item.sourceQuote,
        topic: item.type
      };
    });

  // Generate match pairs
  const matchPairs = (lesson.knowledgeItems || [])
    .filter((item: any) => ['definition', 'technical_term'].includes(item.type))
    .slice(0, 5)
    .map((item: any) => ({
      id: `mp-${item.id}`,
      term: item.title,
      definition: item.explanation
    }));

  // Generate speed questions (V/F)
  const speedQuestions = (lesson.knowledgeItems || [])
    .filter((item: any) => ['definition', 'concept', 'principle', 'rule'].includes(item.type))
    .map((item: any, idx: number) => {
      const isTrue = idx % 2 === 0;
      return {
        id: `spd-${item.id}`,
        statement: isTrue 
          ? `Con respecto a "${item.title}": ${item.explanation}`
          : `Con respecto a "${item.title}": Consiste en una técnica contraria a los objetivos pedagógicos reales de la lección.`,
        isTrue,
        explanation: isTrue ? item.explanation : `No, la definición correcta de "${item.title}" es: ${item.explanation}`
      };
    });

  // Generate cloze items
  const clozeItems = (lesson.knowledgeItems || [])
    .filter((item: any) => ['definition', 'technical_term'].includes(item.type))
    .slice(0, 3)
    .map((item: any) => {
      const parts = item.title.split(' ');
      const word = parts[0] || 'Concepto';
      const statement = item.explanation.toLowerCase().includes(word.toLowerCase())
        ? item.explanation.replace(new RegExp(word, 'gi'), '[BLANK]')
        : `La/El [BLANK] se describe como: ${item.explanation}`;
      return {
        id: `clz-${item.id}`,
        sentenceWithBlank: statement,
        targetWord: word,
        distractors: ['Estrategia', 'Objetivo', 'Brief', 'Pauta'].filter(w => w.toLowerCase() !== word.toLowerCase()).slice(0, 3),
        fullSentence: `La/El ${word} se describe como: ${item.explanation}`
      };
    });

  return {
    id: lesson.id,
    title: lesson.title,
    summary: lesson.summary || "No hay resumen para esta lección.",
    subject: "Lección de Curso",
    estimatedReadingMinutes: Math.max(5, Math.ceil((lesson.summary || "").split(/\s+/).length / 200)),
    wordCount: (lesson.summary || "").split(/\s+/).length,
    chunks: [{ id: `chunk-${lesson.id}`, section: "Resumen de la Lección", text: lesson.summary }],
    keyConcepts,
    flashcards,
    quizQuestions,
    matchPairs,
    speedQuestions,
    clozeItems,
    uploadedAt: new Date().toISOString(),
    fileName: `leccion-${lesson.id}`
  };
};

const LAST_STUDY_CACHE_KEY = 'lumostudy-last-study-cache';
// Debe coincidir con el generador del servidor. Así el navegador no reutiliza
// un paquete antiguo que todavía trataba ejemplos/casos como tarjetas propias.
const CURRENT_STUDY_PACKAGE_GENERATOR_VERSION = '2.4.0-rondas-arcade-jugables';
const SUPPORTED_STUDY_PACKAGE_GENERATOR_VERSIONS = new Set([
  '1.1.0-support-examples',
  '2.0.0-essential-learning-design',
  '2.1.0-independent-objectives-clear-language',
  '2.2.0-content-structured-fields-clear-language',
  '2.3.0-rotacion-multimodal-arcade-completo',
  CURRENT_STUDY_PACKAGE_GENERATOR_VERSION
]);
const isSupportedStudyPackageVersion = (version?: string) =>
  Boolean(version && SUPPORTED_STUDY_PACKAGE_GENERATOR_VERSIONS.has(version));

const isStudySessionCompatible = (session: StudySession | null | undefined, studyPackage: StudyPackage | null | undefined) => {
  if (!session || !studyPackage || session.packageId !== studyPackage.id || !session.activityIds?.length) {
    return false;
  }
  const activityIds = new Set(studyPackage.activities.map(activity => activity.id));
  return session.activityIds.every(activityId => activityIds.has(activityId));
};

const selectAutoLessonForCourse = (courseId: string, hierarchyData: any) => {
  const lastLessonId = localStorage.getItem(`last-lesson-for-course-${courseId}`);
  let foundLesson = null;
  
  if (hierarchyData && hierarchyData.units) {
    if (lastLessonId) {
      for (const unit of hierarchyData.units) {
        const match = unit.lessons?.find((l: any) => l.id === lastLessonId);
        if (match) {
          foundLesson = match;
          break;
        }
      }
    }
    if (!foundLesson) {
      for (const unit of hierarchyData.units) {
        const match = unit.lessons?.find((l: any) => {
          const hasReady = l.materials?.some((m: any) => !m.status || m.status === 'ready');
          return hasReady;
        });
        if (match) {
          foundLesson = match;
          break;
        }
      }
    }
    if (!foundLesson && hierarchyData.units.length > 0 && hierarchyData.units[0].lessons?.length > 0) {
      foundLesson = hierarchyData.units[0].lessons[0];
    }
  }
  return foundLesson;
};

const LAST_UNIT_STUDY_CACHE_KEY = 'lumostudy-last-unit-review-cache';

export default function App() {
  const [documents, setDocuments] = useState<ProcessedDocument[]>([]);
  const [activeDoc, setActiveDoc] = useState<ProcessedDocument | null>(null);
  const [currentMode, setCurrentMode] = useState<StudyMode>('guide');
  const [isUploaderOpen, setIsUploaderOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const [page, setPage] = useState<'courses' | 'study'>('courses');
  const [studyScope, setStudyScope] = useState<'lesson' | 'unit'>('lesson');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [hierarchy, setHierarchy] = useState<any>(null);
  const [selectedLesson, setSelectedLesson] = useState<any>(null);
  const [selectedUnit, setSelectedUnit] = useState<CourseUnit | null>(null);
  const [selectedUnitLessons, setSelectedUnitLessons] = useState<Lesson[]>([]);
  const [activeUploadLessonId, setActiveUploadLessonId] = useState<string | null>(null);
  const [processingLessonId, setProcessingLessonId] = useState<string | null>(null);

  const [unitWorkspaceState, setUnitWorkspaceState] = useState<{
    status: 'idle' | 'loading' | 'missing' | 'stale' | 'error' | 'ready';
    package?: ReviewPackage | null;
    session?: ReviewSession | null;
    courseKnowledge?: import('./types').CourseKnowledge | null;
    masterySummary?: UnitMasterySummary | null;
    deliveryState?: ReviewPackageDeliveryState | null;
    errorMessage?: string;
    isUpdatingBackground?: boolean;
  }>({ status: 'idle' });

  const [isGeneratingUnitReview, setIsGeneratingUnitReview] = useState(false);
  const [smaAutoPrepare, setSmaAutoPrepare] = useState(false);
  const unitWorkspaceCacheRef = React.useRef(new Map<string, any>());
  const [appError, setAppError] = useState<string | null>(null);
  const renderErrorRef = React.useRef<string | null>(null);

  const reportAppError = (error: unknown, fallback: string) => {
    const rawMessage = error instanceof Error ? error.message.trim() : '';
    const message = /failed to fetch|networkerror|network request failed|load failed/i.test(rawMessage)
      ? 'No se pudo conectar con el servidor. Comprueba que la aplicación esté encendida e inténtalo de nuevo.'
      : rawMessage || fallback;
    console.error(fallback, error);
    setAppError(message);
  };

  const handleReviewUnit = async (unitId: string) => {
    if (!selectedCourseId || !hierarchy?.units) return;
    const unit = hierarchy.units.find((u: any) => u.id === unitId);
    if (!unit) return;

    setSelectedUnit(unit);
    setSmaAutoPrepare(false);
    const lessons = unit.lessons || [];
    setSelectedUnitLessons(lessons);
    setStudyScope('unit');
    setPage('study');
    setCurrentMode('analytics'); // Abrir resumen de dominio de forma predeterminada

    const cacheKey = `${selectedCourseId}:${unitId}`;
    let cached = unitWorkspaceCacheRef.current.get(cacheKey);
    if (!cached) {
      try {
        const persisted = JSON.parse(localStorage.getItem(LAST_UNIT_STUDY_CACHE_KEY) || 'null');
        if (persisted?.courseId === selectedCourseId && persisted?.unitId === unitId) {
          cached = persisted;
          unitWorkspaceCacheRef.current.set(cacheKey, cached);
        }
      } catch {
        localStorage.removeItem(LAST_UNIT_STUDY_CACHE_KEY);
      }
    }

    // Validar compatibilidad de sesión en caché
    let cachedSession = cached?.latestSession || null;
    if (cached?.reviewPackage && cachedSession) {
      if (cachedSession.packageId !== cached.reviewPackage.id) {
        cachedSession = null;
      } else {
        const packageActIds = new Set(cached.reviewPackage.activities?.map((a: any) => a.id) || []);
        if (!cachedSession.activityIds?.every((id: string) => packageActIds.has(id))) {
          cachedSession = null;
        }
      }
    }

    if (cached?.reviewPackage && cached.reviewPackage.status === 'ready') {
      setUnitWorkspaceState({
        status: 'ready',
        package: cached.reviewPackage,
        session: cachedSession,
        courseKnowledge: cached.courseKnowledge || null,
        masterySummary: cached.masterySummary || null,
        deliveryState: cached.deliveryState || null,
        isUpdatingBackground: true
      });
    } else {
      setUnitWorkspaceState({ status: 'loading', isUpdatingBackground: false });
    }

    // Carga rápida en segundo plano del espacio de trabajo
    try {
      const ws = await fetchUnitReviewWorkspace(selectedCourseId, unitId);
      unitWorkspaceCacheRef.current.set(cacheKey, ws);
      try {
        localStorage.setItem(LAST_UNIT_STUDY_CACHE_KEY, JSON.stringify(ws));
      } catch {}

      // Validar compatibilidad de sesión recibida con el paquete actual
      let validSession = ws.latestSession || null;
      if (ws.reviewPackage && validSession) {
        if (validSession.packageId !== ws.reviewPackage.id) {
          validSession = null;
        } else {
          const packageActIds = new Set(ws.reviewPackage.activities?.map((a: any) => a.id) || []);
          if (!validSession.activityIds?.every((id: string) => packageActIds.has(id))) {
            validSession = null;
          }
        }
      }

      setUnitWorkspaceState({
        status: ws.packageStatus,
        package: ws.reviewPackage,
        session: validSession,
        courseKnowledge: ws.courseKnowledge || null,
        masterySummary: ws.masterySummary,
        deliveryState: ws.deliveryState,
        isUpdatingBackground: false
      });

      // Si el paquete está listo pero no tiene sesión válida, el efecto inferior
      // solicita una sola sesión después de que este estado se haya actualizado.
      // Mantener la solicitud aquí también provocaba dos POST simultáneos al
      // entrar a una unidad cuyo paquete ya existía.
    } catch (err: any) {
      reportAppError(err, 'No se pudo actualizar el repaso de la unidad.');
      if (!cached?.reviewPackage) {
        setUnitWorkspaceState({
          status: 'error',
          errorMessage: err.message || 'Error al cargar el espacio de repaso.',
          isUpdatingBackground: false
        });
      } else {
        setUnitWorkspaceState(prev => ({ ...prev, isUpdatingBackground: false }));
      }
    }
  };

  const handlePrepareExam = (unitId: string) => {
    if (!selectedCourseId || !hierarchy?.units) return;
    const unit = hierarchy.units.find((candidate: any) => candidate.id === unitId);
    if (!unit) return;
    setSelectedUnit(unit);
    setSmaAutoPrepare(true);
    setSelectedUnitLessons(unit.lessons || []);
    setStudyScope('unit');
    setPage('study');
    setCurrentMode('smaExam');
  };

  const handleResetUnitProgress = async (unitId: string) => {
    if (!selectedCourseId) return;
    try {
      const result = await resetUnitProgressApi(selectedCourseId, unitId);
      if (result.updatedGamificationState) {
        setUserStats(result.updatedGamificationState);
      }
      sentOutcomesRef.current.clear();

      // Limpiar caché de unidad en memoria y localStorage
      const cacheKey = `${selectedCourseId}:${unitId}`;
      unitWorkspaceCacheRef.current.delete(cacheKey);
      try {
        const persisted = JSON.parse(localStorage.getItem(LAST_UNIT_STUDY_CACHE_KEY) || 'null');
        if (persisted?.courseId === selectedCourseId && persisted?.unitId === unitId) {
          localStorage.removeItem(LAST_UNIT_STUDY_CACHE_KEY);
        }
      } catch {}

      if (unitWorkspaceState.package?.unitId === unitId || selectedUnit?.id === unitId) {
        setUnitWorkspaceState(prev => ({
          ...prev,
          session: null,
          deliveryState: null,
          masterySummary: null
        }));
      }

      const hierData = await fetchCourseHierarchy(selectedCourseId);
      setHierarchy(hierData);
      await loadLearningState(selectedCourseId);
      await loadSRSSummary(selectedCourseId, getCurrentSRSScope());
    } catch (err: any) {
      reportAppError(err, 'No se pudo restablecer el repaso de la unidad.');
      throw err;
    }
  };

  const handlePrepareUnitReview = async () => {
    if (!selectedCourseId || !selectedUnit) return;
    setIsGeneratingUnitReview(true);
    try {
      const genRes = await generateUnitReviewPackage(selectedCourseId, selectedUnit.id);
      if (genRes.success && genRes.reviewPackage) {
        const sessRes = await fetchUnitReviewSession(selectedCourseId, selectedUnit.id);
        const ws = await fetchUnitReviewWorkspace(selectedCourseId, selectedUnit.id);
        const cacheKey = `${selectedCourseId}:${selectedUnit.id}`;
        unitWorkspaceCacheRef.current.set(cacheKey, ws);
        try {
          localStorage.setItem(LAST_UNIT_STUDY_CACHE_KEY, JSON.stringify(ws));
        } catch {}

        setUnitWorkspaceState({
          status: 'ready',
          package: genRes.reviewPackage,
          session: sessRes.session,
          courseKnowledge: ws.courseKnowledge || null,
          masterySummary: ws.masterySummary,
          deliveryState: ws.deliveryState,
          isUpdatingBackground: false
        });
      }
    } catch (err: any) {
      reportAppError(err, 'No se pudo preparar el repaso de la unidad.');
      setUnitWorkspaceState(prev => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'Error al generar actividades de repaso con IA.'
      }));
    } finally {
      setIsGeneratingUnitReview(false);
    }
  };

  // Asegurar que si el paquete de unidad está listo pero falta sesión, se solicite de inmediato
  useEffect(() => {
    if (
      studyScope === 'unit' &&
      selectedCourseId &&
      selectedUnit &&
      unitWorkspaceState.package?.status === 'ready' &&
      !unitWorkspaceState.session
    ) {
      fetchUnitReviewSession(selectedCourseId, selectedUnit.id)
        .then(sessRes => {
          setUnitWorkspaceState(prev => {
            if (prev.package && sessRes.session?.packageId === prev.package.id) {
              return { ...prev, session: sessRes.session };
            }
            return prev;
          });
        })
        .catch(err => {
          reportAppError(err, 'No se pudo preparar la siguiente sesión de la unidad.');
          setUnitWorkspaceState(prev => ({
            ...prev,
            status: 'error',
            errorMessage: err instanceof Error ? err.message : 'No se pudo preparar la sesión de la unidad.',
            isUpdatingBackground: false
          }));
        });
    }
  }, [studyScope, selectedCourseId, selectedUnit, unitWorkspaceState.package?.id, unitWorkspaceState.package?.status, unitWorkspaceState.session]);

  const {
    activeModelSelection,
    handleModelChange,
    error: aiConfigError
  } = useAiProviderConfig();

  useEffect(() => {
    if (aiConfigError) reportAppError(aiConfigError.error, aiConfigError.fallback);
  }, [aiConfigError]);

  const [studyPackageState, setStudyPackageState] = useState<{
    status: 'loading' | 'missing' | 'stale' | 'error' | 'ready';
    studyPackage?: StudyPackage;
    errorMessage?: string;
  }>({ status: 'ready' });
  const [studyLoadingMessage, setStudyLoadingMessage] = useState('Cargando material de estudio...');

  const [studySession, setStudySession] = useState<StudySession | null>(null);
  const [studyLoadRequestVersion, setStudyLoadRequestVersion] = useState(0);
  const [learningState, setLearningState] = useState<CourseLearningState | null>(null);
  const [learningStateStatus, setLearningStateStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [learningStateError, setLearningStateError] = useState<string | null>(null);

  const [srsSummary, setSrsSummary] = useState<SRSSummary | null>(null);
  const [srsSummaryError, setSrsSummaryError] = useState<string | null>(null);

  // Caché de la lección recién preparada. Evita volver a esperar por la IA
  // cuando el usuario la abre inmediatamente después de subir el material.
  const studyPackageCacheRef = React.useRef(new Map<string, StudyPackage>());
  const studySessionCacheRef = React.useRef(new Map<string, StudySession>());
  const studySessionRequestRef = React.useRef(
    new Map<string, ReturnType<typeof fetchStudySession>>()
  );
  const ensureStudySession = (lessonId: string) => {
    const pendingRequest = studySessionRequestRef.current.get(lessonId);
    if (pendingRequest) return pendingRequest;

    const request = fetchStudySession(lessonId).finally(() => {
      if (studySessionRequestRef.current.get(lessonId) === request) {
        studySessionRequestRef.current.delete(lessonId);
      }
    });
    studySessionRequestRef.current.set(lessonId, request);
    return request;
  };
  const clearLastStudyCache = () => {
    try {
      localStorage.removeItem(LAST_STUDY_CACHE_KEY);
    } catch {
      // El caché local es opcional.
    }
  };

  const clearUnitWorkspaceCache = (courseId: string, unitId?: string) => {
    if (unitId) {
      unitWorkspaceCacheRef.current.delete(`${courseId}:${unitId}`);
    } else {
      for (const cacheKey of unitWorkspaceCacheRef.current.keys()) {
        if (cacheKey.startsWith(`${courseId}:`)) {
          unitWorkspaceCacheRef.current.delete(cacheKey);
        }
      }
    }
    try {
      const persisted = JSON.parse(localStorage.getItem(LAST_UNIT_STUDY_CACHE_KEY) || 'null');
      if (persisted?.courseId === courseId && (!unitId || persisted.unitId === unitId)) {
        localStorage.removeItem(LAST_UNIT_STUDY_CACHE_KEY);
      }
    } catch {
      localStorage.removeItem(LAST_UNIT_STUDY_CACHE_KEY);
    }
  };

  const selectedCourseIdRef = React.useRef(selectedCourseId);
  const srsSummaryRequestRef = React.useRef(0);
  useEffect(() => {
    selectedCourseIdRef.current = selectedCourseId;
  }, [selectedCourseId]);

  const getCurrentSRSScope = () => {
    if (studyScope === 'lesson' && selectedLesson?.id) {
      return { lessonId: selectedLesson.id };
    }
    if (studyScope === 'unit' && selectedUnit?.id) {
      return { unitId: selectedUnit.id };
    }
    return undefined;
  };

  const loadSRSSummary = async (
    courseId: string,
    scope?: { unitId?: string; lessonId?: string }
  ) => {
    const requestId = ++srsSummaryRequestRef.current;
    try {
      const summary = await fetchSRSSummary(courseId, undefined, scope);
      if (courseId === selectedCourseIdRef.current && requestId === srsSummaryRequestRef.current) {
        setSrsSummary(summary);
        setSrsSummaryError(null);
      }
    } catch (err: any) {
      console.warn("Aviso al cargar resumen SRS:", err);
      if (courseId === selectedCourseIdRef.current && requestId === srsSummaryRequestRef.current) {
        setSrsSummary(null);
        setSrsSummaryError(err?.message || 'No se pudo cargar la programación de repaso.');
      }
    }
  };

  const loadLearningState = async (courseId: string) => {
    setLearningStateStatus('loading');
    setLearningStateError(null);
    try {
      const state = await fetchCourseLearningState(courseId);
      if (courseId === selectedCourseIdRef.current) {
        setLearningState(state);
        setLearningStateStatus('ready');
      }
    } catch (err: any) {
      // Un curso nuevo todavía no tiene conocimiento ni progreso. Eso es un
      // estado inicial válido, no un error que deba aparecer en consola.
      if (/Conocimientos del curso .* no encontrados/i.test(err?.message || '')) {
        if (courseId === selectedCourseIdRef.current) {
          setLearningState(null);
          setLearningStateStatus('idle');
          setLearningStateError(null);
        }
        return;
      }
      console.error("Error al cargar learning state:", err);
      if (courseId === selectedCourseIdRef.current) {
        setLearningState(null);
        setLearningStateStatus('error');
        setLearningStateError(err.message || 'Error al cargar el progreso del curso');
      }
    }
  };

  useEffect(() => {
    if (selectedCourseId) {
      loadLearningState(selectedCourseId);
    } else {
      setLearningState(null);
      setLearningStateStatus('idle');
      setLearningStateError(null);
      setSrsSummary(null);
      setSrsSummaryError(null);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    if (selectedCourseId) {
      // No mostrar durante la transición el SRS de la lección o unidad anterior.
      setSrsSummary(null);
      setSrsSummaryError(null);
      loadSRSSummary(selectedCourseId, getCurrentSRSScope());
    }
  }, [selectedCourseId, studyScope, selectedLesson?.id, selectedUnit?.id]);

  useEffect(() => {
    if (!selectedLesson) return;

    let active = true;
    let cachedPackage = studyPackageCacheRef.current.get(selectedLesson.id);
    let cachedSession = studySessionCacheRef.current.get(selectedLesson.id);

    if (cachedPackage && !isSupportedStudyPackageVersion(cachedPackage.generatorVersion)) {
      studyPackageCacheRef.current.delete(selectedLesson.id);
      studySessionCacheRef.current.delete(selectedLesson.id);
      cachedPackage = undefined;
      cachedSession = undefined;
      clearLastStudyCache();
    }

    // Recuperar solo la última lección abierta. Esto hace rápida la vuelta a
    // la aplicación sin cargar todos los cursos en memoria ni reemplazar la
    // base de datos como fuente principal.
    if (!cachedPackage || !cachedSession) {
      try {
        const persisted = JSON.parse(localStorage.getItem(LAST_STUDY_CACHE_KEY) || 'null');
        if (
          persisted?.lessonId === selectedLesson.id &&
          isSupportedStudyPackageVersion(persisted?.studyPackage?.generatorVersion)
        ) {
          cachedPackage = cachedPackage || persisted.studyPackage;
          cachedSession = cachedSession || persisted.studySession;
          if (cachedPackage) studyPackageCacheRef.current.set(selectedLesson.id, cachedPackage);
          if (cachedSession) studySessionCacheRef.current.set(selectedLesson.id, cachedSession);
        }
      } catch {
        clearLastStudyCache();
      }
    }

    // El caché solo sirve como acelerador. Nunca se muestra como vigente ni
    // se reutiliza su sesión antes de confirmar el paquete actual en Supabase.
    setStudyPackageState({ status: 'loading' });
    setStudyLoadingMessage('Comprobando la versión actual de la lección...');
    setStudySession(null);

    const loadPackageAndSession = async () => {
      try {
        // Siempre se consulta el paquete persistido. Esto evita que una
        // versión vieja del navegador sobreviva a una regeneración o limpieza.
        const pckgRes = await fetchStudyPackage(selectedLesson.id);
        if (!active) return;
        let studyPackage = pckgRes.studyPackage;

        const cacheMatchesServer = Boolean(
          cachedPackage &&
          studyPackage &&
          cachedPackage.id === studyPackage.id &&
          cachedPackage.sourceKnowledgeFingerprint === studyPackage.sourceKnowledgeFingerprint
        );
        if (!cacheMatchesServer) {
          cachedSession = undefined;
          studyPackageCacheRef.current.delete(selectedLesson.id);
          studySessionCacheRef.current.delete(selectedLesson.id);
          clearLastStudyCache();
        }

        if (!active) return;

        const packageStatus = pckgRes.status || studyPackage?.status;
        if (!studyPackage || packageStatus === 'missing' || packageStatus === 'stale') {
          const hasMaterial = selectedLesson.materials?.some((material: any) => material.status !== 'error');
          if (!hasMaterial) {
            setStudyPackageState({
              status: 'missing',
              errorMessage: 'Esta lección todavía no tiene material. Regresa a Datos y súbelo primero.'
            });
            return;
          }

          setStudyLoadingMessage('Preparando actividades de estudio...');
          const generated = await generateStudyPackage(selectedLesson.id);
          if (!generated.success || !generated.studyPackage || generated.studyPackage.status !== 'ready') {
            throw new Error(generated.studyPackage?.errorMessage || 'No se pudieron preparar las actividades de estudio.');
          }
          studyPackage = generated.studyPackage;
          studyPackageCacheRef.current.set(selectedLesson.id, studyPackage);
        }

        if (studyPackage && studyPackage.status === 'ready') {
          studyPackageCacheRef.current.set(selectedLesson.id, studyPackage);
          setStudyPackageState({ status: 'ready', studyPackage });
          if (cacheMatchesServer && isStudySessionCompatible(cachedSession, studyPackage)) {
            try {
              const sessionState = await fetchStudySessionOutcomeState(selectedLesson.id, cachedSession!.id);
              if (!sessionState.hasPersistedOutcomes) {
                studySessionCacheRef.current.set(selectedLesson.id, cachedSession!);
                setStudySession(cachedSession);
                return;
              }
            } catch (sessionStateError) {
              // Si no podemos confirmar que la sesión cacheada está limpia,
              // se descarta por seguridad y se crea una sesión nueva.
              console.warn('No se pudo validar la sesión cacheada; se solicitará una nueva.', sessionStateError);
            }

            cachedSession = undefined;
            studySessionCacheRef.current.delete(selectedLesson.id);
            clearLastStudyCache();
          }

          setStudySession(null);
          ensureStudySession(selectedLesson.id)
            .then(sessRes => {
              if (!active) return;
              studySessionCacheRef.current.set(selectedLesson.id, sessRes.session);
              setStudySession(sessRes.session);
            })
            .catch(error => {
              if (active) {
                reportAppError(error, 'No se pudo preparar las actividades de esta lección.');
                setStudyPackageState(prev => ({
                  ...prev,
                  status: 'error',
                  errorMessage: error instanceof Error ? error.message : 'No se pudo preparar las actividades de esta lección.'
                }));
              }
            });
        } else {
          setStudyPackageState({
            status: packageStatus || 'error',
            studyPackage,
            errorMessage: studyPackage?.errorMessage
          });
        }
      } catch (err: any) {
        if (!active) return;
        reportAppError(err, 'No se pudo cargar el material de estudio.');
        setStudyPackageState({ status: 'error', errorMessage: err.message });
      }
    };

    loadPackageAndSession();

    return () => {
      active = false;
    };
  }, [selectedLesson?.id, studyLoadRequestVersion]);

  useEffect(() => {
    if (
      selectedLesson &&
      studyPackageState.status === 'ready' &&
      studyPackageState.studyPackage &&
      studySession
    ) {
      try {
        localStorage.setItem(LAST_STUDY_CACHE_KEY, JSON.stringify({
          lessonId: selectedLesson.id,
          studyPackage: studyPackageState.studyPackage,
          studySession
        }));
      } catch {
        // El acceso rápido es opcional; la aplicación sigue funcionando con
        // la información persistida en el servidor si el navegador no permite guardarlo.
      }
    }
  }, [selectedLesson?.id, studyPackageState.status, studyPackageState.studyPackage, studySession]);

  const handleNewStudySession = async () => {
    if (studyScope === 'unit') {
      if (!selectedCourseId || !selectedUnit) return;
      try {
        const sessRes = await fetchUnitReviewSession(selectedCourseId, selectedUnit.id);
        setUnitWorkspaceState(prev => ({ ...prev, session: sessRes.session }));
      } catch (err) {
        reportAppError(err, 'No se pudo preparar la nueva sesión de la unidad.');
        setUnitWorkspaceState(prev => ({
          ...prev,
          status: 'error',
          errorMessage: err instanceof Error ? err.message : 'No se pudo preparar la nueva sesión de la unidad.'
        }));
      }
      return;
    }

    if (!selectedLesson) return;
    try {
      setStudyPackageState(prev => ({ ...prev, status: 'loading' }));
      const sessRes = await fetchStudySession(selectedLesson.id);
      setStudySession(sessRes.session);
      setStudyPackageState(prev => ({ ...prev, status: 'ready' }));
    } catch (err: any) {
      reportAppError(err, 'No se pudo preparar la nueva sesión de estudio.');
      setStudyPackageState(prev => ({
        ...prev,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'No se pudo preparar la nueva sesión de estudio.'
      }));
    }
  };

  const handleRetryStudyPackage = async () => {
    if (!selectedLesson) return;

    const lessonId = selectedLesson.id;
    studyPackageCacheRef.current.delete(lessonId);
    studySessionCacheRef.current.delete(lessonId);
    clearLastStudyCache();
    setStudySession(null);
    setStudyLoadingMessage('Reintentando preparar las actividades...');
    setStudyPackageState({ status: 'loading' });

    try {
      const generated = await generateStudyPackage(lessonId);
      if (!generated.success || !generated.studyPackage || generated.studyPackage.status !== 'ready') {
        setStudyPackageState({
          status: 'error',
          studyPackage: generated.studyPackage,
          errorMessage: generated.studyPackage?.errorMessage || 'No se pudieron preparar las actividades.'
        });
        return;
      }

      studyPackageCacheRef.current.set(lessonId, generated.studyPackage);
      setStudyPackageState({ status: 'ready', studyPackage: generated.studyPackage });
      const sessionResult = await fetchStudySession(lessonId);
      studySessionCacheRef.current.set(lessonId, sessionResult.session);
      setStudySession(sessionResult.session);
    } catch (error: any) {
      reportAppError(error, 'No se pudo reintentar la preparación de las actividades.');
      setStudyPackageState({
        status: 'error',
        errorMessage: error?.message || 'No se pudieron preparar las actividades.'
      });
    }
  };

  const handleStartSrsReview = async () => {
    await handleNewStudySession();
    setPage('study');
    setCurrentMode(studyScope === 'unit' ? 'flashcards' : 'flashcards');
  };

  const [userStats, setUserStats] = useState<UserStats>(DEFAULT_INITIAL_GAMIFICATION);

  useEffect(() => {
    if (!selectedCourseId) {
      setUserStats(DEFAULT_INITIAL_GAMIFICATION);
      return;
    }

    let active = true;
    setUserStats(DEFAULT_INITIAL_GAMIFICATION);
    fetchGamificationState(selectedCourseId)
      .then(state => {
        if (active && state) {
          setUserStats(state);
        }
      })
      .catch(err => {
        if (active) reportAppError(err, 'No se pudo cargar la racha y los puntos del curso.');
      });

    return () => {
      active = false;
    };
  }, [selectedCourseId]);

  useEffect(() => {
    fetchCourses().then((fetchedCourses) => {
      setCourses(fetchedCourses);
      if (fetchedCourses.length === 1 && !selectedCourseId) {
        handleSelectCourse(fetchedCourses[0].id);
      }
    }).catch(err => reportAppError(err, 'No se pudieron cargar tus cursos.'));
  }, []);

  const handleSelectCourse = async (courseId: string) => {
    setSelectedCourseId(courseId);
    setStudyScope('lesson');
    setSelectedUnit(null);
    setSelectedUnitLessons([]);
    setHierarchy(null);
    setSelectedLesson(null);
    try {
      const preferredLessonId = localStorage.getItem(`last-lesson-for-course-${courseId}`);
      const data = await fetchCourseHierarchy(courseId, preferredLessonId);
      setHierarchy(data);
      const autoLesson = selectAutoLessonForCourse(courseId, data);
      setSelectedLesson(autoLesson);
    } catch (e) {
      reportAppError(e, 'No se pudo abrir el curso seleccionado.');
    }
  };

  const handleCreateCourse = async (title: string, description: string) => {
    try {
      const newCourse = await createCourseApi(title, description);
      setCourses(prev => [...prev, newCourse]);
      await handleSelectCourse(newCourse.id);
    } catch (e) {
      reportAppError(e, 'No se pudo crear el curso.');
    }
  };

  const handleRenameCourse = async (courseId: string, newTitle: string) => {
    try {
      await renameCourseApi(courseId, newTitle);
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, title: newTitle } : c));
      if (selectedCourseId === courseId) {
        setHierarchy(prev => prev ? { ...prev, title: newTitle } : null);
      }
    } catch (e) {
      reportAppError(e, 'No se pudo renombrar el curso.');
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    try {
      await deleteCourseApi(courseId);
      unitWorkspaceCacheRef.current.clear();
      studyPackageCacheRef.current.clear();
      studySessionCacheRef.current.clear();
      clearLastStudyCache();
      clearUnitWorkspaceCache(courseId);
      const updatedCourses = courses.filter(c => c.id !== courseId);
      setCourses(updatedCourses);
      if (selectedCourseId === courseId) {
        if (updatedCourses.length > 0) {
          await handleSelectCourse(updatedCourses[0].id);
        } else {
          setSelectedCourseId(null);
          setHierarchy(null);
          setSelectedLesson(null);
          setSelectedUnit(null);
          setSelectedUnitLessons([]);
          setUnitWorkspaceState({ status: 'idle' });
        }
      }
    } catch (e) {
      reportAppError(e, 'No se pudo eliminar el curso.');
    }
  };

  const handleCreateUnit = async (title: string) => {
    if (!selectedCourseId) return;
    try {
      await createUnitApi(selectedCourseId, title);
      const data = await fetchCourseHierarchy(selectedCourseId);
      setHierarchy(data);
    } catch (e) {
      reportAppError(e, 'No se pudo crear la unidad.');
    }
  };

  const handleRenameUnit = async (unitId: string, newTitle: string) => {
    try {
      await renameUnitApi(unitId, newTitle);
      if (selectedCourseId) {
        const data = await fetchCourseHierarchy(selectedCourseId);
        setHierarchy(data);
      }
    } catch (e) {
      reportAppError(e, 'No se pudo renombrar la unidad.');
    }
  };

  const handleDeleteUnit = async (unitId: string) => {
    try {
      await deleteUnitApi(unitId);
      if (selectedCourseId) {
        clearUnitWorkspaceCache(selectedCourseId, unitId);
        studyPackageCacheRef.current.clear();
        studySessionCacheRef.current.clear();
        clearLastStudyCache();
        const data = await fetchCourseHierarchy(selectedCourseId);
        setHierarchy(data);
        if (selectedUnit?.id === unitId || data.units?.every((u: any) => u.id !== selectedUnit?.id)) {
          setSelectedUnit(null);
          setSelectedUnitLessons([]);
          setUnitWorkspaceState({ status: 'idle' });
        }
        const wasDeleted = !data.units?.some((u: any) => u.lessons?.some((l: any) => l.id === selectedLesson?.id));
        if (wasDeleted) {
          setSelectedLesson(null);
        }
      }
    } catch (e) {
      reportAppError(e, 'No se pudo eliminar la unidad.');
    }
  };

  const handleCreateLesson = async (unitId: string, title: string) => {
    if (!selectedCourseId) return;
    try {
      await createLessonApi(unitId, title);
      const data = await fetchCourseHierarchy(selectedCourseId);
      setHierarchy(data);
    } catch (e) {
      reportAppError(e, 'No se pudo crear la lección.');
    }
  };

  const handleUploadDocumentsToUnit = async (unitId: string, files: File[]) => {
    const courseId = selectedCourseId;
    const failedFileNames: string[] = [];
    let succeeded = 0;

    // La carga de material puede cambiar el contenido relacionado del curso y
    // dejar paquetes anteriores desactualizados. Se volverán a consultar solo
    // cuando se abra una lección.
    studyPackageCacheRef.current.clear();
    studySessionCacheRef.current.clear();
    clearLastStudyCache();

    if (!courseId) {
      return { succeeded, failedFileNames: files.map(file => file.name) };
    }

    const refreshCurrentCourse = async () => {
      try {
        const data = await fetchCourseHierarchy(courseId);
        setHierarchy((current: any) => current?.id === courseId ? data : current);
      } catch (error) {
        reportAppError(error, 'No se pudo actualizar el curso después de importar documentos.');
      }
    };

    for (const file of files) {
      if (!/\.(pdf|txt)$/i.test(file.name)) {
        failedFileNames.push(file.name);
        continue;
      }

      try {
        const lessonTitle = lessonTitleFromFileName(file.name);
        const lesson = await createLessonApi(unitId, lessonTitle);
        await refreshCurrentCourse();

        const fileContentBase64 = await readFileAsBase64(file);
        const fileType = file.type || (file.name.toLowerCase().endsWith('.pdf')
          ? 'application/pdf'
          : 'text/plain');

        await uploadMaterialToLesson(
          lesson.id,
          file.name,
          fileType,
          fileContentBase64
        );
        succeeded++;
      } catch (error) {
        console.error(`Error procesando ${file.name}:`, error);
        failedFileNames.push(file.name);
      } finally {
        await refreshCurrentCourse();
      }
    }

    return { succeeded, failedFileNames };
  };

  const handleRenameLesson = async (lessonId: string, newTitle: string) => {
    try {
      await renameLessonApi(lessonId, newTitle);
      if (selectedCourseId) {
        const data = await fetchCourseHierarchy(selectedCourseId);
        setHierarchy(data);
        if (selectedLesson?.id === lessonId) {
          setSelectedLesson(prev => prev ? { ...prev, title: newTitle } : null);
        }
      }
    } catch (e) {
      reportAppError(e, 'No se pudo renombrar la lección.');
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    try {
      const parentUnitId = hierarchy?.units?.find((unit: any) =>
        unit.lessons?.some((lesson: any) => lesson.id === lessonId)
      )?.id;
      await deleteLessonApi(lessonId);
      if (selectedCourseId) {
        if (parentUnitId) {
          clearUnitWorkspaceCache(selectedCourseId, parentUnitId);
        }
        studyPackageCacheRef.current.delete(lessonId);
        studySessionCacheRef.current.delete(lessonId);
        clearLastStudyCache();
        const data = await fetchCourseHierarchy(selectedCourseId);
        setHierarchy(data);
        if (selectedLesson?.id === lessonId) {
          setSelectedLesson(null);
        }
        if (selectedUnit?.id === parentUnitId) {
          const refreshedUnit = data.units?.find((unit: any) => unit.id === parentUnitId);
          setSelectedUnit(refreshedUnit || null);
          setSelectedUnitLessons(refreshedUnit?.lessons || []);
          setUnitWorkspaceState({ status: 'idle' });
        }
      }
    } catch (e) {
      reportAppError(e, 'No se pudo eliminar la lección.');
    }
  };

  const handleUploadClick = (lessonId: string) => {
    setActiveUploadLessonId(lessonId);
    setIsUploaderOpen(true);
  };

  const handleSelectLesson = (lesson: any) => {
    setSelectedLesson(lesson);
    setSmaAutoPrepare(false);
    setStudyScope('lesson');
    setSelectedUnit(null);
    setSelectedUnitLessons([]);
    // La entrada siempre parte de una comprobación contra el servidor. Así
    // una selección nueva no puede abrir una sesión vieja por accidente.
    setStudyPackageState({ status: 'loading' });
    setStudySession(null);
    setStudyLoadingMessage('Comprobando la versión actual de la lección...');
    if (selectedCourseId) {
      localStorage.setItem(`last-lesson-for-course-${selectedCourseId}`, lesson.id);
    }
    // También fuerza la recarga cuando el usuario pulsa la misma lección que
    // ya estaba seleccionada; el ID no cambia y por sí solo no reactivaría el efecto.
    setStudyLoadRequestVersion(version => version + 1);
    setPage('study');
    setCurrentMode('guide');
  };

  const handleMaterialAdded = (material: any, updatedLesson: any, studyPackage?: StudyPackage, preparedSession?: StudySession) => {
    setSelectedLesson(updatedLesson);
    studyPackageCacheRef.current.clear();
    studySessionCacheRef.current.clear();
    clearLastStudyCache();

    if (studyPackage?.status === 'ready') {
      studyPackageCacheRef.current.set(updatedLesson.id, studyPackage);

      if (preparedSession) {
        studySessionCacheRef.current.set(updatedLesson.id, preparedSession);
      } else {
        // Compatibilidad con respuestas antiguas del servidor: si no llega la
        // sesión preparada, se solicita en segundo plano.
        fetchStudySession(updatedLesson.id)
          .then(result => {
            studySessionCacheRef.current.set(updatedLesson.id, result.session);
            if (selectedLesson?.id === updatedLesson.id) {
              setStudySession(result.session);
            }
          })
          .catch(error => {
            reportAppError(error, 'No se pudo preparar las actividades de esta lección.');
            setStudyPackageState(prev => ({
              ...prev,
              status: 'error',
              errorMessage: error instanceof Error ? error.message : 'No se pudo preparar las actividades de esta lección.'
            }));
          });
      }
      setStudyPackageState({ status: 'ready', studyPackage });
      setStudySession(preparedSession || null);
    } else {
      setStudySession(null);
      setStudyPackageState({
        status: studyPackage?.status === 'stale' ? 'stale' : 'error',
        studyPackage,
        errorMessage: studyPackage?.errorMessage || 'Las actividades no pudieron prepararse.'
      });
    }

    // Después de subir material, permanecemos en Datos para que el usuario
    // vea el estado de la lección. Al pulsar la fila, el estudio ya está listo.
  };

  const handleMaterialProcessingStart = (lessonId: string) => {
    setProcessingLessonId(lessonId);
  };

  const handleMaterialProcessingEnd = async (lessonId: string, refreshHierarchy = true) => {
    setProcessingLessonId(current => current === lessonId ? null : current);
    if (!refreshHierarchy || !selectedCourseId) return;

    try {
      const data = await fetchCourseHierarchy(selectedCourseId);
      setHierarchy(current => current?.id === selectedCourseId ? data : current);
    } catch (error) {
      reportAppError(error, 'No se pudo actualizar el estado del material.');
    }
  };

  const handleDeleteMaterial = async (materialId: string, lessonId: string) => {
    try {
      await deleteMaterialApi(materialId);
      studyPackageCacheRef.current.clear();
      studySessionCacheRef.current.clear();
      clearLastStudyCache();
      if (selectedCourseId) {
        const data = await fetchCourseHierarchy(selectedCourseId);
        setHierarchy(data);
        // Refresh selectedLesson if it matches
        if (selectedLesson?.id === lessonId) {
          const unit = data.units?.find((u: any) => u.lessons?.some((l: any) => l.id === lessonId));
          const lesson = unit?.lessons?.find((l: any) => l.id === lessonId);
          if (lesson) setSelectedLesson(lesson);
        }
      }
    } catch (e: any) {
      reportAppError(e, 'No se pudo eliminar el material.');
    }
  };

  const handleDocumentAdded = (newDoc: ProcessedDocument) => {
    setDocuments(prev => [newDoc, ...prev]);
    setActiveDoc(newDoc);
    setCurrentMode('guide');
  };

  const sentOutcomesRef = React.useRef<Set<string>>(new Set());
  // Conserva el mismo payload si una petición falla después de haber llegado
  // al servidor. Así un reintento puede reparar lo que falte sin cambiar la
  // fecha ni las claves de la respuesta original.
  const pendingOutcomesRef = React.useRef(new Map<string, {
    outcome: StudyActivityOutcome | ReviewActivityOutcome;
    gamification: Partial<GamificationEvent>;
  }>());

  const courseTitlesMap = useMemo(() => {
    const map = new Map<string, string>();
    if (hierarchy && hierarchy.units) {
      hierarchy.units.forEach((u: any) => {
        map.set(u.id, u.title);
        if (u.lessons) {
          u.lessons.forEach((l: any) => {
            map.set(l.id, l.title);
          });
        }
      });
    }
    return map;
  }, [hierarchy]);

  const handleStudyActivityResult = async (result: StudyActivityResult) => {
    if (!selectedCourseId) return;

    if (studyScope === 'unit') {
      if (!selectedUnit || !unitWorkspaceState.package || !unitWorkspaceState.session) {
        reportAppError(null, 'No se pudo registrar la respuesta porque la sesión de la unidad no está lista.');
        return;
      }

      const packageId = unitWorkspaceState.package.id;
      const sessionId = unitWorkspaceState.session.id;
      const outcomeKey = `unit:${sessionId}:${result.activityId}:${result.status || 'completed'}`;
      if (sentOutcomesRef.current.has(outcomeKey)) {
        return;
      }
      sentOutcomesRef.current.add(outcomeKey);

      const normalizedScore = Math.max(0, Math.min(1, result.score));
      const matchingAct = unitWorkspaceState.package.activities.find(a => a.id === result.activityId);
      const evalLevel = matchingAct?.evalLevel || 'recall';

      const pending = pendingOutcomesRef.current.get(outcomeKey);
      const unitOutcome: ReviewActivityOutcome = pending
        ? pending.outcome as ReviewActivityOutcome
        : {
            idempotencyKey: `outcome-unit-${sessionId}-${result.activityId}-${result.status || 'completed'}`,
            courseId: selectedCourseId,
            scope: 'unit',
            unitId: selectedUnit.id,
            packageId,
            sessionId,
            activityId: result.activityId,
            kind: result.kind,
            evalLevel,
            courseKnowledgeItemIds: matchingAct?.courseKnowledgeItemIds || [],
            lessonIds: matchingAct?.lessonIds || [],
            relationIds: matchingAct?.relationIds || [],
            score: normalizedScore,
            status: result.status || 'completed',
            occurredAt: new Date().toISOString()
          };

      const gamificationPayload: Partial<GamificationEvent> = pending?.gamification || {
        id: `game-ev-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`,
        idempotencyKey: `game-unit-${sessionId}-${result.activityId}-${result.status || 'completed'}`,
        outcomeKey: unitOutcome.idempotencyKey,
        courseId: selectedCourseId,
        unitId: selectedUnit.id,
        activityKind: result.kind,
        xpEarned: Math.round(normalizedScore * 20),
        cardsMasteredDelta: result.kind === 'flashcard' && normalizedScore >= 0.8 ? 1 : 0,
        quizzesDelta: result.kind === 'quiz' ? 1 : 0,
        gamesDelta: (result.kind === 'match' || result.kind === 'speed' || result.kind === 'cloze') ? 1 : 0,
        occurredAt: unitOutcome.occurredAt,
        status: result.status || 'completed'
      };
      if (!pending) pendingOutcomesRef.current.set(outcomeKey, { outcome: unitOutcome, gamification: gamificationPayload });

      try {
        const outcomeRes = await submitUnitReviewOutcome(selectedCourseId, selectedUnit.id, unitOutcome, gamificationPayload);
        if (outcomeRes.masterySummary) {
          setUnitWorkspaceState(prev => ({ ...prev, masterySummary: outcomeRes.masterySummary }));
        }
        await loadSRSSummary(selectedCourseId, getCurrentSRSScope());
        if (outcomeRes.gamificationState) {
          setUserStats(outcomeRes.gamificationState);
        }
        pendingOutcomesRef.current.delete(outcomeKey);
      } catch (err) {
        reportAppError(err, 'No se pudo guardar la respuesta del repaso de la unidad.');
        sentOutcomesRef.current.delete(outcomeKey);
      }
      return;
    }

    // Modo lección
    if (!selectedLesson) {
      return;
    }
    const packageId = studyPackageState.studyPackage?.id;
    const sessionId = studySession?.id;
    if (!packageId || !sessionId) {
      reportAppError(null, 'No se pudo registrar la respuesta porque la sesión de estudio no está lista.');
      return;
    }

    const outcomeKey = `${sessionId}:${result.activityId}:${result.status || 'completed'}`;
    if (sentOutcomesRef.current.has(outcomeKey)) {
      console.log("Outcome ya enviado o en proceso en esta sesión:", outcomeKey);
      return;
    }
    sentOutcomesRef.current.add(outcomeKey);

    const normalizedScore = Math.max(0, Math.min(1, result.score));
    if (!Number.isFinite(normalizedScore)) {
      reportAppError(null, 'No se pudo registrar la respuesta porque la puntuación no es válida.');
      sentOutcomesRef.current.delete(outcomeKey);
      return;
    }

    const lessonKnowledgeItemIds = [...result.lessonKnowledgeItemIds];
    const pending = pendingOutcomesRef.current.get(outcomeKey);
    const outcome: StudyActivityOutcome = pending
      ? pending.outcome as StudyActivityOutcome
      : {
          idempotencyKey: `outcome-${sessionId}-${result.activityId}-${result.status || 'completed'}`,
          courseId: selectedCourseId,
          lessonId: selectedLesson.id,
          packageId,
          sessionId,
          activityId: result.activityId,
          kind: result.kind,
          lessonKnowledgeItemIds,
          score: normalizedScore,
          occurredAt: new Date().toISOString(),
          status: result.status || 'completed'
        };

    const gamificationPayload: Partial<GamificationEvent> = pending?.gamification || {
      id: `game-ev-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`,
      idempotencyKey: `game-lesson-${sessionId}-${result.activityId}-${result.status || 'completed'}`,
      outcomeKey: outcome.idempotencyKey,
      courseId: selectedCourseId,
      lessonId: selectedLesson.id,
      unitId: selectedUnit?.id || (selectedLesson as any).unitId,
      activityKind: result.kind,
      xpEarned: Math.round(normalizedScore * 20),
      cardsMasteredDelta: result.kind === 'flashcard' && normalizedScore >= 0.8 ? 1 : 0,
      quizzesDelta: result.kind === 'quiz' ? 1 : 0,
      gamesDelta: (result.kind === 'match' || result.kind === 'speed' || result.kind === 'cloze') ? 1 : 0,
      occurredAt: outcome.occurredAt,
      status: result.status || 'completed'
    };
    if (!pending) pendingOutcomesRef.current.set(outcomeKey, { outcome, gamification: gamificationPayload });

    try {
      const outcomeRes = await submitStudyActivityOutcome(outcome, gamificationPayload);
      await loadSRSSummary(selectedCourseId, getCurrentSRSScope());
      if (outcomeRes.gamificationState) {
        setUserStats(outcomeRes.gamificationState);
      }
      pendingOutcomesRef.current.delete(outcomeKey);
      await loadLearningState(selectedCourseId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      const sessionIsObsolete = /packageId|paquete|actividad|sesión|stale|obsoleto/i.test(message);
      if (!sessionIsObsolete) {
        reportAppError(err, 'No se pudo guardar la respuesta de estudio.');
      }
      sentOutcomesRef.current.delete(outcomeKey);
      if (sessionIsObsolete) {
        studyPackageCacheRef.current.delete(selectedLesson.id);
        studySessionCacheRef.current.delete(selectedLesson.id);
        clearLastStudyCache();
        setStudySession(null);
        setCurrentMode('guide');
        setStudyPackageState({ status: 'loading' });
        setStudyLoadRequestVersion(version => version + 1);
      }
    }
  };

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const computedActiveDoc = useMemo(() => {
    if (studyScope === 'unit') {
      if (!selectedUnit) return null;
      const courseKnowledgeToUse = unitWorkspaceState.courseKnowledge || learningState?.courseKnowledge;
      const fallbackKeyConcepts = getUnitKeyConcepts(selectedUnitLessons, courseKnowledgeToUse);

      if (unitWorkspaceState.package && unitWorkspaceState.package.status === 'ready') {
        const session = unitWorkspaceState.session;
        let isSessionCompatible = false;
        if (session && session.packageId === unitWorkspaceState.package.id) {
          const packageActIds = new Set(unitWorkspaceState.package.activities.map(a => a.id));
          isSessionCompatible = session.activityIds.length > 0 && session.activityIds.every(id => packageActIds.has(id));
        }

        if (isSessionCompatible && session) {
          try {
            return adaptReviewPackageToProcessedDocument(
              selectedUnit,
              selectedUnitLessons,
              courseKnowledgeToUse,
              unitWorkspaceState.package,
              session
            );
          } catch (err) {
            renderErrorRef.current = err instanceof Error
              ? err.message
              : 'No se pudo mostrar correctamente el repaso de la unidad.';
          }
        }
      }

      // Fallback seguro: siempre produce un ProcessedDocument con los conceptos de la unidad
      return {
        id: selectedUnit.id,
        title: `Unidad: ${selectedUnit.title}`,
        summary: `Resumen integrador de la unidad "${selectedUnit.title}", integrando ${selectedUnitLessons.length} lecciones y ${fallbackKeyConcepts.length} conceptos clave.`,
        subject: "Repaso de Unidad",
        estimatedReadingMinutes: Math.max(3, selectedUnitLessons.length * 2),
        wordCount: selectedUnitLessons.reduce((acc, l) => acc + (l.summary?.length || 0), 0),
        chunks: selectedUnitLessons.map(l => ({
          id: `chunk-${l.id}`,
          section: l.title,
          text: l.summary || ''
        })),
        keyConcepts: fallbackKeyConcepts,
        flashcards: [],
        quizQuestions: [],
        matchPairs: [],
        speedQuestions: [],
        clozeItems: [],
        uploadedAt: new Date().toISOString(),
        fileName: selectedUnit.title,
        scope: 'unit',
        unitId: selectedUnit.id
      };
    }

    // Ámbito de lección
    if (!selectedLesson) return activeDoc;
    if (studyPackageState.status === 'ready' && studyPackageState.studyPackage) {
      try {
        return studySession
          ? adaptStudyPackageToProcessedDocument(selectedLesson, studyPackageState.studyPackage, studySession)
          : adaptStudyPackageGuideToProcessedDocument(selectedLesson, studyPackageState.studyPackage);
      } catch (e) {
        renderErrorRef.current = e instanceof Error
          ? e.message
          : 'No se pudo mostrar correctamente el material de estudio.';
        return null;
      }
    }
    // No mostrar la jerarquía local como sustituto mientras el paquete actual
    // se está cargando. Esa ruta provisional generaba durante unos instantes
    // todas las tarjetas antiguas (34 conceptos, 31 flashcards y 13 quizzes)
    // antes de que llegara el StudyPackage vigente.
    return null;
  }, [
    studyScope,
    selectedUnit,
    selectedUnitLessons,
    unitWorkspaceState,
    learningState?.courseKnowledge,
    selectedLesson,
    studyPackageState,
    studySession,
    activeDoc,
    selectedCourseId
  ]);

  useEffect(() => {
    if (renderErrorRef.current) {
      const message = renderErrorRef.current;
      renderErrorRef.current = null;
      reportAppError(new Error(message), 'No se pudo mostrar correctamente el contenido.');
    }
  }, [computedActiveDoc]);

  const parentUnit = hierarchy?.units?.find(u => u.id === (selectedLesson?.unitId || selectedUnit?.id));
  const parentUnitTitle = parentUnit ? parentUnit.title : selectedUnit ? selectedUnit.title : undefined;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* Top Navbar Header */}
      <Navbar
        currentMode={currentMode}
        onSelectMode={(mode) => {
          setCurrentMode(mode);
          setPage('study');
        }}
        activeDoc={computedActiveDoc}
        documents={documents}
        onSelectDoc={setActiveDoc}
        onOpenUpload={() => {
          setActiveUploadLessonId(null);
          setIsUploaderOpen(true);
        }}
        userStats={userStats}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        page={page}
        onGoToCourses={() => setPage('courses')}
        hasLesson={studyScope === 'unit' ? Boolean(selectedUnit) : (selectedLesson !== null || !selectedCourseId)}
        studyScope={studyScope}
        studyContextTitle={studyScope === 'unit' ? (selectedUnit?.title || '') : (selectedLesson?.title || '')}
        parentUnitTitle={studyScope === 'lesson' ? parentUnitTitle : undefined}
        isUpdatingBackground={studyScope === 'unit' ? unitWorkspaceState.isUpdatingBackground : false}
      />

      {appError && (
        <div
          role="alert"
          className="mx-4 mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 shadow-sm sm:mx-6 lg:mx-auto lg:w-full lg:max-w-7xl"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <p className="flex-1 leading-5">{appError}</p>
          <button
            type="button"
            onClick={() => setAppError(null)}
            className="rounded-md px-2 text-lg leading-none text-rose-600 hover:bg-rose-100"
            aria-label="Cerrar aviso"
          >
            ×
          </button>
        </div>
      )}

      {/* Main View Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

        {page === 'courses' ? (
          <MisCursosPage
            courses={courses}
            selectedCourseId={selectedCourseId}
            hierarchy={hierarchy}
            onSelectCourse={handleSelectCourse}
            onCreateCourse={handleCreateCourse}
            onDeleteCourse={handleDeleteCourse}
            onRenameCourse={handleRenameCourse}
            onCreateUnit={handleCreateUnit}
            onCreateLesson={handleCreateLesson}
            onUploadDocuments={handleUploadDocumentsToUnit}
            onUploadClick={handleUploadClick}
            processingLessonId={processingLessonId}
            onSelectLesson={handleSelectLesson}
            onDeleteMaterial={handleDeleteMaterial}
            selectedLessonId={selectedLesson?.id || null}
            onRenameUnit={handleRenameUnit}
            onDeleteUnit={handleDeleteUnit}
            onRenameLesson={handleRenameLesson}
            onDeleteLesson={handleDeleteLesson}
            onPrepareExam={handlePrepareExam}
            onResetUnitProgress={handleResetUnitProgress}
            onChangeModel={handleModelChange}
            activeModelSelection={activeModelSelection}
          />
        ) : (
          /* Pantalla de Estudio Unificada (Lección o Unidad) */
          <div className="space-y-4">
            {/* Botón Volver a Datos */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setPage('courses')}
                className="flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 font-medium transition-colors"
                id="back-to-courses-button"
              >
                <ArrowLeft className="w-4 h-4" />
                Datos
              </button>

              {studyScope === 'unit' && currentMode !== 'smaExam' && (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  Repaso Integrador de Unidad
                </span>
              )}
            </div>

            {studyScope === 'unit' && currentMode === 'smaExam' && selectedCourseId && selectedUnit ? (
              <SmaExamView
                courseId={selectedCourseId}
                unitId={selectedUnit.id}
                autoPrepare={smaAutoPrepare}
              />
            ) : currentMode === 'plan' || currentMode === 'analytics' ? (
              <AnalyticsView
                document={computedActiveDoc || undefined}
                srsSummary={srsSummary}
                srsError={srsSummaryError}
                status={studyScope === 'unit' ? (unitWorkspaceState.status === 'loading' ? 'loading' : unitWorkspaceState.status === 'error' ? 'error' : 'ready') : learningStateStatus}
                error={studyScope === 'unit' ? (unitWorkspaceState.errorMessage || null) : learningStateError}
                courseTitlesMap={courseTitlesMap}
                studyScope={studyScope}
                selectedLessonId={selectedLesson?.id}
                selectedUnitId={selectedUnit?.id || selectedLesson?.unitId}
                parentUnitTitle={parentUnitTitle}
                unitTitle={selectedUnit?.title || parentUnitTitle}
                onStartNextSession={handleNewStudySession}
                hasPackage={studyScope === 'unit' ? Boolean(unitWorkspaceState.package && unitWorkspaceState.package.status === 'ready') : true}
                packageStatus={studyScope === 'unit' ? unitWorkspaceState.status : 'ready'}
                onPreparePackage={handlePrepareUnitReview}
                isGeneratingReview={isGeneratingUnitReview}
                onStartSrsReview={handleStartSrsReview}
                onSelectMode={(mode) => setCurrentMode(mode)}
              />
            ) : studyScope === 'unit' && (unitWorkspaceState.status === 'missing' || unitWorkspaceState.status === 'stale') && currentMode !== 'guide' ? (
              /* Unidad sin paquete o desactualizada intentando ver actividades */
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 max-w-md mx-auto shadow-sm my-12 text-slate-800">
                <Sparkles className="w-12 h-12 text-indigo-600 mx-auto" />
                <h2 className="text-xl font-bold text-slate-900">
                  {unitWorkspaceState.status === 'stale' ? 'Repaso de unidad desactualizado' : 'Repaso de unidad no preparado'}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  {unitWorkspaceState.status === 'stale'
                    ? 'El contenido de las lecciones ha cambiado. Por favor, actualiza las actividades de repaso.'
                    : 'Genera las actividades de repaso integrador para practicar todos los conceptos de la unidad.'}
                </p>
                <button
                  onClick={handlePrepareUnitReview}
                  disabled={isGeneratingUnitReview}
                  className="flex items-center gap-2 mx-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-indigo-200 transition-all"
                >
                  {isGeneratingUnitReview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{isGeneratingUnitReview ? 'Preparando repaso...' : unitWorkspaceState.status === 'stale' ? 'Actualizar Repaso' : 'Preparar Repaso'}</span>
                </button>
              </div>
            ) : studyScope === 'lesson' && selectedLesson && studyPackageState.status !== 'ready' ? (
              /* Lección sin paquete cargado */
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 max-w-md mx-auto shadow-sm my-12 text-slate-800">
                {studyPackageState.status === 'loading' && (
                  <>
                    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <h2 className="text-xl font-bold text-slate-900">{studyLoadingMessage}</h2>
                    <p className="text-sm text-slate-500 font-medium">Estamos preparando tus actividades de estudio personalizadas...</p>
                  </>
                )}
                {studyPackageState.status === 'missing' && (
                  <>
                    <BookOpen className="w-12 h-12 text-amber-500 mx-auto" />
                    <h2 className="text-xl font-bold text-slate-900">Paquete de actividades no generado</h2>
                    <p className="text-sm text-slate-500 font-medium">
                      {studyPackageState.errorMessage || 'Esta lección todavía no tiene actividades de estudio preparadas.'}
                    </p>
                    <button
                      onClick={() => setPage('courses')}
                      className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Ir a Datos
                    </button>
                  </>
                )}
                {studyPackageState.status === 'stale' && (
                  <>
                    <BookOpen className="w-12 h-12 text-yellow-500 mx-auto" />
                    <h2 className="text-xl font-bold text-slate-900">Paquete de estudio desactualizado</h2>
                    <p className="text-sm text-slate-500 font-medium">
                      El contenido original de la lección ha cambiado.
                      Por favor, regenera las actividades para continuar.
                    </p>
                    <button
                      onClick={() => setPage('courses')}
                      className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Ir a Datos
                    </button>
                  </>
                )}
                {studyPackageState.status === 'error' && (
                  <>
                    <BookOpen className="w-12 h-12 text-red-500 mx-auto" />
                    <h2 className="text-xl font-bold text-slate-900">Fallo al cargar el paquete</h2>
                    <p className="text-sm text-slate-500 font-medium">{studyPackageState.errorMessage || "Ocurrió un error inesperado al procesar las actividades."}</p>
                    <button
                      onClick={handleRetryStudyPackage}
                      className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200"
                    >
                      <Loader2 className="w-4 h-4" />
                      Reintentar preparación
                    </button>
                    <button
                      onClick={() => setPage('courses')}
                      className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Volver a Datos
                    </button>
                  </>
                )}
              </div>
            ) : computedActiveDoc ? (
              <>
                {(studyScope === 'lesson' && !studySession && currentMode !== 'guide') ||
                 (studyScope === 'unit' && unitWorkspaceState.package?.status === 'ready' && !unitWorkspaceState.session && currentMode !== 'guide' && currentMode !== 'analytics') ? (
                  <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3 max-w-md mx-auto shadow-sm my-12 text-slate-800">
                    <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <h2 className="text-lg font-bold text-slate-900">
                      {studyScope === 'unit' ? 'Preparando la ronda de esta unidad...' : 'Preparando las actividades...'}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {studyScope === 'unit'
                        ? 'La guía de la unidad ya está disponible. La ronda de actividades se abrirá en unos segundos.'
                        : 'La guía ya está disponible. Las actividades prácticas se abrirán en unos segundos.'}
                    </p>
                  </div>
                ) : (
                  <>
                    {currentMode === 'guide' && <StudyGuideView document={computedActiveDoc} />}
                    {currentMode === 'flashcards' && (
                      <FlashcardsView
                        document={computedActiveDoc}
                        onStudyActivityResult={handleStudyActivityResult}
                        onNewSession={handleNewStudySession}
                      />
                    )}
                    {currentMode === 'quiz' && (
                      <QuizView
                        document={computedActiveDoc}
                        onStudyActivityResult={handleStudyActivityResult}
                        onNewSession={handleNewStudySession}
                      />
                    )}
                    {currentMode === 'arcade' && (
                      <ArcadeView
                        document={computedActiveDoc}
                        onStudyActivityResult={handleStudyActivityResult}
                        onNewSession={handleNewStudySession}
                      />
                    )}
                    {currentMode === 'tutor' && <TutorChatView document={computedActiveDoc} />}
                  </>
                )}
              </>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 max-w-md mx-auto shadow-sm my-12 text-slate-800">
                <BookOpen className="w-12 h-12 text-indigo-500 mx-auto animate-bounce" />
                <h2 className="text-xl font-bold text-slate-900">
                  {studyScope === 'unit'
                    ? (selectedUnitLessons.length === 0 ? 'Unidad sin lecciones' : 'Cargando contenido de la unidad...')
                    : 'Lección sin contenido analizado'}
                </h2>
                <p className="text-sm text-slate-500">
                  {studyScope === 'unit'
                    ? (selectedUnitLessons.length === 0 ? 'Añade lecciones con contenido a la unidad para repasarla.' : 'Estamos preparando el contenido para el repaso de la unidad.')
                    : 'Sube un archivo TXT o PDF en la lección desde Datos para comenzar.'}
                </p>
                <button
                  onClick={() => setPage('courses')}
                  className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver a Datos
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Document Uploader Modal */}
      <DocumentUploader
        isOpen={isUploaderOpen}
        onClose={() => setIsUploaderOpen(false)}
        onDocumentAdded={(newDoc) => {
          setDocuments(prev => [newDoc, ...prev]);
          setActiveDoc(newDoc);
          setCurrentMode('guide');
        }}
        lessonId={activeUploadLessonId}
        onMaterialAdded={handleMaterialAdded}
        onMaterialProcessingStart={handleMaterialProcessingStart}
        onMaterialProcessingEnd={handleMaterialProcessingEnd}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 font-medium">
        LumoStudy AI • Laboratorio de Aprendizaje Activo Gamificado estilo Bento Grid
      </footer>

    </div>
  );
}
