# ARQUITECTURA DEL NUEVO CEREBRO DIDÁCTICO Y FLUJO DE DATOS
**LumoStudy — Documento de Referencia Técnica para Auditoría Multi-IA**  
*Fecha: 2026-08-23 | Versión: Cerebro Incremental Unificado con Supabase*

---

## 1. ¿QUÉ ES EL "NUEVO CEREBRO" DE LUMOSTUDY?

El **Nuevo Cerebro** es el motor central de procesamiento de conocimiento, generación adaptativa y persistencia atómica de LumoStudy. Sustituye antiguos generadores aislados por un pipeline formal de **5 capas interconectadas**:

```text
[DOCUMENTO TXT / PDF]
        │
        ▼ (1. Segmentación Determinista)
[SOURCE FRAGMENTS] ──► (Hash MD5 por párrafo / orden secuencial)
        │
        ▼ (2. Extracción Estructurada + Auditoría de Omisiones)
[LESSON ANALYZER + GEMINI AI] ──► (KnowledgeItems locales + OmissionAudit)
        │
        ▼ (3. Orquestador y Mutex por Curso)
[COURSE KNOWLEDGE ENGINE] ──► (Fusión incremental en grafo canónico del curso)
        │
        ▼ (4. Generador de Paquetes de Estudio & Repaso)
[STUDY & REVIEW PACKAGE GENERATOR] ──► (Guías + 5 Tipos de Actividades validadas)
        │
        ▼ (5. Selector Adaptativo + Motor SRS + Persistencia Atómica)
[STUDY SESSIONS + SRS DOMAIN + SUPABASE RPCs] ──► (Entrega rotativa y progresión)
```

---

## 2. RECORRIDO PASO A PASO: DESDE LA CARGA HASTA LA EVALUACIÓN

### PASO 1: Ingesta y Segmentación de Documentos
- **Archivos**: `src/components/DocumentUploader.tsx`, `server/routes/courseRoutes.ts`, `server/knowledge/lessonAnalyzer.ts`.
- **Flujo**:
  1. El usuario sube un archivo `.txt` o `.pdf` en una lección desde la interfaz.
  2. El frontend lo codifica en Base64 y lo envía a `POST /api/lessons/:lessonId/materials`.
  3. El backend extrae el texto plano (usando `pdf-parse` para PDFs o decodificación UTF-8 para TXT).
  4. La función `segmentText` divide el texto en bloques lógicos por párrafos, generando fragmentos con identificadores únicos basados en hash MD5 (`${materialId}-o${order}-${hash}`) y los almacena en `source_fragments`.

### PASO 2: Extracción Inteligente y Auditoría de Omisiones
- **Archivos**: `server/knowledge/lessonAnalyzer.ts`, `server/knowledge/lessonOmissionAudit.ts`.
- **Flujo**:
  1. `GeminiAIProvider` invoca a Gemini (`gemini-3.6-flash`) con un esquema JSON estricto para extraer `KnowledgeItems` (definición, conceptos, términos técnicos, principios, reglas).
  2. Cada concepto extraído incluye citas textuales verificables (`sourceQuote`) asociadas a los fragmentos fuente.
  3. `lessonOmissionAudit.ts` realiza una auditoría de omisiones para asegurar que no se hayan ignorado fragmentos críticos del material.

### PASO 3: Consolidación Incremental en el Grafo del Curso
- **Archivos**: `server/knowledge/courseKnowledgeOrchestrator.ts`, `server/knowledge/courseKnowledgeEngine.ts`, `server/data/coursePersistenceLock.ts`.
- **Flujo**:
  1. El procesamiento se ejecuta dentro de un lock en memoria (`CourseMutex.run(courseId)`), asegurando que múltiples cargas concurrentes no corrompan el grafo.
  2. `consolidateLessonKnowledge` compara los nuevos conceptos de la lección contra los `CourseKnowledgeItems` existentes del curso:
     - Si un concepto ya existe en otra lección, crea un enlace de evidencia (`evidence: { lessonId, lessonKnowledgeItemId }`).
     - Si es un concepto nuevo, lo registra en el grafo canónico.
     - Genera relaciones semánticas (`continues`, `extends`, `complements`, `compares`, `contradicts`).
  3. Todo se guarda de forma transaccional mediante la RPC de PostgreSQL: `commit_lesson_and_course_knowledge_rpc`.

### PASO 4: Generación y Validación del Paquete de Estudio
- **Archivos**: `server/study/studyPackageGenerator.ts`, `server/study/studyPackageValidation.ts`.
- **Flujo**:
  1. Se genera un `StudyPackage` que contiene:
     - **Guía de Estudio (`guideEntries`)**: Resumen didáctico y conceptos clave estructurados.
     - **Banco de Actividades (`activities`)**: 5 tipos de actividades balanceadas:
       * `flashcard`: Tarjetas mnemotécnicas (frente, dorso, pistas).
       * `quiz`: Preguntas de opción múltiple (4 opciones, índice correcto, explicación).
       * `match`: Parejas de términos y definiciones.
       * `speed`: Enunciados rápidos Verdadero/Falso con temporizador.
       * `cloze`: Oraciones con espacios en blanco (`[BLANK]`) y distractores.
  2. `studyPackageValidation.ts` verifica que todas las actividades cumplan los esquemas y apunten a IDs de conceptos válidos.
  3. Se persiste en Supabase mediante `save_study_package_rpc`.

### PASO 5: Selector de Sesión Adaptativa y Cuotas
- **Archivos**: `server/study/studySessionSelector.ts`, `server/routes/courseRoutes.ts` (`/study-session`).
- **Flujo**:
  1. Al presionar "Aprender", se solicita una sesión de estudio.
  2. `selectStudySessionActivities` selecciona exactamente **5 actividades por tipo** (cuota balanceada).
  3. Prioriza actividades aún no entregadas (`deliveredActivityIds`).
  4. Prioriza conceptos marcados como "Nuevos" o "Vencidos" por el sistema SRS (`priorityKnowledgeItemIds`).
  5. Si el banco se agota, permite una rotación ordenada sin bloqueos ni entregas vacías.

### PASO 6: Interacción del Usuario, Emisión de Outcomes y Motor SRS
- **Archivos**: `src/components/FlashcardsView.tsx`, `src/components/QuizView.tsx`, `src/components/ArcadeView.tsx`, `server/study/srsDomain.ts`, `server/study/gamificationDomain.ts`.
- **Flujo**:
  1. El usuario completa una actividad y la UI emite un `StudyActivityOutcome` con puntuación normalizada $[0, 1]$ e `idempotencyKey`.
  2. `POST /api/lessons/:lessonId/study-outcomes` invoca la RPC atómica:
     `record_atomic_study_outcome_rpc`.
  3. Esta transacción en PostgreSQL realiza 3 operaciones inseparables:
     - Registra el resultado en `study_activity_outcomes`.
     - Actualiza el estado del concepto en `srs_card_states` usando el algoritmo SM-2 modificado (Niveles 0 a 5, intervalos de 0 a 60 días, cálculo de `nextReviewAt`).
     - Emite el evento de gamificación en `gamification_events` y actualiza `gamification_states` (+20 XP, nivel, rachas).
  4. El servidor responde con los resúmenes actualizados (`srsSummary`, `gamificationState`), actualizando la interfaz y las analíticas en tiempo real.

### PASO 7: Repaso Integrador de Unidad y Proyecciones de Dominio
- **Archivos**: `server/routes/reviewRoutes.ts`, `server/review/reviewPackageGenerator.ts`, `server/review/unitMasteryDomain.ts`, `src/components/review/UnitReviewView.tsx`, `src/components/AnalyticsView.tsx`.
- **Flujo**:
  1. El usuario puede repasar toda una unidad ("Repaso de Unidad").
  2. El sistema sintetiza los conceptos de todas las lecciones de la unidad y genera actividades multinivel:
     - `recall`: Recuerdo directo.
     - `connection`: Relaciones entre conceptos de diferentes lecciones.
     - `application`: Casos prácticos y escenarios de aplicación.
  3. Los resultados actualizan `unitMasterySummary` y las métricas de retención global del curso.

---

## 3. MAPA DE ARCHIVOS DEL NUEVO CEREBRO

| Módulo | Archivo Clave | Responsabilidad |
|---|---|---|
| **Segmentación & Extracción** | `server/knowledge/lessonAnalyzer.ts` | Extracción estructurada de conceptos con Gemini |
| **Auditoría de Omisiones** | `server/knowledge/lessonOmissionAudit.ts` | Garantiza que ningún fragmento relevante quede sin procesar |
| **Grafo & Consolidación** | `server/knowledge/courseKnowledgeEngine.ts` | Fusión semántica y relaciones entre conceptos del curso |
| **Mutex por Curso** | `server/data/coursePersistenceLock.ts` | Serialización segura de escrituras concurrentes |
| **Generador de Estudio** | `server/study/studyPackageGenerator.ts` | Creación de Guía y Banco de 5 tipos de actividades |
| **Selector de Sesiones** | `server/study/studySessionSelector.ts` | Cuotas de 5 por tipo y rotación adaptativa |
| **Motor SRS (Repetición)** | `server/study/srsDomain.ts` | Algoritmo SM-2 modificado (0 a 60 días) |
| **Motor de Dominio** | `server/study/masteryDomain.ts` | Proyecciones deterministas de maestría por concepto y unidad |
| **Motor de Gamificación** | `server/study/gamificationDomain.ts` | Cálculo de XP, niveles, rachas y radar cognitivo |
| **Repaso de Unidad** | `server/review/unitMasteryDomain.ts` | Evaluación multinivel (Recall, Connection, Application) |
| **Persistencia Atómica** | `server/persistence/supabaseCourseWriteRepository.ts` | Ejecución de RPCs transaccionales en Supabase |
