# MAPA TÉCNICO COMPLETO DE LUMOSTUDY
**Documento de Conocimiento Técnico Verificable del Proyecto**  
*Fecha de generación: 2026-08-21 | Versión de arquitectura: Full-Stack React 19 + Express + Supabase*

---

# 1. RESUMEN GENERAL DE LUMOSTUDY

**LumoStudy** es una plataforma web full-stack de aprendizaje activo, estructurado y adaptativo potenciado por Inteligencia Artificial (Google Gemini).

El flujo jerárquico real en el código es:
```text
Usuario → Curso → Unidad → Lección → Material Fuente (PDF/TXT) → Conceptos de Lección (KnowledgeItems)
  ↓
Consolidación en Conocimiento Canónico del Curso (CourseKnowledgeItem) y Relaciones
  ↓
Generación de Actividades de Estudio / Repaso (Flashcards, Quizzes, Minijuegos)
  ↓
Sesión de Estudio / Repaso (Entrega y rotación adaptativa)
  ↓
Envío de Resultados (StudyActivityOutcome / ReviewActivityOutcome)
  ↓
Cálculo de Proyección de Dominio (Mastery) + Repetición Espaciada (SRS) + Gamificación (XP/Rachas)
  ↓
Persistencia Atómica en Supabase (PostgreSQL / RPCs)
```

---

# 2. MAPA GENERAL DEL PROYECTO

Árbol simplificado con los archivos de importancia funcional y su propósito exacto:

```text
LumoStudy-Final/
├── index.html                                 # Punto de entrada HTML montado por Vite
├── package.json                               # Definición de scripts, dependencias y devDependencies
├── tsconfig.json                              # Configuración del compilador TypeScript
├── vite.config.ts                             # Configuración de bundling Vite con Tailwind CSS y React plugin
├── server.ts                                  # Servidor Express, endpoints de ingesta TXT/PDF y chat con IA
│
├── src/                                       # Código fuente del Frontend (React 19 + TypeScript)
│   ├── main.tsx                               # Entrada de renderizado React DOM en #root
│   ├── App.tsx                                # Componente raíz, orquestador de estado global y vistas
│   ├── types.ts                               # Contratos TypeScript universales de dominio y datos
│   ├── studyPackageAdapter.ts                 # Adaptador de StudyPackage a ProcessedDocument para la UI
│   ├── reviewPackageAdapter.ts                # Adaptador de ReviewPackage a ProcessedDocument para la UI
│   │
│   ├── components/                            # Vistas y componentes de interfaz de usuario
│   │   ├── Navbar.tsx                         # Barra superior con navegación de modos y resumen de nivel/XP
│   │   ├── MisCursosPage.tsx                  # Gestión de cursos, unidades, lecciones y carga de documentos
│   │   ├── DocumentUploader.tsx               # Modal interactivo para subir archivos TXT/PDF a una lección
│   │   ├── StudyGuideView.tsx                 # Vista de lectura de teoría estructurada y conceptos
│   │   ├── FlashcardsView.tsx                 # Carrusel de tarjetas mnemotécnicas con calificación SRS
│   │   ├── QuizView.tsx                       # Cuestionario de opción múltiple con retroalimentación inmediata
│   │   ├── ArcadeView.tsx                     # Centro de minijuegos (Emparejar, Velocidad V/F, Completar espacios)
│   │   ├── TutorChatView.tsx                  # Chat interactivo con el tutor inteligente Spark.E
│   │   ├── StudyPlanView.tsx                  # Plan de estudio adaptativo y priorización de conceptos SRS
│   │   ├── AnalyticsView.tsx                  # Panel de métricas de retención, cobertura, radar cognitivo y dominio
│   │   ├── StudyCoverageSummary.tsx           # Barra de progreso visual de cobertura de conceptos
│   │   └── review/
│   │       └── UnitReviewView.tsx             # Espacio de trabajo de repaso integrador de unidad
│   │
│   ├── services/
│   │   └── api.ts                             # Cliente HTTP para todas las llamadas API frontend -> backend
│   │
│   ├── data/
│   │   └── sampleDocuments.ts                 # Documentos demo locales usados como fallback inicial
│   │
│   └── utils/
│       ├── audio.ts                           # Sintetizador Web Audio API para efectos de sonido
│       └── contextLabels.ts                   # Generador de etiquetas contextuales (Lección vs Unidad)
│
├── server/                                    # Código fuente del Backend (Node.js / Express / TypeScript)
│   ├── config/
│   │   └── serverPort.ts                      # Resolución de puerto dinámico/estático para Express
│   │
│   ├── data/
│   │   ├── coursePersistenceLock.ts           # Mutex en memoria para serializar mutaciones por curso
│   │   └── model_config.json                  # Configuración persistente del modelo activo de IA
│   │
│   ├── knowledge/                             # Motores de análisis didáctico e ingesta de conocimiento
│   │   ├── lessonAnalyzer.ts                  # Extracción de conceptos de lecciones mediante Gemini AI
│   │   ├── lessonOmissionAudit.ts             # Auditoría de conceptos omitidos en fragmentos de texto
│   │   ├── courseKnowledgeEngine.ts           # Consolidación incremental de conceptos en grafo de curso
│   │   ├── courseKnowledgeOrchestrator.ts     # Orquestación de commit de conocimiento con mutex
│   │   └── modelConfig.ts                     # Getters y setters para el modelo de IA seleccionado
│   │
│   ├── study/                                 # Lógica de dominio pedagógico a nivel de Lección
│   │   ├── studyPackageGenerator.ts           # Generador de paquetes de estudio (Guía + Actividades IA)
│   │   ├── studyPackageValidation.ts          # Validación estricta de estructura y alias de actividades
│   │   ├── studySessionSelector.ts            # Selector determinista y cuotas de actividades por sesión
│   │   ├── adaptiveStudyPlan.ts               # Algoritmo de priorización de conceptos (Weak, New, Review)
│   │   ├── courseLearningState.ts             # Agregación del estado de aprendizaje completo del curso
│   │   ├── masteryDomain.ts                   # Cálculo determinista de dominio por concepto, lección y unidad
│   │   ├── srsDomain.ts                       # Algoritmo SM-2 modificado de repetición espaciada
│   │   ├── gamificationDomain.ts              # Cálculo determinista de XP, nivel, rachas y radar cognitivo
│   │   └── tutorContext.ts                    # Construcción de contexto enriquecido para el tutor Spark.E
│   │
│   ├── review/                                # Lógica de dominio de repaso a nivel de Unidad / Curso
│   │   ├── reviewPackageGenerator.ts          # Generador de actividades integradoras de unidad con IA
│   │   ├── reviewPackageValidation.ts         # Validación de contratos de actividades de repaso
│   │   ├── reviewSessionSelector.ts           # Selector de actividades para rondas de repaso de unidad
│   │   └── unitMasteryDomain.ts               # Evaluación multinivel (Recall, Connection, Application)
│   │
│   ├── persistence/                           # Capa de persistencia con Supabase
│   │   ├── persistenceMode.ts                 # Validación de modo único de persistencia ("supabase")
│   │   ├── persistenceGateway.ts              # Gateway central de repositorios y helpers de pertenencia
│   │   ├── supabaseServerClient.ts            # Cliente Supabase inicializado con SERVICE_ROLE_KEY
│   │   ├── courseRepository.ts                # Interfaz de lectura ICourseRepository
│   │   ├── courseWriteRepository.ts           # Interfaz de escritura ICourseWriteRepository
│   │   ├── supabaseCourseRepository.ts        # Implementación de lecturas en tablas de Supabase
│   │   ├── supabaseCourseWriteRepository.ts   # Implementación de mutaciones mediante RPCs en Supabase
│   │   └── supabaseRowMappers.ts              # Mapeo de filas SQL a interfaces TypeScript
│   │
│   ├── routes/                                # Enrutadores de endpoints REST
│   │   ├── courseRoutes.ts                    # Endpoints de cursos, lecciones, materiales, sesiones y SRS
│   │   └── reviewRoutes.ts                    # Endpoints de espacio de trabajo y sesiones de repaso de unidad
│   │
│   └── scripts/                               # Scripts de validación y pruebas de integración
│       ├── testStudyPackage.ts                # Prueba de generación de paquetes de estudio
│       ├── testSRSPersistencePC.ts            # Prueba de persistencia de SRS
│       └── testRuntimeIntegrationFlow.ts      # Prueba de flujo de integración extremo a extremo
│
└── supabase/                                  # Definición de base de datos PostgreSQL
    ├── README.md                              # Documentación de esquemas y tablas
    └── migrations/                            # Scripts SQL de migraciones, tablas, RLS y RPCs
        ├── 20260814160500_create_lumostudy_schema.sql
        ├── 20260814160501_enable_lumostudy_rls.sql
        ├── 20260814170000_create_lumostudy_write_rpc.sql
        ├── 20260814180000_create_lumostudy_import_rpc.sql
        ├── 20260815001000_expose_lumostudy_import_rpc.sql
        ├── 20260815082650_expose_lumostudy_save_study_package_rpc.sql
        ├── 20260815114500_fix_new_lesson_commit_rpc.sql
        ├── 20260815142000_expose_lumostudy_knowledge_rpcs.sql
        ├── 20260815180000_create_lumostudy_delete_course_rpc.sql
        ├── 20260820120000_create_review_domain_schema.sql
        ├── 20260821120000_create_gamification_schema.sql
        ├── 20260821130000_fix_gamification_persistence_and_reset.sql
        ├── 20260821140000_create_srs_schema.sql
        ├── 20260821150000_fix_srs_remote_persistence_rls.sql
        └── 20260821160000_create_atomic_outcome_srs_gamification_rpcs.sql
```

---

# 3. ARQUITECTURA GENERAL

Flujo real de datos desde la interfaz hasta la base de datos:

```text
[Interfaz de Usuario (React)]
  ├── App.tsx (Estado raíz, navegación y orquestación)
  ├── MisCursosPage / DocumentUploader / FlashcardsView / QuizView / ArcadeView / AnalyticsView
  └── Adaptadores (studyPackageAdapter.ts / reviewPackageAdapter.ts)
         │
         ▼ (Llamadas HTTP JSON)
[Cliente de Servicios Frontend]
  └── src/services/api.ts
         │
         ▼ (Peticiones REST /api/*)
[Servidor Backend Express]
  ├── server.ts
  ├── server/routes/courseRoutes.ts
  └── server/routes/reviewRoutes.ts
         │
         ├──► [Motores de Inteligencia Artificial]
         │      ├── server/knowledge/lessonAnalyzer.ts (Gemini GenAI)
         │      ├── server/knowledge/courseKnowledgeEngine.ts
         │      ├── server/study/studyPackageGenerator.ts
         │      └── server/review/reviewPackageGenerator.ts
         │
         ├──► [Capa de Dominio Pedagógico Puro]
         │      ├── server/study/srsDomain.ts (SM-2 Modificado)
         │      ├── server/study/masteryDomain.ts (Proyecciones y Agregados)
         │      ├── server/study/gamificationDomain.ts (XP, Niveles, Rachas)
         │      └── server/review/unitMasteryDomain.ts (Maestría de Unidad)
         │
         ▼
[Capa de Persistencia Gateway]
  ├── server/persistence/persistenceGateway.ts
  ├── server/persistence/supabaseCourseRepository.ts (Lecturas)
  └── server/persistence/supabaseCourseWriteRepository.ts (Escrituras)
         │
         ▼ (Llamadas RPC PostgreSQL con Service Role)
[Base de Datos Supabase (PostgreSQL)]
  ├── Tablas relacionales (courses, units, lessons, source_materials, source_fragments,
  │   course_knowledge_items, knowledge_relations, study_packages, study_sessions,
  │   study_activity_outcomes, review_packages, review_sessions, review_activity_outcomes,
  │   gamification_events, gamification_states, srs_card_states)
  └── Funciones RPC atómicas (commit_lesson_and_course_knowledge_rpc,
      save_study_package_rpc, record_atomic_study_outcome_rpc,
      record_atomic_review_outcome_rpc, reset_unit_progress_rpc, delete_course_rpc)
```

---

# 4. FRONTEND

Detalle de las principales vistas y componentes:

### 4.1. `MisCursosPage.tsx`
- **Función**: Gestión completa de cursos, unidades y lecciones.
- **Archivo**: `src/components/MisCursosPage.tsx`
- **Componente principal**: `MisCursosPage`
- **Qué hace**: Muestra el catálogo de cursos, permite crearlos, renombrarlos y eliminarlos; despliega el árbol de unidades y lecciones; permite subir documentos TXT/PDF, solicitar repaso de unidad y reiniciar el progreso.
- **De dónde obtiene los datos**: Props enviadas por `App.tsx` (`courses`, `hierarchy`, `selectedCourseId`).
- **A dónde envía los datos**: Invoca callbacks de `App.tsx` (`onSelectCourse`, `onCreateCourse`, `onDeleteCourse`, `onCreateUnit`, `onCreateLesson`, `onUploadDocuments`, `onReviewUnit`, `onResetUnitProgress`).

### 4.2. `DocumentUploader.tsx`
- **Función**: Ingesta de archivos para procesamiento didáctico.
- **Archivo**: `src/components/DocumentUploader.tsx`
- **Componente principal**: `DocumentUploader`
- **Qué hace**: Modal con drag & drop de archivos TXT y PDF. Convierte el archivo a Base64 y lo envía al endpoint de materiales de la lección.
- **De dónde obtiene los datos**: Selección de archivos del usuario (`File`).
- **A dónde envía los datos**: Llama a `uploadMaterialToLesson` en `src/services/api.ts` y notifica a `App.tsx` mediante `onMaterialAdded`.

### 4.3. `StudyGuideView.tsx`
- **Función**: Lectura estructurada de teoría y conceptos.
- **Archivo**: `src/components/StudyGuideView.tsx`
- **Componente principal**: `StudyGuideView`
- **Qué hace**: Renderiza el resumen ejecutivo de la lección, lista los conceptos clave con insignias de importancia y muestra los fragmentos fuente originales.
- **De dónde obtiene los datos**: Prop `document` (`ProcessedDocument`) preparado por los adaptadores.
- **A dónde envía los datos**: Componente de solo lectura.

### 4.4. `FlashcardsView.tsx`
- **Función**: Práctica mnemotécnica con repetición espaciada.
- **Archivo**: `src/components/FlashcardsView.tsx`
- **Componente principal**: `FlashcardsView`
- **Qué hace**: Muestra tarjetas interactivas giratorias. Permite calificar el recuerdo como Fácil (1.0), Medio (0.5) o Difícil (0.0) y reproduce síntesis de voz (`handleSpeak`).
- **De dónde obtiene los datos**: Prop `document.flashcards`.
- **A dónde envía los datos**: Ejecuta `onStudyActivityResult` hacia `App.tsx` con `score`, `kind: 'flashcard'` y `lessonKnowledgeItemIds`.

### 4.5. `QuizView.tsx`
- **Función**: Cuestionario de autoevaluación.
- **Archivo**: `src/components/QuizView.tsx`
- **Componente principal**: `QuizView`
- **Qué hace**: Presenta preguntas de opción múltiple, valida la respuesta seleccionada, muestra la explicación pedagógica y calcula el porcentaje de aciertos.
- **De dónde obtiene los datos**: Prop `document.quizQuestions`.
- **A dónde envía los datos**: Ejecuta `onStudyActivityResult` con `score: 1.0` (acierto) o `0.0` (fallo).

### 4.6. `ArcadeView.tsx`
- **Función**: Centro de práctica lúdica gamificada.
- **Archivo**: `src/components/ArcadeView.tsx`
- **Componente principal**: `ArcadeView`
- **Qué hace**: Contiene 3 minijuegos activos:
  1. *Concept Matcher*: Emparejar tarjetas de término y definición con temporizador y combos.
  2. *Speed Recall*: Responder si un enunciado es Verdadero o Falso con cuenta regresiva.
  3. *Cloze Challenge*: Rellenar espacios en blanco seleccionando el término correcto entre distractores.
- **De dónde obtiene los datos**: Prop `document.matchPairs`, `document.speedQuestions`, `document.clozeItems`.
- **A dónde envía los datos**: Ejecuta `onStudyActivityResult` con el score obtenido tras completar cada minijuego.

### 4.7. `TutorChatView.tsx`
- **Función**: Tutor socrático inteligente Spark.E.
- **Archivo**: `src/components/TutorChatView.tsx`
- **Componente principal**: `TutorChatView`
- **Qué hace**: Permite conversar con la IA sobre el contenido del documento, alternando entre modos Socrático, Simplificado y Académico, mostrando citas textuales de fuentes.
- **De dónde obtiene los datos**: `sendTutorChatMessage` en `src/services/api.ts`.
- **A dónde envía los datos**: Peticiones POST a `/api/tutor/chat`.

### 4.8. `StudyPlanView.tsx`
- **Función**: Calendario y priorización adaptativa.
- **Archivo**: `src/components/StudyPlanView.tsx`
- **Componente principal**: `StudyPlanView`
- **Qué hace**: Muestra la distribución de conceptos por categoría SRS (Nuevos, Por Repasar, En Aprendizaje, Dominados) y el desglose de prioridades del plan adaptativo.
- **De dónde obtiene los datos**: Props `adaptivePlan`, `srsSummary`.
- **A dónde envía los datos**: Botón para iniciar sesión de repaso SRS (`onStartSrsReview`).

### 4.9. `AnalyticsView.tsx`
- **Función**: Cuadro de mando integral de métricas y retención.
- **Archivo**: `src/components/AnalyticsView.tsx`
- **Componente principal**: `AnalyticsView`
- **Qué hace**: Despliega estadísticas del usuario (XP, nivel, racha, radar cognitivo), progreso de cobertura del curso, estado del SRS y resumen de maestría de unidad.
- **De dónde obtiene los datos**: Props `userStats`, `learningState`, `srsSummary`, `unitMasterySummary`.
- **A dónde envía los datos**: Botones para solicitar nueva sesión o preparar paquete de repaso de unidad.

---

# 5. BACKEND

Catálogo de rutas y servicios principales:

| Ruta / API | Archivo | Función / Handler | Recibe (Body / Params) | Procesa | Devuelve | Consumidor Frontend |
|---|---|---|---|---|---|---|
| `GET /api/courses` | `server/routes/courseRoutes.ts` | `router.get("/courses")` | Ninguno | Consulta cursos en Supabase | `Course[]` | `App.tsx` (`fetchCourses`) |
| `GET /api/courses/:courseId/hierarchy` | `server/routes/courseRoutes.ts` | `router.get("/courses/:courseId/hierarchy")` | `courseId`, `preloadLessonId` | Carga árbol jerárquico completo con unidades, lecciones y materiales | Jerarquía del curso | `App.tsx` (`fetchCourseHierarchy`) |
| `POST /api/courses` | `server/routes/courseRoutes.ts` | `router.post("/courses")` | `{ title, description }` | Inserta nuevo registro de curso | `Course` creado | `MisCursosPage.tsx` (`createCourse`) |
| `DELETE /api/courses/:courseId` | `server/routes/courseRoutes.ts` | `router.delete("/courses/:courseId")` | `courseId` | Llama a RPC `delete_course_rpc` | `{ success: true }` | `MisCursosPage.tsx` (`deleteCourse`) |
| `POST /api/courses/:courseId/units` | `server/routes/courseRoutes.ts` | `router.post("/courses/:courseId/units")` | `courseId`, `{ title }` | Crea unidad con orden incremental | `CourseUnit` | `MisCursosPage.tsx` (`createUnit`) |
| `POST /api/units/:unitId/lessons` | `server/routes/courseRoutes.ts` | `router.post("/units/:unitId/lessons")` | `unitId`, `{ title }` | Crea lección vacía | `Lesson` | `MisCursosPage.tsx` (`createLesson`) |
| `POST /api/lessons/:lessonId/materials` | `server/routes/courseRoutes.ts` | `router.post("/lessons/:lessonId/materials")` | `lessonId`, `{ fileName, fileType, fileContentBase64, textContent }` | Extrae texto (PDF/TXT), segmenta en fragmentos, extrae conceptos con Gemini y consolida conocimiento del curso | `{ success: true, material, lesson, studyPackage, studySession }` | `DocumentUploader.tsx` |
| `GET /api/lessons/:lessonId/study-package` | `server/routes/courseRoutes.ts` | `router.get("/lessons/:lessonId/study-package")` | `lessonId` | Obtiene el paquete de estudio guardado | `{ status, studyPackage }` | `App.tsx` (`fetchStudyPackage`) |
| `POST /api/lessons/:lessonId/study-package/generate` | `server/routes/courseRoutes.ts` | `router.post("/lessons/:lessonId/study-package/generate")` | `lessonId` | Genera actividades pedagógicas (flashcards, quiz, match, speed, cloze) con Gemini y las persiste | `{ success: true, studyPackage }` | `App.tsx` (`generateStudyPackage`) |
| `POST /api/lessons/:lessonId/study-session` | `server/routes/courseRoutes.ts` | `router.post("/lessons/:lessonId/study-session")` | `lessonId` | Aplica `selectStudySessionActivities` para entregar cuotas rotativas de 5 actividades por tipo | `{ success: true, session, deliveryState }` | `App.tsx` (`fetchStudySession`) |
| `POST /api/lessons/:lessonId/study-outcomes` | `server/routes/courseRoutes.ts` | `router.post("/lessons/:lessonId/study-outcomes")` | `lessonId`, `{ ...outcome, gamification }` | Ejecuta RPC `record_atomic_study_outcome_rpc` actualizando Outcome, SRS y Gamificación de forma atómica | `{ success: true, savedOutcome, srsSummary, gamificationState }` | `App.tsx` (`submitStudyActivityOutcome`) |
| `GET /api/courses/:courseId/learning-state` | `server/routes/courseRoutes.ts` | `router.get("/courses/:courseId/learning-state")` | `courseId` | Calcula proyecciones de práctica, dominio por concepto y plan adaptativo | `CourseLearningState` | `App.tsx` (`fetchCourseLearningState`) |
| `GET /api/courses/:courseId/srs/summary` | `server/routes/courseRoutes.ts` | `router.get("/courses/:courseId/srs/summary")` | `courseId`, `profileId`, `unitId`, `lessonId` | Consulta estados de tarjetas SRS filtrados por alcance | `SRSSummary` | `App.tsx` (`fetchSRSSummary`) |
| `POST /api/courses/:courseId/units/:unitId/review/package/generate` | `server/routes/reviewRoutes.ts` | `handleGenerateReviewPackage` | `courseId`, `unitId` | Invoca a Gemini para generar actividades de integración de toda la unidad | `{ success: true, reviewPackage }` | `App.tsx` (`generateUnitReviewPackage`) |
| `POST /api/courses/:courseId/units/:unitId/review/session` | `server/routes/reviewRoutes.ts` | `handleCreateReviewSession` | `courseId`, `unitId` | Selecciona ronda de actividades para el repaso de unidad | `{ success: true, session, deliveryState }` | `App.tsx` (`fetchUnitReviewSession`) |
| `POST /api/courses/:courseId/units/:unitId/review/outcomes` | `server/routes/reviewRoutes.ts` | `handleSaveReviewOutcome` | `courseId`, `unitId`, `{ ...outcome, gamification }` | Ejecuta RPC `record_atomic_review_outcome_rpc` | `{ success: true, masterySummary, srsSummary, gamificationState }` | `App.tsx` (`submitUnitReviewOutcome`) |
| `POST /api/courses/:courseId/units/:unitId/reset-progress` | `server/routes/courseRoutes.ts` | `router.post(".../reset-progress")` | `courseId`, `unitId`, `{ profileId }` | Ejecuta RPC `reset_unit_progress_rpc` borrando outcomes y recalculando gamificación | `{ success: true, clearedOutcomes, updatedGamificationState }` | `MisCursosPage.tsx` (`resetUnitProgressApi`) |
| `POST /api/tutor/chat` | `server.ts` | `app.post("/api/tutor/chat")` | `{ documentTitle, documentContext, userMessage, explanationMode, history, studyContextRequest }` | Construye contexto enriquecido y solicita respuesta al modelo Gemini | `{ reply, citations, suggestedFollowups }` | `TutorChatView.tsx` (`sendTutorChatMessage`) |
| `POST /api/documents/process` | `server.ts` | `app.post("/api/documents/process")` | `{ fileName, fileType, fileContentBase64, textContent }` | Procesa documento de forma aislada para vista previa sin curso | `{ success: true, document }` | `api.ts` (`processDocumentFile`) |

---

# 6. CURSOS, UNIDADES Y LECCIONES

### 6.1. Jerarquía de Identificadores y Relaciones
```text
courses (id)
   └── units (id, course_id, order)
         └── lessons (id, course_id, unit_id, order, summary)
               ├── source_materials (id, course_id, lesson_id)
               │     └── source_fragments (id, material_id, lesson_id, order, text)
               ├── lesson_knowledge_items (id, course_id, lesson_id, type, title, explanation, importance)
               └── study_packages (id, course_id, lesson_id, status)
```

- **Cómo se carga una unidad**: Se recupera como parte de `GET /api/courses/:courseId/hierarchy`.
- **Cómo se carga una lección**: Se recupera dentro del arreglo `units[i].lessons`. Al seleccionarla, se cargan sus detalles y su paquete de estudio mediante `GET /api/lessons/:lessonId/study-package`.
- **Pertenencia de conceptos**:
  - Los conceptos iniciales se extraen por lección (`lesson_knowledge_items`).
  - Luego se consolidan a nivel de curso en `course_knowledge_items` mediante enlaces de evidencia (`evidence: [{ lessonId, lessonKnowledgeItemId }]`).
- **Contabilización de conceptos**:
  - Por lección: `lesson.knowledgeItems.length`.
  - Por unidad: Suma de conceptos de sus lecciones o filtrado de `course_knowledge_items` cuyas evidencias pertenezcan a las lecciones de la unidad.
  - Por curso: `course_knowledge_items.length`.
- **Identificación de selección en la interfaz**:
  - Unidad abierta: Estado `selectedUnit` en `App.tsx`.
  - Lección abierta: Estado `selectedLesson` en `App.tsx` y persistencia en `localStorage.getItem('last-lesson-for-course-' + courseId)`.

---

# 7. SISTEMA DE CONCEPTOS

### 7.1. Definición y Estructura
Un concepto está representado por la interfaz `KnowledgeItem` y `CourseKnowledgeItem`:
- `id`: Identificador único (ej. `k-1`, `ck-1`).
- `type`: `concept` | `subconcept` | `definition` | `principle` | `rule` | `method` | `process` | `technical_term` | `example` | `case_study`.
- `title`: Término o nombre del concepto.
- `explanation`: Definición pedagógica detallada.
- `importance`: `critical` | `high` | `medium` | `low`.
- `sourceQuote`: Cita textual verificable del material original.
- `evidence`: Lista de referencias cruzadas `{ lessonId, lessonKnowledgeItemId, sourceRefs }`.

### 7.2. Flujo de Vida del Concepto
```text
1. Origen: Archivo TXT o PDF subido por el usuario en una lección.
     ↓
2. Segmentación: Textos divididos en párrafos ordenados (`SourceFragment`).
     ↓
3. Extracción: Gemini AI analiza los fragmentos y devuelve un JSON estructurado de conceptos.
     ↓
4. Consolidación: `courseKnowledgeEngine.ts` compara contra conceptos existentes del curso
   para fusionar sinónimos, crear extensiones o registrar nuevos ítems en `CourseKnowledge`.
     ↓
5. Persistencia: RPC `commit_lesson_and_course_knowledge_rpc` guarda en tablas PostgreSQL.
     ↓
6. Frontend: `App.tsx` y adaptadores transforman los ítems para alimentar Guías, Flashcards,
   Quizzes, Minijuegos, SRS y Analíticas.
```

---

# 8. ANALIZADOR DE CONTENIDO

### 8.1. Recorrido de Ingesta
1. **Entrada**: `DocumentUploader.tsx` envía el archivo en Base64 a `POST /api/lessons/:lessonId/materials`.
2. **Extracción de Texto**: En `server/routes/courseRoutes.ts`, si es PDF se procesa con `pdf-parse`; si es TXT se decodifica UTF-8.
3. **Segmentación**: `segmentText` (`server/knowledge/lessonAnalyzer.ts`) divide el contenido en fragmentos con hash MD5.
4. **Extracción de Conceptos por IA**: `GeminiAIProvider.analyze` invoca el modelo `gemini-3.6-flash` con esquema estructurado.
5. **Auditoría de Omisiones**: `lessonOmissionAudit.ts` valida que no se hayan ignorado fragmentos relevantes.
6. **Consolidación en Grafo**: `courseKnowledgeOrchestrator.ts` ejecuta `consolidateLessonKnowledge` bajo un mutex por curso.
7. **Persistencia Final**: La RPC atómica `commit_lesson_and_course_knowledge_rpc` escribe lección, fragmentos, conceptos locales, conceptos de curso y relaciones.

### 8.2. Estado de Motores Históricos / Consultados
- `syntexEngine`: **NO ENCONTRADO** (No existe en el código actual).
- `aiLearningEngine`: **NO ENCONTRADO** (No existe en el código actual).
- `sintexTransformer`: **NO ENCONTRADO** (No existe en el código actual).
- `studyGuideService`: **NO ENCONTRADO** (No existe en el código actual).
*(El sistema actual utiliza exclusivamente `lessonAnalyzer.ts`, `courseKnowledgeEngine.ts` y `studyPackageGenerator.ts`).*

---

# 9. BANCO DE ACTIVIDADES

- **Qué es el banco**: Es el conjunto integral de actividades pedagógicas generadas por la IA para una lección (`StudyPackage.activities`) o una unidad (`ReviewPackage.activities`).
- **Cuándo se genera**: Al subir material a una lección o al pulsar "Aprender" / "Preparar Repaso".
- **Tipos de actividades en el banco**:
  1. `flashcard` (Frente, dorso, pista, mnemotecnia).
  2. `quiz` (Pregunta, 4 opciones, índice correcto, explicación).
  3. `match` (Término y definición para emparejar).
  4. `speed` (Enunciado y booleano Verdadero/Falso con explicación).
  5. `cloze` (Texto con `[BLANK]`, palabra objetivo y 3 distractores).
- **Almacenamiento**: Columnas JSONB `activities` y `coverage` en las tablas `study_packages` y `review_packages`.
- **Diferencia entre Banco y Sesión**:
  - *Banco*: Puede contener decenas de actividades cubriendo todos los conceptos.
  - *Sesión*: Subconjunto seleccionado de máximo 5 actividades por tipo (cuota configurable) entregadas para una ronda de estudio específica.

---

# 10. SESIONES DE ESTUDIO

### 10.1. Funcionamiento y Selección (`studySessionSelector.ts`)
- **Creación**: Endpoint `POST /api/lessons/:lessonId/study-session`.
- **Lógica de Selección**:
  - Cuota de hasta 5 actividades por tipo (`flashcard`, `quiz`, `match`, `speed`, `cloze`).
  - Prioriza actividades no entregadas previamente (`deliveredActivityIds`).
  - Si todas fueron entregadas, activa rotación.
  - Prioriza conceptos vencidos o nuevos del SRS (`priorityKnowledgeItemIds`) y conceptos de importancia `critical` o `high` con menor exposición previa.
- **Registro de Resultados**: Cada interacción del usuario emite un `StudyActivityOutcome` que se persiste mediante `POST /api/lessons/:lessonId/study-outcomes`.

---

# 11. FLASHCARDS

- **Archivo principal**: `src/components/FlashcardsView.tsx`.
- **Origen de datos**: `document.flashcards` (adaptado desde `StudyPackage` o `ReviewPackage`).
- **Interacción del usuario**: Clic para voltear la tarjeta; botones de calificación:
  - *Fácil*: Puntuación 1.0 (avanza Leitner/SRS).
  - *Medio*: Puntuación 0.5 (mantiene nivel).
  - *Difícil*: Puntuación 0.0 (regresa a nivel 1).
- **Persistencia**: Se envía a `handleStudyActivityResult` en `App.tsx` $\rightarrow$ Endpoint `/api/lessons/:lessonId/study-outcomes` $\rightarrow$ RPC `record_atomic_study_outcome_rpc`.
- **Impacto**: Actualiza `cardsMastered`, suma 20 XP, avanza el nivel SRS del concepto y recalcula la fecha de próximo repaso.

---

# 12. QUIZ

- **Archivo principal**: `src/components/QuizView.tsx`.
- **Origen de datos**: `document.quizQuestions`.
- **Interacción**: Selección de una de 4 opciones y confirmación.
- **Puntuación**: `1.0` si es correcta, `0.0` si es incorrecta.
- **Persistencia**: Se emite `StudyActivityOutcome` con `kind: 'quiz'`.
- **Impacto**: Incrementa `quizzesCompleted`, otorga XP proporcional y actualiza la tasa de acierto del concepto en `masteryDomain.ts`.

---

# 13. JUEGOS

Juegos activos en `src/components/ArcadeView.tsx`:

| Nombre | Archivo | Cómo recibe actividades | Cómo calcula resultado | Qué guarda | Afecta Dominio | Afecta SRS |
|---|---|---|---|---|---|---|
| **Concept Matcher** | `ArcadeView.tsx` | Prop `document.matchPairs` | Porcentaje de parejas correctas / tiempo | Outcome `kind: 'match'` | Sí (Mastery Snapshot) | Sí (avanza o programa repaso) |
| **Speed Recall** | `ArcadeView.tsx` | Prop `document.speedQuestions` | Aciertos V/F en tiempo límite | Outcome `kind: 'speed'` | Sí (Mastery Snapshot) | Sí (avanza o programa repaso) |
| **Cloze Challenge** | `ArcadeView.tsx` | Prop `document.clozeItems` | Aciertos de rellenar espacios | Outcome `kind: 'cloze'` | Sí (Mastery Snapshot) | Sí (avanza o programa repaso) |
| *Boss Mode* | `ArcadeView.tsx` | Ninguna | No implementado | Ninguno | No | No (Existe en el tipo union `GameMode`, pero no se encontró evidencia de que esté conectado al flujo principal) |

---

# 14. RESULTADOS

### 14.1. Estructura de un Resultado (`StudyActivityOutcome`)
- `idempotencyKey`: Clave única para evitar duplicados en reintentos.
- `courseId`, `lessonId`, `packageId`, `sessionId`, `activityId`: Trazabilidad completa.
- `kind`: Tipo de actividad (`flashcard`, `quiz`, `match`, `speed`, `cloze`).
- `score`: Número flotante en el rango $[0, 1]$.
- `status`: `'completed'` | `'abandoned'`.
- `occurredAt`: Timestamp ISO.

### 14.2. Flujo de Resultados
```text
Actividad (Flashcard/Quiz/Juego)
  ↓
Respuesta del usuario (Calificación o Selección)
  ↓
handleStudyActivityResult (App.tsx)
  ↓
POST /api/lessons/:lessonId/study-outcomes (api.ts)
  ↓
RPC record_atomic_study_outcome_rpc (PostgreSQL)
  ├── 1. Inserta en tabla study_activity_outcomes
  ├── 2. Actualiza srs_card_states (Nivel, Intervalo, Próxima fecha)
  ├── 3. Inserta gamification_events y actualiza gamification_states (XP, Rachas)
  ↓
Respuesta JSON devuelve srsSummary y gamificationState actualizados
  ↓
Frontend actualiza UserStats y AnalyticsView en tiempo real
```

---

# 15. SISTEMA DE DOMINIO

- **Significado en el código**: Nivel de maestría y retención alcanzado por el estudiante sobre los conceptos.
- **Archivo de cálculo**: `server/study/masteryDomain.ts` y `server/review/unitMasteryDomain.ts`.
- **Variables**:
  - `attemptCount`: Número total de intentos.
  - `completedCount`: Intentos completados.
  - `scoreAverage`: Promedio ponderado de puntuación $[0, 1]$.
  - `isWeak`: Booleano (`true` si `completedCount === 0` o `scoreAverage < 0.7`).
- **Niveles de Agregación**:
  - *Concepto*: `KnowledgeMasterySnapshot`.
  - *Lección*: `LessonPracticeAggregate` (cobertura %, score promedio, conceptos débiles).
  - *Unidad*: `UnitPracticeAggregate` y `UnitMasterySummary` (evaluación por niveles: Recall, Connection, Application).
  - *Curso*: `CoursePracticeAggregate` (métrica global consolidada).

---

# 16. SRS (REPETICIÓN ESPACIADA)

### 16.1. Diagnóstico del Sistema
**Clasificación: SRS COMPLETO Y ACTIVO**

El sistema cuenta con un motor determinista en `server/study/srsDomain.ts`, tablas dedicadas en Supabase (`srs_card_states`), persistencia atómica por RPC y visualización en `StudyPlanView.tsx` y `AnalyticsView.tsx`.

### 16.2. Algoritmo y Progresión
- **Intervalos por Nivel**:
  - *Nivel 0*: 0 días (Inmediato / Nuevo).
  - *Nivel 1*: 1 día.
  - *Nivel 2*: 3 días.
  - *Nivel 3*: 7 días.
  - *Nivel 4*: 14 días.
  - *Nivel 5*: 30 días (Consolidado: 60 días).
- **Reglas de Transición**:
  - `score >= 0.80` (Buena): Sube 1 nivel (máx. 5), calcula `nextReviewAt = currentDate + intervalDays`.
  - `0.50 <= score < 0.80` (Parcial): Mantiene el nivel, programa repaso para 1 día.
  - `score < 0.50` (Mala / Olvido): Reinicia a Nivel 1, programa repaso para 1 día.
  - Abandonada: No sube de nivel, programa repaso para 1 día.

---

# 17. PERSISTENCIA

Mapa de almacenamiento del sistema:

| Almacén | Qué información guarda | Persistencia |
|---|---|---|
| **Supabase (PostgreSQL)** | Cursos, unidades, lecciones, materiales, fragmentos, grafo de conceptos, paquetes de estudio, sesiones, outcomes, eventos de gamificación, estado de gamificación y tarjetas SRS | Permanente (Fuente oficial única) |
| **LocalStorage (Navegador)** | `last-lesson-for-course-{courseId}` (última lección abierta), `lumostudy-last-study-cache` (caché de acceso rápido), `lumostudy-last-unit-review-cache` | Temporal / Caché de conveniencia |
| **Memoria React (App.tsx)** | `courses`, `hierarchy`, `selectedLesson`, `studyPackageState`, `studySession`, `learningState`, `srsSummary`, `userStats` | Se recarga desde Supabase al iniciar |
| **Memoria Backend (Cachés Runtime)** | `studyPackageRuntimeCache`, `lessonCourseRuntimeCache` en `courseRoutes.ts` | Volátil (se sincroniza con Supabase) |

---

# 18. SUPABASE

### 18.1. Tablas Utilizadas
- `courses`, `units`, `lessons`, `source_materials`, `source_fragments`
- `lesson_knowledge_items`, `course_knowledge_items`, `knowledge_relations`
- `study_packages`, `study_package_delivery_states`, `study_sessions`, `study_activity_outcomes`
- `review_packages`, `review_package_delivery_states`, `review_sessions`, `review_activity_outcomes`
- `gamification_events`, `gamification_states`
- `srs_card_states`

### 18.2. Funciones RPC Principales
- `delete_course_rpc(p_course_id)`: Eliminación en cascada segura de un curso y todos sus datos dependientes.
- `update_lesson_rpc(...)`: Actualización de título y orden de lección.
- `commit_lesson_and_course_knowledge_rpc(...)`: Guardado atómico de análisis didáctico, conceptos y relaciones.
- `save_study_package_rpc(...)`: Inserción o actualización de paquete de actividades de estudio.
- `record_atomic_study_outcome_rpc(...)`: Transacción atómica que registra el resultado, calcula el nuevo estado SRS y emite el evento de gamificación.
- `record_atomic_review_outcome_rpc(...)`: Transacción atómica equivalente para resultados de repaso de unidad.
- `reset_unit_progress_rpc(...)`: Limpieza de outcomes de una unidad y recálculo del estado de gamificación.

---

# 19. DATOS LOCALES VS DATOS REALES

Auditoría de datos simulados, mocks o fallbacks en el código:

| Archivo | Dato Local / Mock | Propósito | Estado Actual | Sistema que debe sustituirlo |
|---|---|---|---|---|
| `src/data/sampleDocuments.ts` | `SAMPLE_DOCUMENTS` (Array estático de publicidad) | Fallback inicial cuando no hay cursos creados | **ACTIVO (Fallback)** | Cursos reales creados por el usuario en Supabase |
| `src/App.tsx` | `DEMO_LESSON` (Lección simulada con `SAMPLE_DOCUMENTS[0]`) | Estado predeterminado inicial antes de cargar cursos | **ACTIVO (Fallback)** | Jerarquía real obtenida de `/api/courses/:courseId/hierarchy` |
| `src/types.ts` | `DEFAULT_INITIAL_GAMIFICATION` (Objeto con XP: 0, nivel: 1) | Estado inicial de gamificación antes de conectar a la API | **ACTIVO (Inicializador)** | Estado real cargado desde `/api/gamification/state` |
| `server/persistence/courseRepository.ts` | Interfaces TypeScript sin implementación en disco | Histórico (antes usaba JSON local) | **LEGACY / INTERFAZ** | `SupabaseCourseRepository` y `SupabaseCourseWriteRepository` |
| `server/data/courses.json` | Archivo JSON local histórico | Antiguo almacenamiento en disco | **RETIRADO / INACTIVO** | Base de datos Supabase (`persistenceMode.ts` exige `"supabase"`) |

---

# 20. FLUJOS PRINCIPALES

### Flujo 1: Crear / Importar Contenido
```text
Usuario en MisCursosPage
  ↓
Crea Curso y Unidad → Sube TXT/PDF a Lección
  ↓
DocumentUploader envía Base64 a /api/lessons/:lessonId/materials
  ↓
Backend extrae texto → Segmenta en SourceFragments
  ↓
Gemini extrae KnowledgeItems → courseKnowledgeEngine consolida CourseKnowledge
  ↓
RPC commit_lesson_and_course_knowledge_rpc guarda todo en Supabase
  ↓
Lección lista para estudiar
```

### Flujo 2: Iniciar Sesión de Estudio ("Aprender")
```text
Usuario hace clic en Lección
  ↓
App.tsx solicita /api/lessons/:lessonId/study-package
  ↓
Si no existe, se genera con Gemini (/study-package/generate)
  ↓
Se solicita /api/lessons/:lessonId/study-session
  ↓
studySessionSelector selecciona 5 actividades por tipo
  ↓
Se renderiza StudyGuideView, FlashcardsView, QuizView o ArcadeView
```

### Flujo 3: Completar Actividad y Actualizar SRS
```text
Usuario califica Flashcard / Responde Quiz / Completa Minijuego
  ↓
Componente emite StudyActivityResult
  ↓
App.tsx envía POST a /api/lessons/:lessonId/study-outcomes
  ↓
RPC record_atomic_study_outcome_rpc ejecuta en Supabase:
  - Inserta StudyActivityOutcome
  - Calcula nuevo nivel e intervalo SRS (srsDomain.ts)
  - Suma XP y actualiza GamificationState (gamificationDomain.ts)
  ↓
Frontend actualiza Navbar (XP/Nivel) y AnalyticsView de inmediato
```

---

# 21. ARCHIVOS CLAVE

| Sistema | Archivo Principal | Archivos Relacionados | Función |
|---|---|---|---|
| **Cursos y Jerarquía** | `server/routes/courseRoutes.ts` | `src/components/MisCursosPage.tsx`, `server/persistence/supabaseCourseRepository.ts` | CRUD de cursos, unidades, lecciones y jerarquía |
| **Ingesta de Conocimiento** | `server/knowledge/lessonAnalyzer.ts` | `server/knowledge/courseKnowledgeEngine.ts`, `server/knowledge/courseKnowledgeOrchestrator.ts` | Segmentación y extracción de conceptos con Gemini |
| **Paquetes de Estudio** | `server/study/studyPackageGenerator.ts` | `server/study/studyPackageValidation.ts`, `src/studyPackageAdapter.ts` | Generación y adaptación de actividades didácticas |
| **Sesiones de Estudio** | `server/study/studySessionSelector.ts` | `server/routes/courseRoutes.ts`, `src/App.tsx` | Selección adaptativa y rotación de actividades |
| **Flashcards** | `src/components/FlashcardsView.tsx` | `server/study/srsDomain.ts`, `src/types.ts` | Vista interactiva y calificación de tarjetas |
| **Quiz** | `src/components/QuizView.tsx` | `server/routes/courseRoutes.ts`, `src/types.ts` | Cuestionarios de opción múltiple con feedback |
| **Juegos (Arcade)** | `src/components/ArcadeView.tsx` | `src/utils/audio.ts`, `src/types.ts` | Minijuegos (Matcher, Speed, Cloze) |
| **Repaso de Unidad** | `server/routes/reviewRoutes.ts` | `server/review/reviewPackageGenerator.ts`, `server/review/unitMasteryDomain.ts`, `src/components/review/UnitReviewView.tsx` | Espacio de trabajo integrador de unidad |
| **Dominio y Maestría** | `server/study/masteryDomain.ts` | `server/study/courseLearningState.ts`, `src/components/AnalyticsView.tsx` | Proyección determinista de dominio y agregados |
| **SRS (Repetición Espaciada)** | `server/study/srsDomain.ts` | `src/components/StudyPlanView.tsx`, `server/persistence/supabaseCourseWriteRepository.ts` | Algoritmo de intervalos, niveles y fechas de repaso |
| **Gamificación** | `server/study/gamificationDomain.ts` | `src/components/Navbar.tsx`, `src/types.ts` | Cálculo de XP, niveles, rachas y radar cognitivo |
| **Persistencia Supabase** | `server/persistence/supabaseCourseWriteRepository.ts` | `server/persistence/supabaseCourseRepository.ts`, `supabase/migrations/*` | Lecturas y mutaciones atómicas vía RPCs |

---

# 22. ÍNDICE DE BÚSQUEDA PARA OTRA IA
*(Guía de localización rápida de fallos)*

### Si falla la carga de un documento o lección:
1. `server/knowledge/lessonAnalyzer.ts` (Validar API Key de Gemini y prompt de análisis).
2. `server/routes/courseRoutes.ts` (Revisar endpoint `/lessons/:lessonId/materials`).
3. `server/persistence/supabaseCourseWriteRepository.ts` (Revisar llamada a `commit_lesson_and_course_knowledge_rpc`).

### Si una sesión de estudio no carga actividades:
1. `server/study/studyPackageGenerator.ts` (Verificar generación del JSON de actividades).
2. `server/study/studySessionSelector.ts` (Verificar algoritmo de cuotas y selección).
3. `src/studyPackageAdapter.ts` (Verificar transformación de `StudyPackage` a `ProcessedDocument`).

### Si no se guardan las respuestas o resultados:
1. `src/App.tsx` $\rightarrow$ función `handleStudyActivityResult`.
2. `server/routes/courseRoutes.ts` $\rightarrow$ endpoint `/lessons/:lessonId/study-outcomes`.
3. `supabase/migrations/20260821160000_create_atomic_outcome_srs_gamification_rpcs.sql` (Verificar la función RPC `record_atomic_study_outcome_rpc`).

### Si el SRS no avanza de nivel o no calcula la próxima fecha:
1. `server/study/srsDomain.ts` $\rightarrow$ función `calculateNextSRSState`.
2. `server/persistence/supabaseCourseWriteRepository.ts` $\rightarrow$ método `recordAtomicStudyOutcome`.
3. `src/components/StudyPlanView.tsx` (Verificar renderizado del `srsSummary`).

### Si el XP, nivel o racha no cambian en el Navbar:
1. `server/study/gamificationDomain.ts` $\rightarrow$ función `calculateGamificationStateFromEvents`.
2. `src/App.tsx` $\rightarrow$ estado `userStats`.
3. `src/components/Navbar.tsx` $\rightarrow$ prop `userStats`.

### Si el Repaso de Unidad no genera preguntas o no actualiza el resumen:
1. `server/routes/reviewRoutes.ts` $\rightarrow$ endpoints `/units/:unitId/review/*`.
2. `server/review/reviewPackageGenerator.ts` $\rightarrow$ función `generateReviewPackageAI`.
3. `server/review/unitMasteryDomain.ts` $\rightarrow$ función `calculateUnitMasterySummary`.

### Si Supabase arroja error de permisos o claves foráneas:
1. `supabase/migrations/20260814160501_enable_lumostudy_rls.sql` (Políticas RLS).
2. `server/persistence/supabaseServerClient.ts` (Verificar que use `SUPABASE_SERVICE_ROLE_KEY`).
3. `server/persistence/persistenceGateway.ts` (Verificar helpers de pertenencia de IDs).

---

# 23. DEPENDENCIAS ENTRE SISTEMAS

```text
CURSO (courses)
├── UNIDADES (units)
│   ├── LECCIONES (lessons)
│   │   ├── MATERIALES FUENTE (source_materials)
│   │   │   └── FRAGMENTOS DE TEXTO (source_fragments)
│   │   ├── CONCEPTOS LOCALES (lesson_knowledge_items)
│   │   └── PAQUETES DE ESTUDIO (study_packages)
│   │       ├── GUÍA DIDÁCTICA (StudyGuideEntry[])
│   │       ├── BANCO DE ACTIVIDADES (StudyActivity[])
│   │       └── SESIONES DE ESTUDIO (study_sessions)
│   │           ├── FLASHCARDS (FlashcardsView)
│   │           ├── QUIZ (QuizView)
│   │           └── MINIJUEGOS (ArcadeView: Match, Speed, Cloze)
│   │
│   └── REPASO DE UNIDAD (review_packages / review_sessions)
│       └── EVALUACIÓN MULTINIVEL (Recall, Connection, Application)
│
├── CONOCIMIENTO CANÓNICO (course_knowledge_items + knowledge_relations)
│   ├── DOMINIO Y MAESTRÍA (masteryDomain / KnowledgeMasterySnapshot)
│   └── REPETICIÓN ESPACIADA (srsDomain / srs_card_states)
│
├── RESULTADOS Y EVENTOS (study_activity_outcomes / review_activity_outcomes)
│   └── GAMIFICACIÓN (gamification_events → gamification_states: XP, Nivel, Rachas)
│
└── PERSISTENCIA ATÓMICA (Supabase RPCs PostgreSQL)
```

---

# 24. ESTADO DE CADA SISTEMA

| Sistema | Existe en Código | Está Conectado | Persistencia | Estado |
|---|---|---|---|---|
| **Cursos, Unidades y Lecciones** | Sí | Sí | Supabase (`courses`, `units`, `lessons`) | `ACTIVO` |
| **Ingesta de Documentos (PDF/TXT)** | Sí | Sí | Supabase (`source_materials`, `source_fragments`) | `ACTIVO` |
| **Extracción de Conceptos por IA** | Sí | Sí | Supabase (`lesson_knowledge_items`, `course_knowledge_items`) | `ACTIVO` |
| **Paquetes y Sesiones de Estudio** | Sí | Sí | Supabase (`study_packages`, `study_sessions`) | `ACTIVO` |
| **Flashcards con Calificación** | Sí | Sí | Supabase (`study_activity_outcomes`, `srs_card_states`) | `ACTIVO` |
| **Quiz de Opción Múltiple** | Sí | Sí | Supabase (`study_activity_outcomes`, `gamification_events`) | `ACTIVO` |
| **Arcade: Matcher, Speed, Cloze** | Sí | Sí | Supabase (`study_activity_outcomes`, `gamification_events`) | `ACTIVO` |
| **Arcade: Boss Mode** | Sí (en tipo) | No | Ninguna | `EXISTE PERO NO CONECTADO` |
| **Tutor Spark.E con Citas** | Sí | Sí | Stateless / Enriquecido en tiempo real | `ACTIVO` |
| **Repaso Integrador de Unidad** | Sí | Sí | Supabase (`review_packages`, `review_sessions`, `review_activity_outcomes`) | `ACTIVO` |
| **Dominio y Estadísticas (Mastery)** | Sí | Sí | Calculado determinísticamente desde outcomes | `ACTIVO` |
| **SRS (Repetición Espaciada)** | Sí | Sí | Supabase (`srs_card_states` vía RPC atómica) | `ACTIVO` |
| **Gamificación (XP, Nivel, Racha)** | Sí | Sí | Supabase (`gamification_states`, `gamification_events`) | `ACTIVO` |
| **Persistencia Local JSON (`courses.json`)** | Sí (archivos antiguos) | No | Ninguna (`persistenceMode.ts` exige `"supabase"`) | `LEGACY` |
| **Motores `syntexEngine` / `sintexTransformer`** | No | No | Ninguna | `NO ENCONTRADO` |
| **Servicio `studyGuideService`** | No | No | Ninguna | `NO ENCONTRADO` |
