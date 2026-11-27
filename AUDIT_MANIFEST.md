# AUDIT_MANIFEST.md — MANIFIESTO MAESTRO DE AUDITORÍA TÉCNICA
**Proyecto**: LumoStudy (Plataforma de Aprendizaje Activo Adaptativo)  
**Entorno de Ejecución**: React 19 + TypeScript + Express + Supabase (PostgreSQL)  
**Propósito del Archivo**: Servir como índice de navegación y mapa de conexiones para la IA auditora sin sustituir el código fuente original.

---

## 1. ENTRADAS PRINCIPALES DEL SISTEMA

| Componente / Capa | Archivo de Entrada | Responsabilidad Principal |
|---|---|---|
| **Frontend Root** | `src/main.tsx` | Montaje de React DOM en elemento `#root` con modo estricto. |
| **Orquestador UI** | `src/App.tsx` | Gestión del estado raíz, máquina de estados de estudio, selección de lecciones/unidades y despacho de eventos. |
| **Backend Entrypoint** | `server.ts` | Servidor Express, middlewares (JSON limit 50mb), healthcheck, ingesta aislada de documentos (`/api/documents/process`) y chat con tutor (`/api/tutor/chat`). |
| **Enrutador de Cursos** | `server/routes/courseRoutes.ts` | Rutas REST para cursos, unidades, lecciones, materiales, paquetes de estudio, sesiones, SRS, gamificación y outcomes. |
| **Enrutador de Repasos** | `server/routes/reviewRoutes.ts` | Rutas REST especializadas para repasos integradores de unidad y proyecciones de maestría. |
| **Configuración Supabase** | `server/persistence/supabaseServerClient.ts` | Inicialización de cliente Supabase con `SUPABASE_SERVICE_ROLE_KEY` y `SUPABASE_URL`. |
| **Modo de Persistencia** | `server/persistence/persistenceMode.ts` | Validador estricto de persistencia (`LUMOSTUDY_PERSISTENCE_MODE="supabase"`). |

---

## 2. CATÁLOGO DE SISTEMAS Y ESTADO DE CONEXIÓN

A continuación se desglosan los 29 subsistemas funcionales de LumoStudy, clasificando el estado exacto comprobado en el código fuente:
- `EXISTE`: Archivo o módulo físicamente presente.
- `IMPORTADO`: Tiene declaraciones `import` activas en otros módulos.
- `LLAMADO`: Sus funciones/componentes se ejecutan en el flujo de control.
- `RUTA EXPUESTA`: Accesible vía endpoints REST de Express.
- `PERSISTIDO`: Escribe/lee directamente en tablas o RPCs de PostgreSQL/Supabase.
- `APARENTEMENTE NO CONECTADO`: Presente en código pero sin llamadas detectadas en runtime.

| Sistema | Archivos Principales | Archivos Relacionados | Estado de Conexión | Notas Técnicas de Auditoría |
|---|---|---|---|---|
| **1. Cursos** | `server/routes/courseRoutes.ts` | `src/components/MisCursosPage.tsx`, `server/persistence/supabaseCourseRepository.ts`, `server/persistence/supabaseCourseWriteRepository.ts` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | CRUD completo (`/api/courses`). Eliminación en cascada mediante RPC `delete_course_rpc`. |
| **2. Unidades** | `server/routes/courseRoutes.ts` | `src/components/MisCursosPage.tsx`, `src/App.tsx`, `server/persistence/supabaseCourseWriteRepository.ts` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Creación secuencial, renombrado y borrado en cascada. |
| **3. Lecciones** | `server/routes/courseRoutes.ts` | `src/components/MisCursosPage.tsx`, `src/App.tsx`, `server/persistence/supabaseCourseWriteRepository.ts` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Actualización de títulos mediante RPC `update_lesson_rpc`. |
| **4. Subida y Procesamiento de Documentos** | `src/components/DocumentUploader.tsx` | `src/services/api.ts`, `server/routes/courseRoutes.ts` (`/materials`), `server/knowledge/lessonAnalyzer.ts` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Sube Base64 TXT/PDF, decodifica texto, extrae párrafos con hash MD5 en `source_fragments`. |
| **5. Extracción de Conceptos** | `server/knowledge/lessonAnalyzer.ts` | `server/knowledge/modelConfig.ts`, `src/types.ts` | `EXISTE / IMPORTADO / LLAMADO` | Invocación estructurada a Gemini (`gemini-3.6-flash`) extrayendo `KnowledgeItem[]` con citas textuales. |
| **6. Auditoría de Omisiones** | `server/knowledge/lessonOmissionAudit.ts` | `server/knowledge/lessonAnalyzer.ts` | `EXISTE / IMPORTADO / LLAMADO` | Valida que fragmentos fuente relevantes no hayan sido ignorados durante la extracción. |
| **7. Consolidación del Conocimiento** | `server/knowledge/courseKnowledgeEngine.ts` | `server/knowledge/courseKnowledgeOrchestrator.ts`, `server/data/coursePersistenceLock.ts` | `EXISTE / IMPORTADO / LLAMADO / PERSISTIDO` | Fusión incremental en `course_knowledge_items` bajo lock de mutex (`CourseMutex`). Guarda con RPC `commit_lesson_and_course_knowledge_rpc`. |
| **8. Generación de Guías** | `server/study/studyPackageGenerator.ts` | `src/components/StudyGuideView.tsx`, `src/studyPackageAdapter.ts` | `EXISTE / IMPORTADO / LLAMADO` | Genera `guideEntries` estructuradas para lectura teórica inicial. |
| **9. Generación de Actividades** | `server/study/studyPackageGenerator.ts` | `server/review/reviewPackageGenerator.ts`, `src/types.ts` | `EXISTE / IMPORTADO / LLAMADO / PERSISTIDO` | Genera 5 tipos de actividades balanceadas con Gemini. Guarda mediante RPC `save_study_package_rpc`. |
| **10. Validación de Actividades** | `server/study/studyPackageValidation.ts` | `server/review/reviewPackageValidation.ts` | `EXISTE / IMPORTADO / LLAMADO` | Valida esquemas JSON, opciones de quiz, distractores cloze y consistencia de IDs. |
| **11. Sesiones de Estudio** | `server/study/studySessionSelector.ts` | `server/routes/courseRoutes.ts` (`/study-session`), `src/App.tsx` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Selecciona rondas de actividades con cuotas de 5 por tipo y rotación adaptativa. |
| **12. Selección Adaptativa** | `server/study/adaptiveStudyPlan.ts` | `server/study/studySessionSelector.ts`, `src/components/StudyPlanView.tsx` | `EXISTE / IMPORTADO / LLAMADO` | Clasifica conceptos en `weak`, `new` y `review` para priorizar entrega. |
| **13. Flashcards** | `src/components/FlashcardsView.tsx` | `src/App.tsx`, `src/utils/audio.ts` | `EXISTE / IMPORTADO / LLAMADO` | Carrusel interactivo con giro 3D, síntesis de voz (`SpeechSynthesis`) y calificación Fácil/Medio/Difícil. |
| **14. Quiz** | `src/components/QuizView.tsx` | `src/App.tsx`, `src/utils/audio.ts` | `EXISTE / IMPORTADO / LLAMADO` | Cuestionario de opción múltiple con retroalimentación explicativa inmediata y confeti. |
| **15. Juegos (Arcade)** | `src/components/ArcadeView.tsx` | `src/utils/audio.ts`, `src/types.ts` | `EXISTE / IMPORTADO / LLAMADO` | Minijuegos activos: Concept Matcher, Speed Recall (V/F), Cloze Challenge. Modo `boss` existe solo en el tipo union `GameMode`. |
| **16. Resultados de Actividades** | `src/App.tsx` (`handleStudyActivityResult`) | `src/services/api.ts`, `server/routes/courseRoutes.ts` (`/study-outcomes`) | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Emite `StudyActivityOutcome` con `idempotencyKey`. Persiste atómicamente con RPC `record_atomic_study_outcome_rpc`. |
| **17. Mastery / Dominio** | `server/study/masteryDomain.ts` | `server/study/courseLearningState.ts`, `src/components/AnalyticsView.tsx` | `EXISTE / IMPORTADO / LLAMADO` | Proyección determinista inmutable: snapshots de conceptos, detección de debilidad (`scoreAverage < 0.7`) y agregados jerárquicos. |
| **18. SRS (Repetición Espaciada)** | `server/study/srsDomain.ts` | `server/persistence/supabaseCourseWriteRepository.ts`, `src/components/StudyPlanView.tsx` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Algoritmo SM-2 modificado (Niveles 0-5, intervalos 0-60 días, fechas `nextReviewAt` en `srs_card_states`). |
| **19. Repaso de Unidad** | `server/routes/reviewRoutes.ts` | `server/review/reviewPackageGenerator.ts`, `server/review/unitMasteryDomain.ts`, `src/components/review/UnitReviewView.tsx` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Workspace integrador, generación de paquetes de unidad y persistencia vía RPC `record_atomic_review_outcome_rpc`. |
| **20. Recall / Connection / Application** | `server/review/reviewPackageGenerator.ts` | `server/review/unitMasteryDomain.ts`, `src/types.ts` | `EXISTE / IMPORTADO / LLAMADO` | Taxonomía de evaluación didáctica multinivel en repasos de unidad. |
| **21. Tutor Spark.E** | `src/components/TutorChatView.tsx` | `server/study/tutorContext.ts`, `server.ts` (`/api/tutor/chat`) | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA` | Chat socrático con citas textuales verificables contra fragmentos fuente del curso. |
| **22. Gamificación** | `server/study/gamificationDomain.ts` | `src/components/Navbar.tsx`, `src/components/AnalyticsView.tsx`, `gamification_events` | `EXISTE / IMPORTADO / LLAMADO / RUTA EXPUESTA / PERSISTIDO` | Acumulación de XP (+20 por acierto), niveles (XP/200 + 1), rachas diarias y radar cognitivo. |
| **23. Analytics** | `src/components/AnalyticsView.tsx` | `src/components/StudyCoverageSummary.tsx`, `src/types.ts` | `EXISTE / IMPORTADO / LLAMADO` | Panel integral con desglose de retención, estado de tarjetas SRS, dominio por unidad y radar. |
| **24. Persistencia Gateway** | `server/persistence/persistenceGateway.ts` | `server/persistence/supabaseCourseRepository.ts`, `server/persistence/supabaseCourseWriteRepository.ts` | `EXISTE / IMPORTADO / LLAMADO / PERSISTIDO` | Capa de acceso a datos con validación de pertenencia e inyección de clientes Supabase. |
| **25. Supabase & Migraciones SQL** | `supabase/migrations/*.sql` | `supabase/README.md` | `EXISTE / IMPORTADO / PERSISTIDO` | 15 migraciones SQL con esquemas relacionales, políticas RLS y funciones transaccionales RPC. |
| **26. Autenticación / Perfiles** | `src/types.ts`, `server/study/srsDomain.ts` | `server/persistence/supabaseCourseWriteRepository.ts` | `PARCIAL (PERFIL GENÉRICO)` | Usa `profileId = "default-profile"`; arquitectura preparada para multi-usuario. |
| **27. Datos Demo / Fallbacks** | `src/data/sampleDocuments.ts` | `DEMO_LESSON` en `src/App.tsx`, `DEFAULT_INITIAL_GAMIFICATION` en `src/types.ts` | `EXISTE / LLAMADO (FALLBACK INICIAL)` | Utilizados para evitar pantallas vacías cuando no hay cursos creados en la base de datos. |
| **28. Código Legacy / Inactivo** | `server.ts` (`translateTextToSpanish`) | `server/persistence/courseRepository.ts` | `APARENTEMENTE NO CONECTADO` | `translateTextToSpanish` no se invoca en ninguna ruta activa; `courseRepository.ts` define interfaces base sin implementación en disco. |
| **29. Motores Históricos Ausentes** | `syntexEngine`, `aiLearningEngine`, `sintexTransformer`, `studyGuideService` | Ninguno | `NO ENCONTRADO EN CÓDIGO` | Sustituidos en su totalidad por `lessonAnalyzer.ts`, `courseKnowledgeEngine.ts` y `studyPackageGenerator.ts`. |

---

## 3. TRAZABILIDAD DE RECORRIDOS COMPLETOS (END-TO-END)

### Recorrido A: Respuesta a Quiz $\rightarrow$ Dominio $\rightarrow$ SRS $\rightarrow$ Base de Datos $\rightarrow$ UI
```text
1. Usuario responde pregunta en QuizView.tsx
     ↓ (Puntuación: 1.0 si acierta, 0.0 si falla)
2. QuizView ejecuta prop onStudyActivityResult
     ↓
3. App.tsx (handleStudyActivityResult):
   - Normaliza score en [0, 1]
   - Genera idempotencyKey: outcome-${sessionId}-${activityId}-${status}
   - Construye StudyActivityOutcome y payload de Gamificación (+20 XP si score=1.0)
     ↓
4. api.ts envía POST a /api/lessons/:lessonId/study-outcomes
     ↓
5. courseRoutes.ts recibe payload y llama a writeRepo.recordAtomicStudyOutcome
     ↓
6. supabaseCourseWriteRepository.ts:
   - Invoca srsDomain.calculateNextSRSState(prevState, outcome)
   - Llama a RPC PostgreSQL: record_atomic_study_outcome_rpc
     ↓
7. En PostgreSQL (Transacción atómica única):
   - Inserta fila en study_activity_outcomes
   - Inserta/Actualiza fila en srs_card_states (nivel 0-5, intervalo 0-60d, next_review_at)
   - Inserta fila en gamification_events
   - Actualiza fila en gamification_states (xp, level, streak_days, cognitive_scores)
     ↓
8. Backend devuelve JSON con savedOutcome, srsSummary actualizado y gamificationState
     ↓
9. App.tsx actualiza userStats (Navbar muestra nuevo XP) y recarga loadLearningState
     ↓
10. AnalyticsView y StudyPlanView reflejan el nuevo nivel SRS del concepto
```

### Recorrido B: Fallo en un Concepto $\rightarrow$ Dominio Débil $\rightarrow$ Adaptativo $\rightarrow$ Siguiente Sesión
```text
1. Usuario falla actividad asociada al concepto "ck-123" (score < 0.50)
     ↓
2. srsDomain.calculateNextSRSState detecta score < 0.50:
   - Fija nextLevel = 1
   - Fija intervalDays = 1
   - Incrementa badCount += 1
   - Fija nextReviewAt = currentDate + 1 día
     ↓
3. masteryDomain.projectPracticeToMastery recalcula snapshot:
   - scoreAverage disminuye por debajo de 0.70
   - isWeak se establece en TRUE
     ↓
4. adaptiveStudyPlan.ts (buildAdaptiveStudyPlan):
   - Clasifica el concepto como reason: 'weak', action: 'practice'
   - Le asigna mayor prioridad (menor rank numérico)
     ↓
5. Al solicitar la siguiente sesión (studySessionSelector.ts):
   - priorityKnowledgeItemIds incluye "ck-123"
   - Asigna bono pedagógico (+20,000 pts) a las actividades asociadas a "ck-123"
   - La actividad de refuerzo es seleccionada obligatoriamente en la ronda inmediata
```

### Recorrido C: Subida de TXT/PDF $\rightarrow$ Segmentación $\rightarrow$ Conceptos $\rightarrow$ Grafo $\rightarrow$ Persistencia
```text
1. Usuario selecciona archivo en DocumentUploader.tsx
     ↓
2. api.ts envía Base64 a POST /api/lessons/:lessonId/materials
     ↓
3. courseRoutes.ts:
   - Decodifica texto plano (PDF vía pdf-parse, TXT vía UTF-8)
   - Ejecuta segmentText: genera SourceFragment[] con hashes MD5
   - Inicia mutex: CourseMutex.run(courseId)
     ↓
4. lessonAnalyzer.ts (GeminiAIProvider):
   - Invoca modelo gemini-3.6-flash con esquema JSON estructurado
   - Extrae KnowledgeItem[] con títulos, definiciones y sourceQuotes
     ↓
5. lessonOmissionAudit.ts:
   - Valida fragmentos no cubiertos y extrae conceptos omitidos
     ↓
6. courseKnowledgeEngine.ts (consolidateLessonKnowledge):
   - Cruza conceptos de la lección con CourseKnowledgeItem[] del curso
   - Genera relaciones semánticas (continues, extends, complements)
     ↓
7. RPC commit_lesson_and_course_knowledge_rpc (PostgreSQL):
   - Guarda lección, source_materials, source_fragments, lesson_knowledge_items,
     course_knowledge_items y knowledge_relations en un solo commit transaccional
     ↓
8. studyPackageGenerator.ts:
   - Genera Guía y Banco de 5 tipos de actividades y persiste vía save_study_package_rpc
     ↓
9. Frontend recibe respuesta con la lección lista para iniciar el estudio
```

---

## 4. SECUENCIA Y ESTADO EFECTIVO DE MIGRACIONES SQL (SUPABASE)

La base de datos se construye a partir de 20 scripts SQL ordenados cronológicamente en `supabase/migrations/`:

| Orden | Archivo de Migración | Contenido y Estado Efectivo |
|---|---|---|
| 1 | `20260814160500_create_lumostudy_schema.sql` | Crea tablas base: `courses`, `units`, `lessons`, `source_materials`, `source_fragments`, `lesson_knowledge_items`, `course_knowledge_items`, `knowledge_relations`. |
| 2 | `20260814160501_enable_lumostudy_rls.sql` | Habilita Row Level Security (RLS) en todas las tablas con políticas permisivas para backend de servicio. |
| 3 | `20260814170000_create_lumostudy_write_rpc.sql` | Implementa RPCs iniciales de mutación atómica: `update_lesson_rpc`, `replace_course_knowledge_rpc`. |
| 4 | `20260814180000_create_lumostudy_import_rpc.sql` | Crea RPC `import_course_payload_rpc` para inserción estructurada de cursos completos. |
| 5 | `20260815001000_expose_lumostudy_import_rpc.sql` | Permisos de ejecución (GRANT EXECUTE) para roles anónimos y autenticados sobre RPCs de importación. |
| 6 | `20260815082650_expose_lumostudy_save_study_package_rpc.sql` | Crea y expone RPC `save_study_package_rpc` sobre tabla `study_packages`. |
| 7 | `20260815114500_fix_new_lesson_commit_rpc.sql` | Ajusta y crea RPC `commit_lesson_and_course_knowledge_rpc` con soporte para lecciones nuevas y materiales. |
| 8 | `20260815142000_expose_lumostudy_knowledge_rpcs.sql` | Expone funciones de consulta de relaciones y grafos de conocimiento. |
| 9 | `20260815180000_create_lumostudy_delete_course_rpc.sql` | Crea RPC `delete_course_rpc` para borrado en cascada seguro sin violaciones de clave foránea. |
| 10 | `20260820120000_create_review_domain_schema.sql` | Crea tablas del dominio de repaso de unidad: `review_packages`, `review_sessions`, `review_activity_outcomes`. |
| 11 | `20260821120000_create_gamification_schema.sql` | Crea tablas de gamificación: `gamification_events`, `gamification_states` y RPC `record_gamification_event_rpc`. |
| 12 | `20260821130000_fix_gamification_persistence_and_reset.sql` | Implementa RPC `reset_unit_progress_rpc` con limpieza de outcomes y recálculo automático de XP. |
| 13 | `20260821140000_create_srs_schema.sql` | Crea tabla `srs_card_states` para persistencia del estado SM-2 por concepto y perfil. |
| 14 | `20260821150000_fix_srs_remote_persistence_rls.sql` | Ajusta políticas RLS y grants sobre `srs_card_states`. |
| 15 | `20260821160000_create_atomic_outcome_srs_gamification_rpcs.sql` | Crea RPCs unificadas `record_atomic_study_outcome_rpc` y `record_atomic_review_outcome_rpc` (Outcome + SRS + XP en 1 transacción). |
| 16 | `20260822120000_fix_srs_concept_resolution_lesson_scope.sql` | Corrige la resolución de alcance en SRS para conceptos mapeados a nivel de lección específica. |
| 17 | `20260822143000_support_examples_as_srs_context.sql` | Soporte para ejemplos didácticos como contexto enriquecido en tarjetas y repasos SRS. |
| 18 | `20260822170000_finalize_srs_remote_functions.sql` | Cierre y optimización de funciones remotas SQL para cálculo de conceptos vencidos y resúmenes SRS. |
| 19 | `20260822200000_safe_lesson_unit_deletion.sql` | Borrado seguro y transaccional de lecciones y unidades con limpieza de referencias cruzadas. |
| 20 | `20260822203000_refine_safe_lesson_deletion.sql` | **Versión Final Efectiva**: Refinamiento de borrado seguro de lecciones con preservación de consistencia en cascada. |

---

## 5. REGLAS DIDÁCTICAS, MOTOR DE APRENDIZAJE NOTEBOOKLM Y PROMPTS DE IA

Los prompts y motores de diseño pedagógico del sistema están integrados directamente en el código fuente de TypeScript sin claves expuestas:

1. **Extracción Didáctica (`server/knowledge/lessonAnalyzer.ts`)**:
   - Prompt con directivas pedagógicas para identificar términos nucleares, definiciones funcionales y reglas sin redundancias.
2. **Pipeline de Ingesta y Consolidación (`server/knowledge/lessonDocumentPipeline.ts`, `server/knowledge/lessonKnowledgeConsolidation.ts`, `server/knowledge/knowledgeRoles.ts`)**:
   - Asignación de roles taxonómicos a conceptos y consolidación determinista del grafo.
3. **Auditoría de Omisiones (`server/knowledge/lessonOmissionAudit.ts`)**:
   - Prompt de verificación cruzada entre fragmentos de texto y conceptos extraídos.
4. **Diseño de Aprendizaje Estilo NotebookLM (`server/study/studyLearningDesign.ts`, `server/study/learningDesignScope.ts`)**:
   - Motor pedagógico que estructura guías de estudio de alta calidad, preguntas conceptuales de profundidad y casos aplicados.
5. **Consolidación de Grafo (`server/knowledge/courseKnowledgeEngine.ts`)**:
   - Prompt para deduplicación semántica y establecimiento de relaciones (`extends`, `complements`, `contradicts`).
6. **Generación de Paquetes de Estudio (`server/study/studyPackageGenerator.ts`)**:
   - Prompt de generación balanceada de Flashcards, Quizzes con distractores plausibles, Parejas de términos, Preguntas rápidas V/F y Oraciones Cloze.
7. **Repaso de Unidad (`server/review/reviewPackageGenerator.ts`)**:
   - Prompt de síntesis integradora multinivel (Recall, Connection y Application).
8. **Tutor Inteligente Spark.E (`server.ts` y `server/study/tutorContext.ts`)**:
   - Prompt socrático con inyección de citas textuales verificables y modos de explicación (Socrático, Simplificado, Académico).

