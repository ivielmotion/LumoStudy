# GUÍA MAESTRA DE AUDITORÍA FUNCIONAL Y FLUJO DE DATOS
**LumoStudy — Arquitectura React 19 + Express + Supabase**  
*Enfoque exclusivo: Funcionalidad, Ciclo de Vida de Datos, Flujo del Usuario, Motor SRS, CRUD y Reseteos.*

---

## 1. OBJETIVO DE ESTA AUDITORÍA FUNCIONAL
Esta auditoría **NO** evalúa seguridad perimetral, tokens ni infraestructura genérica.  
Su propósito único es auditar **la lógica interna de la aplicación, el comportamiento ante la interacción del usuario y la integridad de los datos de extremo a extremo**:
- ¿Qué ocurre exactamente cuando el usuario navega, crea, edita, borra o resetea un curso/unidad/lección?
- ¿Cómo se transforman y transfieren los datos desde la interfaz hasta la base de datos?
- ¿Por qué el algoritmo de Repetición Espaciada (SRS) o las estadísticas pueden desincronizarse o arrojar valores erróneos?
- ¿Dónde hay estados huérfanos, condiciones de carrera en la UI o llamadas asíncronas mal coordinadas?

---

## 2. MAPA DE LOS 6 EJES FUNCIONALES CRÍTICOS

```text
[EJE 1: CRUD & ADMINISTRACIÓN DE DATOS]
  Creación / Renombrado / Eliminación de Cursos, Unidades, Lecciones y Materiales
  Cascadas en Supabase (RPC delete_course_rpc, Foreign Keys)
        │
        ▼
[EJE 2: INGESTA DE CONTENIDO & EXTRACCIÓN DIDÁCTICA]
  Subida de TXT/PDF → Segmentación en Fragmentos → Extracción con Gemini → Grafo de Conceptos
        │
        ▼
[EJE 3: NAVEGACIÓN & ORQUESTACIÓN DE ESTADO EN FRONTEND]
  App.tsx State Machine → Selección de Lección vs Unidad → Cachés Locales vs Servidor
        │
        ▼
[EJE 4: GENERACIÓN & ENTREGA DE SESIONES DE ESTUDIO]
  StudyPackageGenerator → StudySessionSelector (Cuotas de 5 por tipo) → Adaptadores
        │
        ▼
[EJE 5: INTERACCIÓN DE ESTUDIO & EMISIÓN DE RESULTADOS]
  Flashcards (Calificación) / Quiz / Arcade (Minijuegos) / Tutor Spark.E
  Emisión de StudyActivityOutcome / ReviewActivityOutcome
        │
        ▼
[EJE 6: MOTOR SRS, DOMINIO, ANALÍTICA & RESETEOS]
  SM-2 Modificado (srsDomain.ts) → Proyecciones de Maestría (masteryDomain.ts)
  Gamificación (XP, Niveles, Rachas) → RPCs Atómicas → Reseteo de Unidad
```

---

## 3. DESGLOSE TÉCNICO DE CADA EJE PARA AUDITORÍA

### EJE 1: CRUD y Ciclo de Vida de Estructuras Didácticas
- **Archivos a inspeccionar**:
  - UI: `src/components/MisCursosPage.tsx`, `src/components/HierarchyTreeView.tsx`, `src/App.tsx`
  - Rutas Backend: `server/routes/courseRoutes.ts` (Líneas 269–478)
  - Persistencia: `server/persistence/supabaseCourseWriteRepository.ts` (Líneas 300–470)
  - Migración SQL: `supabase/migrations/20260815180000_create_lumostudy_delete_course_rpc.sql`
- **Puntos funcionales a auditar**:
  1. **Creación**: ¿La creación de curso/unidad/lección asigna órdenes secuenciales consistentes y maneja errores sin dejar la UI en estado inconsistente?
  2. **Renombrado**: ¿La actualización de títulos se refleja inmediatamente en el árbol visual y en los encabezados de estudio sin requerir recargar la página?
  3. **Eliminación y Cascada**: Al borrar un curso con `delete_course_rpc`, ¿se eliminan de verdad todos los paquetes de estudio, sesiones, outcomes, tarjetas SRS, eventos de gamificación y fragmentos asociados sin violaciones de clave foránea?
  4. **Eliminación de Lección/Material**: Al borrar una lección o un archivo TXT/PDF, ¿se invalidan las cachés locales (`studyPackageCacheRef`, `studyPackageRuntimeCache`) para no mostrar datos fantasma?

---

### EJE 2: Ingesta de Contenido y Generación de Conceptos
- **Archivos a inspeccionar**:
  - UI: `src/components/DocumentUploader.tsx`
  - Backend Ingesta: `server/routes/courseRoutes.ts` (`POST /api/lessons/:lessonId/materials`)
  - Análisis IA: `server/knowledge/lessonAnalyzer.ts`, `server/knowledge/lessonOmissionAudit.ts`
  - Consolidación: `server/knowledge/courseKnowledgeEngine.ts`, `server/knowledge/courseKnowledgeOrchestrator.ts`
  - Persistencia: RPC `commit_lesson_and_course_knowledge_rpc`
- **Puntos funcionales a auditar**:
  1. **Procesamiento de Archivos**: ¿Cómo maneja `pdf-parse` y la decodificación UTF-8 documentos con caracteres especiales o formatos pesados?
  2. **Segmentación (`segmentText`)**: ¿Los hashes de fragmentos MD5 garantizan que no haya IDs duplicados?
  3. **Mutex por Curso (`CourseMutex`)**: ¿Evita condiciones de carrera si se suben múltiples archivos en paralelo a distintas lecciones del mismo curso?
  4. **Consolidación de Grafo**: ¿Se preservan correctamente las evidencias (`lessonId`, `lessonKnowledgeItemId`) para que el SRS y Analytics puedan rastrear el origen de cada concepto?

---

### EJE 3: Navegación del Usuario y Manejo de Estado en React
- **Archivos a inspeccionar**:
  - Raíz: `src/App.tsx` (Líneas 300–850 y 1300–1670)
  - Barra de Navegación: `src/components/Navbar.tsx`
  - Adaptadores: `src/studyPackageAdapter.ts`, `src/reviewPackageAdapter.ts`
- **Puntos funcionales a auditar**:
  1. **Transición entre Ámbitos (`studyScope: 'lesson' | 'unit'`)**: Al alternar entre estudiar una lección y hacer un repaso de unidad, ¿el documento activo (`computedActiveDoc`) adapta correctamente los conceptos y las actividades?
  2. **Gestión de Caché Local**: `LAST_STUDY_CACHE_KEY` y `LAST_UNIT_STUDY_CACHE_KEY` en `localStorage` vs datos reales de Supabase. ¿Puede una caché desactualizada ocultar cambios recientes hechos en el servidor?
  3. **Auto-selección de Lección (`selectAutoLessonForCourse`)**: ¿Selecciona la última lección trabajada o la primera con material disponible de forma predecible?
  4. **Cambio de Modo de Estudio**: Al pasar de Guía $\rightarrow$ Flashcards $\rightarrow$ Quiz $\rightarrow$ Arcade $\rightarrow$ Tutor $\rightarrow$ Plan $\rightarrow$ Analítica, ¿se conserva el progreso de la sesión en curso o se reinicia?

---

### EJE 4: Generación y Entrega de Sesiones de Estudio
- **Archivos a inspeccionar**:
  - Generador: `server/study/studyPackageGenerator.ts`, `server/review/reviewPackageGenerator.ts`
  - Selector de Sesión: `server/study/studySessionSelector.ts`, `server/review/reviewSessionSelector.ts`
  - Endpoint: `server/routes/courseRoutes.ts` (`/study-session`)
- **Puntos funcionales a auditar**:
  1. **Cuotas por Tipo de Actividad**: ¿`studySessionSelector` respeta la cuota de 5 actividades por tipo (Flashcard, Quiz, Match, Speed, Cloze)?
  2. **Rotación y Agotamiento**: Cuando el usuario completa todas las actividades del banco, ¿el selector permite una rotación limpia sin bloquearse ni entregar listas vacías?
  3. **Priorización Pedagógica**: ¿El selector prioriza efectivamente los conceptos marcados como "Nuevos" o "Por Repasar" según el SRS (`priorityKnowledgeItemIds`)?

---

### EJE 5: Interacción de Estudio y Envío de Resultados (Outcomes)
- **Archivos a inspeccionar**:
  - Componentes de Práctica: `src/components/FlashcardsView.tsx`, `src/components/QuizView.tsx`, `src/components/ArcadeView.tsx`
  - Envío en Frontend: `src/App.tsx` (`handleStudyActivityResult`)
  - Endpoints: `POST /api/lessons/:lessonId/study-outcomes`, `POST /api/courses/:courseId/units/:unitId/review/outcomes`
- **Puntos funcionales a auditar**:
  1. **Normalización de Puntuación**: ¿Todas las actividades emiten un `score` normalizado en $[0, 1]$ (Fácil: 1.0, Medio: 0.5, Difícil: 0.0; Quiz: 1.0 / 0.0; Arcade: porcentaje)?
  2. **Idempotencia (`idempotencyKey`)**: ¿El mecanismo de prevención de duplicados (`sentOutcomesRef`, `pendingOutcomesRef`) evita registrar dos veces el mismo intento si el usuario hace doble clic o hay latencia de red?
  3. **Reintentos y Fallos**: Si la petición falla, ¿el resultado se retiene para reintento o se pierde silenciosamente?

---

### EJE 6: Motor SRS, Métricas de Dominio, Gamificación y Reseteo
- **Archivos a inspeccionar**:
  - Dominio SRS: `server/study/srsDomain.ts`
  - Dominio de Dominio: `server/study/masteryDomain.ts`, `server/review/unitMasteryDomain.ts`
  - Dominio de Gamificación: `server/study/gamificationDomain.ts`
  - RPCs Atómicas en SQL: `supabase/migrations/20260821160000_create_atomic_outcome_srs_gamification_rpcs.sql`, `supabase/migrations/20260821130000_fix_gamification_persistence_and_reset.sql`
  - Vistas de Métricas: `src/components/AnalyticsView.tsx`, `src/components/StudyPlanView.tsx`
- **Puntos funcionales a auditar**:
  1. **Progresión de Niveles e Intervalos SRS**:
     - Nivel 0 (0d) $\rightarrow$ Nivel 1 (1d) $\rightarrow$ Nivel 2 (3d) $\rightarrow$ Nivel 3 (7d) $\rightarrow$ Nivel 4 (14d) $\rightarrow$ Nivel 5 (30d/60d).
     - ¿Las respuestas parciales ($0.50 \le score < 0.80$) mantienen el nivel correctamente y programan repaso en 1 día?
     - ¿Las respuestas fallidas ($score < 0.50$) devuelven al concepto a Nivel 1?
  2. **Atomicidad de Escritura**: ¿La RPC `record_atomic_study_outcome_rpc` garantiza que Outcome + SRS + Gamificación se guarden en una sola transacción o nada?
  3. **Cálculo de Estadísticas en `AnalyticsView`**: ¿El porcentaje de retención, cobertura, radar cognitivo y dominios por unidad leen valores consolidados de la base de datos o inventan valores?
  4. **Reseteo de Progreso de Unidad (`reset_unit_progress_rpc`)**: Al resetear una unidad, ¿se borran sus outcomes, se recalculan los puntos XP del usuario y se actualizan la UI y el árbol de conocimiento de inmediato?

---

## 4. PREGUNTAS CLAVE QUE LA AUDITORÍA DEBE RESOLVER
1. ¿Existe alguna acción del usuario (clic, borrado, calificación, cambio de pantalla) que cause pérdida de datos o desincronización de estado?
2. ¿El ciclo de Repetición Espaciada programa y entrega efectivamente las tarjetas vencidas en las sesiones posteriores?
3. ¿Las métricas del panel de Analíticas reflejan matemáticamente los resultados de práctica reales guardados en Supabase?
4. ¿Qué flujos o botones de la interfaz carecen de conexión backend o están incompletos?
5. ¿Qué cambios de código puntuales garantizan una experiencia de usuario fluida, robusta y 100% persistente?
