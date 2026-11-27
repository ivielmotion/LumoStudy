$ErrorActionPreference = 'Stop'

$projectRoot = 'd:\Proyectos Impulso\LumoStudy-Final'
$zipPath = Join-Path $projectRoot 'LumoStudy_Architecture_Review.zip'

if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

$stagingDir = Join-Path $env:TEMP ('lumostudy_arch_review_' + [System.Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $stagingDir -Force | Out-Null

# 1. Crear carpetas de la estructura requerida
$dir04 = Join-Path $stagingDir '04_BASE_DATOS'
$dir04Migrations = Join-Path $dir04 'migrations'
$dir05 = Join-Path $stagingDir '05_BACKEND'
$dir06 = Join-Path $stagingDir '06_FRONTEND'
$dir07 = Join-Path $stagingDir '07_IA_Y_PROMPTS'
$dir08 = Join-Path $stagingDir '08_DOCUMENTACION'

New-Item -ItemType Directory -Path $dir04Migrations -Force | Out-Null
New-Item -ItemType Directory -Path $dir05 -Force | Out-Null
New-Item -ItemType Directory -Path $dir06 -Force | Out-Null
New-Item -ItemType Directory -Path $dir07 -Force | Out-Null
New-Item -ItemType Directory -Path $dir08 -Force | Out-Null

# ==============================================================================
# DOCUMENTO 00: README_ANALISIS.md
# ==============================================================================
$readmeContent = @'
# 00_README_ANALISIS.md — GUÍA DEL PAQUETE DE ARQUITECTURA TÉCNICA
**Proyecto**: LumoStudy  
**Objetivo del Paquete**: Permitir que un Ingeniero Principal de Software o Modelo de IA externo audite la arquitectura actual, comprenda el flujo integral de datos de extremo a extremo, evalúe la solidez del motor pedagógico y determine los puntos exactos para la implementación de un **Sistema Multimétodo Adaptativo (SMA)**.

---

## 1. ¿QUÉ CONTIENE ESTE PAQUETE?

Este paquete ha sido estructurado en 10 secciones limpias y autocontenidas:
- `00_README_ANALISIS.md`: Introducción, manual de lectura y stack tecnológico.
- `01_ESTRUCTURA_PROYECTO.txt`: Árbol jerárquico detallado del código fuente.
- `02_ARQUITECTURA_ACTUAL.md`: Capas del sistema, responsabilidades, flujo de datos y dependencias.
- `03_FLUJO_COMPLETO_SISTEMA.md`: Traza paso a paso desde la subida de un documento hasta la evaluación, SRS y persistencia.
- `04_BASE_DATOS/`: Esquema SQL unificado (`database_schema.sql`), diccionario de tablas (`tablas.md`), mapa relacional (`relaciones.md`) y las 20 migraciones históricas.
- `05_BACKEND/`: Todo el código del servidor Node.js/Express, controladores REST, orquestador de conocimiento, motor de dominio y SRS, generadores de paquetes de estudio y persistencia en Supabase.
- `06_FRONTEND/`: Todo el código de interfaz en React 19 + TypeScript (vistas de estudio, flashcards, quiz, arcade, tutor, analíticas, adaptadores y cliente API).
- `07_IA_Y_PROMPTS/`: Prompts oficiales utilizados para extracción de conceptos, auditoría de omisiones, generación de exámenes y chat socrático con el Tutor Spark.E, junto con los contratos de esquemas JSON.
- `08_DOCUMENTACION/`: Documentos de diseño previos, mapas técnicos y archivos de configuración esenciales (`package.json`, `tsconfig.json`, `.env.example`).
- `09_PUNTOS_EXTENSION.md`: Análisis arquitectónico de puntos de acoplamiento, áreas de mejora y guía paso a paso para la integración de nuevas metodologías (como el Sistema Multimétodo Adaptativo - SMA).

---

## 2. STACK TECNOLÓGICO Y VERSIONES

| Capa | Tecnologías |
|---|---|
| **Frontend** | React 19, TypeScript 5.8, Tailwind CSS, Lucide React, Canvas-Confetti |
| **Backend** | Node.js 20+, Express 4.21, TypeScript, pdf-parse, cors, dotenv |
| **Base de Datos & Persistencia** | PostgreSQL 15+ administrado en Supabase, Supabase JS SDK (`@supabase/supabase-js`), Procedimientos Almacenados Atómicos (RPCs en PL/pgSQL) |
| **Inteligencia Artificial** | Google Gemini 2.5 Flash / Gemini 3.6 Flash (`@google/genai`), arquitectura extensible para OpenRouter |
| **Arquitectura Pedagógica** | Spaced Repetition System (SM-2 Modificado), Grafo de Conocimiento Incremental, Evaluación Multinivel (Recall, Connection, Application) |

---

## 3. CÓMO LEER ESTE PAQUETE DE AUDITORÍA

1. Comience leyendo `02_ARQUITECTURA_ACTUAL.md` para tener el panorama global de las capas.
2. Continúe con `03_FLUJO_COMPLETO_SISTEMA.md` para entender cómo se conectan el frontend, el backend, la IA y Supabase.
3. Revise `04_BASE_DATOS/` para entender el modelo de datos relacional y las funciones atómicas (RPCs).
4. Inspeccione el código fuente en `05_BACKEND/` y `06_FRONTEND/` para verificar implementaciones concretas.
5. Lea `07_IA_Y_PROMPTS/` para evaluar la calidad pedagógica de los prompts y esquemas JSON.
6. Concluya con `09_PUNTOS_EXTENSION.md` para formular recomendaciones técnicas de evolución y la integración del SMA.
'@
$readmeContent | Out-File -FilePath (Join-Path $stagingDir '00_README_ANALISIS.md') -Encoding utf8 -Force

# ==============================================================================
# DOCUMENTO 01: ESTRUCTURA_PROYECTO.txt
# ==============================================================================
$estructuraContent = @'
LumoStudy Architecture & Source Tree
===============================================================================

LumoStudy_Architecture_Review/
├── 00_README_ANALISIS.md
├── 01_ESTRUCTURA_PROYECTO.txt
├── 02_ARQUITECTURA_ACTUAL.md
├── 03_FLUJO_COMPLETO_SISTEMA.md
├── 04_BASE_DATOS/
│   ├── database_schema.sql                           # Esquema completo DDL de PostgreSQL
│   ├── tablas.md                                     # Diccionario de datos de las 17 tablas
│   ├── relaciones.md                                 # Diagrama de cardinalidad y reglas de borrado
│   └── migrations/                                   # 20 migraciones SQL versionadas
│       ├── 20260814160500_create_lumostudy_schema.sql
│       ├── 20260814160501_enable_lumostudy_rls.sql
│       ├── 20260814170000_create_lumostudy_write_rpc.sql
│       ├── 20260814180000_create_lumostudy_import_rpc.sql
│       ├── 20260815001000_expose_lumostudy_import_rpc.sql
│       ├── 20260815082650_expose_lumostudy_save_study_package_rpc.sql
│       ├── 20260815114500_fix_new_lesson_commit_rpc.sql
│       ├── 20260815142000_expose_lumostudy_knowledge_rpcs.sql
│       ├── 20260815180000_create_lumostudy_delete_course_rpc.sql
│       ├── 20260820120000_create_review_domain_schema.sql
│       ├── 20260821120000_create_gamification_schema.sql
│       ├── 20260821130000_fix_gamification_persistence_and_reset.sql
│       ├── 20260821140000_create_srs_schema.sql
│       ├── 20260821150000_fix_srs_remote_persistence_rls.sql
│       ├── 20260821160000_create_atomic_outcome_srs_gamification_rpcs.sql
│       ├── 20260822120000_fix_srs_concept_resolution_lesson_scope.sql
│       ├── 20260822143000_support_examples_as_srs_context.sql
│       ├── 20260822170000_finalize_srs_remote_functions.sql
│       ├── 20260822200000_safe_lesson_unit_deletion.sql
│       └── 20260822203000_refine_safe_lesson_deletion.sql
│
├── 05_BACKEND/
│   ├── server.ts                                     # Entrada Express, middleware, /api/documents/process, /api/tutor/chat
│   ├── config/
│   │   └── serverPort.ts                             # Resolución dinámica de puerto
│   ├── data/
│   │   ├── coursePersistenceLock.ts                 # Mutex en memoria por curso (CourseMutex)
│   │   └── model_config.json                         # Configuración de modelos de IA
│   ├── routes/
│   │   ├── courseRoutes.ts                           # Endpoints de cursos, lecciones, materiales, paquetes, sesiones, SRS
│   │   └── reviewRoutes.ts                           # Endpoints de repasos de unidad y maestría
│   ├── knowledge/
│   │   ├── lessonAnalyzer.ts                         # Ingesta, segmentación (MD5) y extracción IA estructurada
│   │   ├── lessonOmissionAudit.ts                    # Auditoría de conceptos omitidos
│   │   ├── courseKnowledgeEngine.ts                  # Fusión semántica incremental en grafo del curso
│   │   ├── courseKnowledgeOrchestrator.ts            # Orquestador del flujo de extracción bajo lock
│   │   ├── lessonDocumentPipeline.ts                 # Pipeline secuencial de documentos
│   │   ├── lessonKnowledgeConsolidation.ts           # Consolidación determinista
│   │   ├── knowledgeRoles.ts                         # Clasificación taxonómica de conceptos
│   │   └── modelConfig.ts                            # Cliente y parámetros de IA
│   ├── study/
│   │   ├── masteryDomain.ts                          # Proyección de maestría y snapshots de dominio
│   │   ├── srsDomain.ts                              # Algoritmo SM-2 modificado (Niveles 0-5, 0-60 días)
│   │   ├── gamificationDomain.ts                     # Cálculo de XP, niveles, rachas y radar cognitivo
│   │   ├── studyPackageGenerator.ts                  # Generador de Guía y 5 tipos de actividades
│   │   ├── studyPackageValidation.ts                 # Validador estructural de actividades de lección
│   │   ├── studySessionSelector.ts                   # Selector de sesiones con cuotas de 5 por tipo
│   │   ├── studyLearningDesign.ts                    # Motor de diseño didáctico estilo NotebookLM
│   │   ├── learningDesignScope.ts                    # Alcance y roles en el diseño didáctico
│   │   ├── adaptiveStudyPlan.ts                      # Priorización adaptativa de conceptos débiles/vencidos
│   │   ├── tutorContext.ts                           # Constructor de contexto con citas textuales para tutor
│   │   └── courseLearningState.ts                    # Estado consolidado de aprendizaje del curso
│   ├── review/
│   │   ├── reviewPackageGenerator.ts                 # Generador de actividades de unidad (Recall/Connection/Application)
│   │   ├── reviewPackageValidation.ts                # Validador estructural de repasos de unidad
│   │   ├── reviewSessionSelector.ts                  # Selector adaptativo para repasos integradores
│   │   └── unitMasteryDomain.ts                      # Cálculo de dominio integrador de unidad
│   └── persistence/
│       ├── courseRepository.ts                       # Interfaz de lectura
│       ├── courseWriteRepository.ts                  # Interfaz de mutaciones
│       ├── persistenceGateway.ts                     # Gateway de resolución de persistencia
│       ├── persistenceMode.ts                        # Validador estricto ("supabase")
│       ├── supabaseCourseRepository.ts               # Implementación de lectura Supabase
│       ├── supabaseCourseWriteRepository.ts          # Implementación de mutaciones y ejecutor RPC
│       ├── supabaseRowMappers.ts                     # Mapeadores DB <-> Dominio
│       └── supabaseServerClient.ts                   # Inicializador cliente Supabase
│
├── 06_FRONTEND/
│   ├── main.tsx                                      # Montaje React 19
│   ├── App.tsx                                       # Máquina de estados, navegación y orquestación
│   ├── types.ts                                      # Contratos universales TypeScript
│   ├── studyPackageAdapter.ts                        # Adaptador StudyPackage -> ProcessedDocument
│   ├── reviewPackageAdapter.ts                       # Adaptador ReviewPackage -> ProcessedDocument
│   ├── services/
│   │   └── api.ts                                    # Cliente HTTP completo con llamadas fetch tipadas
│   ├── utils/
│   │   ├── audio.ts                                  # Efectos de audio Web Audio API y TTS
│   │   └── contextLabels.ts                          # Formateador de etiquetas contextuales
│   └── components/
│       ├── StudyGuideView.tsx                        # Visor de guía de estudio estructurada
│       ├── FlashcardsView.tsx                        # Tarjetas mnemotécnicas 3D con calificación
│       ├── QuizView.tsx                              # Cuestionario de opción múltiple con feedback
│       ├── ArcadeView.tsx                            # Minijuegos: Matcher, Speed Recall (V/F), Cloze
│       ├── TutorChatView.tsx                         # Chat interactivo con Tutor Spark.E
│       ├── AnalyticsView.tsx                         # Dashboard de analíticas, retención y radar
│       ├── StudyPlanView.tsx                         # Vista del plan adaptativo y tarjetas SRS
│       ├── StudyCoverageSummary.tsx                  # Barra de resumen de cobertura pedagógica
│       ├── MisCursosPage.tsx                         # Gestión CRUD de cursos, unidades y lecciones
│       ├── HierarchyTreeView.tsx                     # Árbol interactivo del curso
│       ├── DocumentUploader.tsx                      # Modal de carga TXT/PDF
│       ├── Navbar.tsx                                # Barra superior con XP, nivel, racha y selector
│       └── review/
│           └── UnitReviewView.tsx                    # Vista del Repaso Integrador de Unidad
│
├── 07_IA_Y_PROMPTS/
│   ├── model_config.json                             # Parámetros de temperatura, topP y tokens
│   ├── prompts_extraccion_conceptos.md               # Prompts de extracción y auditoría de omisiones
│   ├── prompts_actividades_y_examenes.md             # Prompts de generación de 5 actividades y repasos
│   ├── prompts_tutor_spark_e.md                      # Prompts socráticos del Tutor con citas
│   └── esquemas_json_contratos.md                    # Esquemas JSON estrictos I/O
│
├── 08_DOCUMENTACION/
│   ├── LUMOSTUDY_MAPA_TECNICO.md                     # Mapa técnico exhaustivo previo
│   ├── FLUJO_DEL_NUEVO_CEREBRO_Y_AUDITORIA.md        # Documento del pipeline del nuevo cerebro
│   ├── GUIA_AUDITORIA_FUNCIONAL_Y_DATOS.md           # Guía de los 6 ejes funcionales
│   ├── package.json                                  # Manifiesto de paquetes npm
│   ├── tsconfig.json                                 # Configuración TypeScript
│   ├── vite.config.ts                                # Configuración Vite
│   └── .env.example                                  # Variables de entorno de ejemplo
│
└── 09_PUNTOS_EXTENSION.md                            # Análisis arquitectónico y guía para SMA
'@
$estructuraContent | Out-File -FilePath (Join-Path $stagingDir '01_ESTRUCTURA_PROYECTO.txt') -Encoding utf8 -Force

# ==============================================================================
# DOCUMENTO 02: ARQUITECTURA_ACTUAL.md
# ==============================================================================
$archContent = @'
# 02_ARQUITECTURA_ACTUAL.md — DESCRIPCIÓN DE LA ARQUITECTURA DE LUMOSTUDY
**Versión**: 2026.8 | **Patrón Principal**: Domain-Driven Design (DDD) Liviano + Backend for Frontend (BFF) + RPCs Transaccionales PostgreSQL

---

## 1. VISIÓN GENERAL DE LA ARQUITECTURA

LumoStudy está diseñado como una plataforma de aprendizaje adaptativo de alto rendimiento compuesta por 4 capas desacopladas:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                      CAPA DE PRESENTACIÓN (FRONTEND)                    │
│   React 19 + TypeScript + Tailwind CSS                                  │
│   - Máquina de Estados Global (App.tsx)                                 │
│   - Vistas Bento Grid (Guía, Flashcards, Quiz, Arcade, Tutor, Analytics)│
│   - Adaptadores de Dominio (studyPackageAdapter, reviewPackageAdapter) │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTP REST (JSON)
┌────────────────────────────────────▼────────────────────────────────────┐
│                       CAPA DE CONTROL & BFF (BACKEND)                   │
│   Express + TypeScript                                                  │
│   - Enrutadores: courseRoutes.ts, reviewRoutes.ts, server.ts            │
│   - Control de Concurrencia por Curso: CourseMutex                      │
└───────────────────┬─────────────────────────────────┬───────────────────┘
                    │                                 │
┌───────────────────▼─────────────┐     ┌─────────────▼───────────────────┐
│    CAPA DE DOMINIO & PEDAGOGÍA  │     │    CAPA DE IA & CONOCIMIENTO    │
│   - SRS Domain (SM-2 Modificado)│     │   - Ingesta & Segmentación MD5  │
│   - Mastery & Snapshot Domain   │     │   - Gemini AI Structured Parser │
│   - Generadores de Actividades  │     │   - Auditoría de Omisiones      │
│   - Selector de Sesiones Adapt. │     │   - Grafo de Conocimiento       │
│   - Gamificación (XP, Rachas)   │     │   - NotebookLM Study Design     │
└───────────────────┬─────────────┘     └─────────────┬───────────────────┘
                    │                                 │
┌───────────────────▼─────────────────────────────────▼───────────────────┐
│                 CAPA DE PERSISTENCIA & GATEWAY (SUPABASE)               │
│   - Gateway & Mappers (supabaseRowMappers.ts)                           │
│   - Procedimientos Almacenados Atómicos (PL/pgSQL RPCs)                 │
│   - 17 Tablas Relacionales en PostgreSQL + RLS                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. RESPONSABILIDADES POR CAPA

### 1. Capa de Presentación (Frontend)
- **`src/App.tsx`**: Orquesta el estado global (`courses`, `hierarchy`, `selectedLesson`, `selectedUnit`, `studyScope`, `studyPackageState`, `learningState`, `srsSummary`, `userStats`).
- **`src/studyPackageAdapter.ts` / `src/reviewPackageAdapter.ts`**: Traducen las estructuras ricas del backend (`StudyPackage` y `ReviewPackage`) al formato `ProcessedDocument` que consumen los componentes visuales.
- **`src/services/api.ts`**: Encapsula todas las llamadas `fetch` con tipado estricto, manejo de cabeceras JSON y captura de errores.

### 2. Capa de Control & Enrutamiento (Backend)
- **`server/routes/courseRoutes.ts`**: Gestiona el ciclo de vida de cursos, lecciones, subida de materiales, solicitudes de sesiones de estudio, guardado de resultados y consultas de analítica.
- **`server/routes/reviewRoutes.ts`**: Gestiona el ciclo de vida de los repasos integradores de unidad, sesiones de repaso y dominios agregados.
- **`server/data/coursePersistenceLock.ts`**: Implementa `CourseMutex.run(courseId, fn)` para asegurar que dos procesos de ingesta no corrompan el grafo de conocimiento del mismo curso concurrentemente.

### 3. Capa de Dominio y Pedagogía
- **`server/study/srsDomain.ts`**: Lógica pura determinista del algoritmo de Repetición Espaciada (SM-2 modificado).
  * Niveles: 0 a 5.
  * Intervalos: 0d (Nivel 0) $\rightarrow$ 1d (Nivel 1) $\rightarrow$ 3d (Nivel 2) $\rightarrow$ 7d (Nivel 3) $\rightarrow$ 14d (Nivel 4) $\rightarrow$ 30d/60d (Nivel 5).
  * Regla de fallo ($score < 0.50$): Regresa a Nivel 1 con intervalo de 1 día.
  * Regla parcial ($0.50 \le score < 0.80$): Mantiene nivel con intervalo de 1 día.
- **`server/study/masteryDomain.ts`**: Proyecciones matemáticas inmutables de maestría (promedio de puntuación, clasificación de conceptos débiles `scoreAverage < 0.70`, cobertura de práctica).
- **`server/study/studySessionSelector.ts`**: Selecciona rondas de actividades asignando una cuota fija de **5 actividades por tipo** (Flashcard, Quiz, Match, Speed, Cloze) y priorizando conceptos con tarjetas SRS vencidas (`nextReviewAt <= now`).
- **`server/study/gamificationDomain.ts`**: Cálculo de eventos de gamificación (+20 XP por acierto, nivel $\lfloor XP / 200 \rfloor + 1$, rachas consecutivas).

### 4. Capa de IA y Extracción de Conocimiento
- **`server/knowledge/lessonAnalyzer.ts`**: Segmenta texto en bloques con hash MD5 (`source_fragments`) y solicita a Gemini la extracción estructurada de `KnowledgeItem[]` con definiciones, términos y citas textuales.
- **`server/knowledge/lessonOmissionAudit.ts`**: Revisa fragmentos no citados para detectar y recuperar conceptos omitidos.
- **`server/knowledge/courseKnowledgeEngine.ts`**: Compara conceptos nuevos contra el grafo existente del curso y genera relaciones semánticas (`continues`, `extends`, `complements`, `compares`, `contradicts`).

### 5. Capa de Persistencia & RPCs (Supabase)
- **`server/persistence/supabaseCourseWriteRepository.ts`**: Ejecuta transacciones atómicas mediante procedimientos almacenados en PostgreSQL:
  * `commit_lesson_and_course_knowledge_rpc`: Guarda en 1 commit la lección, fragmentos, conceptos locales, conceptos del curso y relaciones.
  * `record_atomic_study_outcome_rpc`: Guarda en 1 transacción el resultado (`study_activity_outcomes`), actualiza el estado SRS (`srs_card_states`) y actualiza el XP (`gamification_states`).
  * `reset_unit_progress_rpc`: Limpia outcomes de una unidad y recalcula el estado de gamificación.
  * `delete_course_rpc`: Eliminación en cascada segura de todo el árbol del curso.
'@
$archContent | Out-File -FilePath (Join-Path $stagingDir '02_ARQUITECTURA_ACTUAL.md') -Encoding utf8 -Force

# ==============================================================================
# DOCUMENTO 03: FLUJO_COMPLETO_SISTEMA.md
# ==============================================================================
$flujoContent = @'
# 03_FLUJO_COMPLETO_SISTEMA.md — TRAZABILIDAD INTEGRAL DEL SISTEMA
**Recorrido de extremo a extremo**: Desde la apertura de una unidad/lección hasta la evaluación, corrección, SRS y almacenamiento.

---

## 1. DIAGRAMA DE SECUENCIA INTEGRAL

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Estudiante (UI)
    participant UI as React (App.tsx)
    participant API as api.ts
    participant Server as Express (courseRoutes / reviewRoutes)
    participant Engine as Motor de Conocimiento / IA
    participant SRS as Motor SRS (srsDomain.ts)
    participant DB as Supabase (PostgreSQL RPCs)

    %% FASE 1: INGESTA Y CREACIÓN
    rect rgb(240, 248, 255)
    Note over Usuario,DB: FASE 1: Ingesta de Documento TXT/PDF y Generación de Conocimiento
    Usuario->>UI: Sube documento en Lección (DocumentUploader.tsx)
    UI->>API: uploadLessonMaterial(lessonId, payloadBase64)
    API->>Server: POST /api/lessons/:lessonId/materials
    Server->>Engine: segmentText() -> SourceFragment[] (MD5 hashes)
    Server->>Engine: Gemini AI extrae KnowledgeItem[] con sourceQuotes
    Server->>Engine: lessonOmissionAudit valida fragmentos no cubiertos
    Server->>Engine: consolidateLessonKnowledge() cruza con grafo de curso
    Engine->>DB: commit_lesson_and_course_knowledge_rpc()
    DB-->>Server: Confirmación de Commit Atómico
    Server->>Engine: studyPackageGenerator.generateStudyPackage()
    Engine->>DB: save_study_package_rpc(studyPackage)
    Server-->>API: 201 Created (Lección lista con paquete de estudio)
    API-->>UI: Actualiza estado y árbol de cursos
    end

    %% FASE 2: ENTREGA DE SESIÓN
    rect rgb(245, 255, 245)
    Note over Usuario,DB: FASE 2: Solicitud y Entrega de Sesión de Examen/Estudio
    Usuario->>UI: Clic en "Aprender" / Selecciona Modo Quiz o Flashcards
    UI->>API: getLessonStudySession(lessonId, profileId)
    API->>Server: POST /api/lessons/:lessonId/study-session
    Server->>Server: studySessionSelector: Cuotas de 5 por tipo + Prioridad SRS Vencidos
    Server-->>API: 200 OK (StudySession con 5 Flashcards, 5 Quizzes, etc.)
    API-->>UI: studyPackageAdapter transforma a ProcessedDocument
    UI-->>Usuario: Renderiza pantalla interactiva (QuizView / FlashcardsView)
    end

    %% FASE 3: RESPUESTA, CORRECCIÓN Y PERSISTENCIA ATÓMICA
    rect rgb(255, 248, 240)
    Note over Usuario,DB: FASE 3: Respuesta, Corrección Automática, SRS y Persistencia
    Usuario->>UI: Responde pregunta de Quiz (selecciona Opción B)
    UI->>UI: QuizView evalúa respuesta (isCorrect: score = 1.0, incorrect: score = 0.0)
    UI->>UI: Muestra feedback explicativo inmediato y sonido/confeti
    UI->>API: recordStudyOutcome(lessonId, StudyActivityOutcome)
    API->>Server: POST /api/lessons/:lessonId/study-outcomes
    Server->>SRS: calculateNextSRSState(prevState, outcome)
    Note over SRS: Calcula nivel (0-5), intervalo (0-60d) y nextReviewAt
    Server->>DB: record_atomic_study_outcome_rpc(outcome, srsState, gamification)
    Note over DB: Transacción única PostgreSQL: Inserta outcome + Actualiza SRS + Suma XP
    DB-->>Server: JSON con resultado, srsSummary actualizado y gamificationState
    Server-->>API: 200 OK
    API-->>UI: Actualiza userStats en Navbar (+20 XP) y recarga learningState
    UI-->>Usuario: Tarjeta actualizada en analíticas y programada para próximo repaso
    end
```

---

## 2. DETALLE PASO A PASO DE CADA ETAPA

### Etapa 1: Apertura / Carga de Documento
1. El usuario selecciona una lección y sube un archivo `.txt` o `.pdf` mediante `DocumentUploader.tsx`.
2. El archivo se convierte a Base64 y se envía a `POST /api/lessons/:lessonId/materials`.
3. `server/routes/courseRoutes.ts` procesa el buffer:
   - Para `.pdf`, invoca `pdf-parse`.
   - Para `.txt`, decodifica `utf-8`.
4. La función `segmentText` divide el texto en párrafos normalizados y genera un hash MD5 único por bloque (`source_fragments`).

### Etapa 2: Extracción Estructurada con IA
1. `server/knowledge/lessonAnalyzer.ts` envía los fragmentos a Gemini 2.5/3.6 Flash con un esquema JSON estricto (`KnowledgeItem[]`).
2. Cada concepto incluye: `id`, `name`, `definition`, `importance` (`critical` | `high` | `medium` | `low`), `role` taxonómico (`concept`, `subconcept`, `principle`, `rule`, `definition`, etc.) y `sourceQuote` (cita textual del fragmento).
3. `server/knowledge/lessonOmissionAudit.ts` analiza si existen fragmentos ignorados y extrae conceptos complementarios.
4. `server/knowledge/courseKnowledgeEngine.ts` adquiere el `CourseMutex` y fusiona los conceptos locales con el grafo canónico del curso (`CourseKnowledgeItem[]`), generando relaciones semánticas (`continues`, `extends`, `complements`, `compares`, `contradicts`).
5. Se ejecuta la RPC `commit_lesson_and_course_knowledge_rpc` en Supabase para persistir todo en un único commit transaccional.

### Etapa 3: Generación del Paquete de Estudio y Exámenes
1. `server/study/studyPackageGenerator.ts` solicita a Gemini la generación balanceada de actividades didácticas:
   - **Guía de Estudio (`guideEntries`)**: Resumen analítico y conceptos nucleares.
   - **Flashcards**: Tarjetas mnemotécnicas con anverso, reverso y pistas.
   - **Quizzes**: Preguntas de opción múltiple (4 opciones, 3 distractores plausibles, índice de respuesta correcta y explicación pedagógica).
   - **Matcher**: Parejas de términos y definiciones.
   - **Speed Recall**: Enunciados rápidos Verdadero/Falso con temporizador.
   - **Cloze**: Oraciones con espacios en blanco `[BLANK]` y distractores.
2. `server/study/studyPackageValidation.ts` valida que ninguna actividad tenga campos nulos, distractores repetidos o referencias a conceptos inexistentes.
3. Se persiste con la RPC `save_study_package_rpc`.

### Etapa 4: Selección Adaptativa de la Sesión
1. Al pulsar "Aprender", el frontend solicita `POST /api/lessons/:lessonId/study-session`.
2. `server/study/studySessionSelector.ts`:
   - Aplica cuotas balanceadas (máximo 5 actividades por tipo).
   - Prioriza actividades cuyos conceptos asociados tengan tarjetas SRS vencidas (`nextReviewAt <= now`) o sean conceptos clasificados como `weak` (`scoreAverage < 0.70`).
3. El frontend recibe el `StudySession` y `studyPackageAdapter.ts` lo adapta a `ProcessedDocument`.

### Etapa 5: Respuesta del Estudiante, Corrección y Persistencia Atómica
1. El estudiante interactúa con la actividad (por ejemplo, responde un Quiz en `QuizView.tsx`).
2. La vista calcula el resultado inmediatamente:
   - Acertado: `score = 1.0`, `status = 'completed'`, `correct = true`.
   - Fallado: `score = 0.0`, `status = 'failed'`, `correct = false`.
3. `App.tsx` recibe el evento en `handleStudyActivityResult`, genera una `idempotencyKey` única y envía el resultado a `POST /api/lessons/:lessonId/study-outcomes`.
4. El backend calcula el siguiente estado SRS mediante `srsDomain.calculateNextSRSState`:
   - Si $score \ge 0.80$: Avanza nivel ($0 \rightarrow 1 \rightarrow 2 \rightarrow 3 \rightarrow 4 \rightarrow 5$) e incrementa intervalo ($1 \rightarrow 3 \rightarrow 7 \rightarrow 14 \rightarrow 30/60$ días).
   - Si $0.50 \le score < 0.80$: Mantiene nivel e intervalo de 1 día.
   - Si $score < 0.50$: Regresa a Nivel 1 con intervalo de 1 día.
5. Se invoca la RPC `record_atomic_study_outcome_rpc` en PostgreSQL:
   - Inserta fila en `study_activity_outcomes`.
   - Actualiza fila en `srs_card_states`.
   - Registra evento en `gamification_events` y actualiza `gamification_states` (+20 XP).
6. El backend devuelve los resúmenes actualizados y la interfaz de React actualiza los contadores de XP, rachas y analíticas de retención en tiempo real.
'@
$flujoContent | Out-File -FilePath (Join-Path $stagingDir '03_FLUJO_COMPLETO_SISTEMA.md') -Encoding utf8 -Force

# ==============================================================================
# DOCUMENTO 04: BASE DE DATOS (tablas.md, relaciones.md y database_schema.sql)
# ==============================================================================
$tablasContent = @'
# TABLAS Y DICCIONARIO DE DATOS (SUPABASE / POSTGRESQL)

El sistema opera sobre **17 tablas relacionales** organizadas por dominios:

## 1. DOMINIO DE ESTRUCTURA Y MATERIALES
- **`courses`**: ID, título, descripción, metadata, created_at, updated_at.
- **`units`**: ID, course_id (FK), título, orden, created_at, updated_at.
- **`lessons`**: ID, unit_id (FK), course_id (FK), título, orden, created_at, updated_at.
- **`source_materials`**: ID, lesson_id (FK), course_id (FK), nombre_archivo, tipo_mime, tamaño_bytes, created_at.
- **`source_fragments`**: ID (`${materialId}-o${order}-${hash}`), material_id (FK), lesson_id (FK), course_id (FK), orden, contenido_texto, hash_md5, created_at.

## 2. DOMINIO DE CONOCIMIENTO Y GRAFO
- **`lesson_knowledge_items`**: ID, lesson_id (FK), course_id (FK), nombre, definicion, importancia, rol_taxonomico, source_fragment_ids (UUID[]), source_quotes (JSONB), created_at.
- **`course_knowledge_items`**: ID, course_id (FK), nombre_canonico, definicion_consolidada, importancia_global, rol_taxonomico, evidencias (JSONB con lesson_ids), created_at, updated_at.
- **`knowledge_relations`**: ID, course_id (FK), source_item_id (FK), target_item_id (FK), tipo_relacion (`continues`, `extends`, `complements`, `compares`, `contradicts`), peso_numerico, created_at.

## 3. DOMINIO DE ESTUDIO Y ACTIVIDADES
- **`study_packages`**: ID, lesson_id (FK), course_id (FK), version, guide_entries (JSONB), activities (JSONB), created_at.
- **`study_sessions`**: ID, lesson_id (FK), course_id (FK), profile_id, activity_ids (TEXT[]), delivered_activity_ids (TEXT[]), status, created_at, completed_at.
- **`study_activity_outcomes`**: ID, session_id (FK), lesson_id (FK), course_id (FK), profile_id, activity_id, knowledge_item_id, activity_type, score (NUMERIC 0-1), latency_ms, status, idempotency_key (UNIQUE), created_at.

## 4. DOMINIO DE REPASO DE UNIDAD (INTEGRADOR)
- **`review_packages`**: ID, unit_id (FK), course_id (FK), activities (JSONB con Recall/Connection/Application), created_at.
- **`review_sessions`**: ID, unit_id (FK), course_id (FK), profile_id, activity_ids (TEXT[]), created_at.
- **`review_activity_outcomes`**: ID, session_id (FK), unit_id (FK), course_id (FK), profile_id, activity_id, evaluation_level (`recall` | `connection` | `application`), score, idempotency_key (UNIQUE), created_at.

## 5. DOMINIO DE SRS Y GAMIFICACIÓN
- **`srs_card_states`**: ID, profile_id, course_id (FK), lesson_id (FK), knowledge_item_id, level (0-5), interval_days, repetitions, good_count, bad_count, last_reviewed_at, next_review_at, updated_at.
- **`gamification_events`**: ID, profile_id, course_id (FK), lesson_id (FK), event_type, xp_gained, metadata (JSONB), created_at.
- **`gamification_states`**: ID, profile_id (UNIQUE), total_xp, current_level, streak_days, last_activity_date, cognitive_radar (JSONB), updated_at.
'@
$tablasContent | Out-File -FilePath (Join-Path $dir04 'tablas.md') -Encoding utf8 -Force

$relacionesContent = @'
# MAPA RELACIONAL Y REGLAS DE CASCADA

```mermaid
erDiagram
    courses ||--o{ units : "contiene (1:N)"
    units ||--o{ lessons : "contiene (1:N)"
    lessons ||--o{ source_materials : "posee (1:N)"
    source_materials ||--o{ source_fragments : "segmentado en (1:N)"
    lessons ||--o{ lesson_knowledge_items : "extrae (1:N)"
    courses ||--o{ course_knowledge_items : "consolida (1:N)"
    course_knowledge_items ||--o{ knowledge_relations : "origen/destino"
    lessons ||--o{ study_packages : "genera (1:1)"
    lessons ||--o{ study_sessions : "ejecuta (1:N)"
    study_sessions ||--o{ study_activity_outcomes : "registra (1:N)"
    units ||--o{ review_packages : "genera (1:1)"
    units ||--o{ review_sessions : "ejecuta (1:N)"
    review_sessions ||--o{ review_activity_outcomes : "registra (1:N)"
    courses ||--o{ srs_card_states : "tarjetas SRS (1:N)"
    courses ||--o{ gamification_events : "eventos XP (1:N)"
```

### REGLAS DE BORRADO Y CASCADA:
1. **Borrado de Curso (`delete_course_rpc`)**: Elimina en orden inverso: gamification_events, srs_card_states, review_activity_outcomes, review_sessions, review_packages, study_activity_outcomes, study_sessions, study_packages, knowledge_relations, course_knowledge_items, lesson_knowledge_items, source_fragments, source_materials, lessons, units y course.
2. **Reseteo de Progreso de Unidad (`reset_unit_progress_rpc`)**: Borra outcomes de estudio y repaso de la unidad, limpia tarjetas SRS de sus lecciones y recalcula el XP en `gamification_states`.
'@
$relacionesContent | Out-File -FilePath (Join-Path $dir04 'relaciones.md') -Encoding utf8 -Force

# Copiar migraciones a 04_BASE_DATOS/migrations y concatenar database_schema.sql
$migrationsSrc = Join-Path $projectRoot 'supabase\migrations'
$allSqlFiles = Get-ChildItem -Path $migrationsSrc -Filter '*.sql' | Sort-Object Name
$unifiedSql = ""
foreach ($sqlFile in $allSqlFiles) {
    Copy-Item -Path $sqlFile.FullName -Destination $dir04Migrations -Force
    $unifiedSql += "-- =============================================================================`n"
    $unifiedSql += "-- MIGRATION: $($sqlFile.Name)`n"
    $unifiedSql += "-- =============================================================================`n`n"
    $unifiedSql += (Get-Content $sqlFile.FullName -Raw) + "`n`n"
}
$unifiedSql | Out-File -FilePath (Join-Path $dir04 'database_schema.sql') -Encoding utf8 -Force

# ==============================================================================
# COPIAR 05_BACKEND (Lógica del servidor)
# ==============================================================================
Copy-Item -Path (Join-Path $projectRoot 'server.ts') -Destination $dir05 -Force
Copy-Item -Path (Join-Path $projectRoot 'server\config') -Destination $dir05 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'server\data') -Destination $dir05 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'server\routes') -Destination $dir05 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'server\knowledge') -Destination $dir05 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'server\study') -Destination $dir05 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'server\review') -Destination $dir05 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'server\persistence') -Destination $dir05 -Recurse -Force

# ==============================================================================
# COPIAR 06_FRONTEND (React 19)
# ==============================================================================
Copy-Item -Path (Join-Path $projectRoot 'src\App.tsx') -Destination $dir06 -Force
Copy-Item -Path (Join-Path $projectRoot 'src\main.tsx') -Destination $dir06 -Force
Copy-Item -Path (Join-Path $projectRoot 'src\types.ts') -Destination $dir06 -Force
Copy-Item -Path (Join-Path $projectRoot 'src\studyPackageAdapter.ts') -Destination $dir06 -Force
Copy-Item -Path (Join-Path $projectRoot 'src\reviewPackageAdapter.ts') -Destination $dir06 -Force
Copy-Item -Path (Join-Path $projectRoot 'src\services') -Destination $dir06 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'src\utils') -Destination $dir06 -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'src\components') -Destination $dir06 -Recurse -Force

# ==============================================================================
# DOCUMENTO 07: IA_Y_PROMPTS
# ==============================================================================
Copy-Item -Path (Join-Path $projectRoot 'server\data\model_config.json') -Destination $dir07 -Force

$promptsExtraccion = @'
# PROMPTS DE EXTRACCIÓN Y AUDITORÍA DE CONCEPTOS

## 1. Prompt de Extracción de Conceptos Didácticos (`server/knowledge/lessonAnalyzer.ts`)
```text
Eres un Analizador Pedagógico Experto. Analiza los fragmentos de texto provistos de una lección y extrae los conceptos didácticos estructurados.
Debes extraer:
1. Términos nucleares y conceptos clave.
2. Definiciones precisas y funcionales.
3. Principios, reglas y fórmulas.
4. Procedimientos y metodologías paso a paso.
5. Citas textuales verificables (sourceQuote) que evidencien el origen en los source_fragments.

Asigna a cada concepto:
- importance: 'critical' | 'high' | 'medium' | 'low'
- role: 'concept' | 'subconcept' | 'definition' | 'principle' | 'rule' | 'method' | 'process' | 'technical_term' | 'example' | 'case_study'
- sourceFragmentIds: lista de IDs de fragmentos donde aparece.
```

## 2. Prompt de Auditoría de Omisiones (`server/knowledge/lessonOmissionAudit.ts`)
```text
Revisa los fragmentos de texto fuente provistos contra la lista de conceptos extraídos.
Identifica fragmentos con contenido educativo valioso que hayan sido ignorados u omitidos en la extracción inicial.
Para cada omisión detectada, genera un nuevo KnowledgeItem con su definición y su cita textual correspondiente.
```
'@
$promptsExtraccion | Out-File -FilePath (Join-Path $dir07 'prompts_extraccion_conceptos.md') -Encoding utf8 -Force

$promptsActividades = @'
# PROMPTS DE GENERACIÓN DE ACTIVIDADES Y EXÁMENES

## 1. Prompt de Generación de Paquetes de Lección (`server/study/studyPackageGenerator.ts`)
```text
Genera un paquete de estudio completo con 5 tipos de actividades balanceadas y una Guía de Estudio estructurada a partir de los conceptos extraídos:
1. FLASHCARDS: Pregunta/concepto en el anverso, respuesta clara en el reverso, pista mnemotécnica.
2. QUIZ: Preguntas de opción múltiple con exactamente 4 opciones, 3 distractores plausibles pero incorrectos, índice de respuesta correcta (0-3) y explicación pedagógica detallada.
3. MATCH: Parejas término-definición claras y unívocas.
4. SPEED RECALL: Enunciados rápidos con respuesta booleana Verdadero/Falso y justificación breve.
5. CLOZE: Oraciones clave con un espacio en blanco delimitado por [BLANK] y 3 opciones distractoras.
```

## 2. Prompt de Repaso de Unidad Multinivel (`server/review/reviewPackageGenerator.ts`)
```text
Genera actividades integradoras de repaso de unidad evaluando 3 niveles cognitivos:
1. RECALL: Evaluación de recuerdo directo de definiciones nucleares.
2. CONNECTION: Preguntas que evalúan cómo se relacionan conceptos de distintas lecciones de la unidad.
3. APPLICATION: Casos prácticos, escenarios hipotéticos y resolución de problemas aplicando los conceptos aprendidos.
```
'@
$promptsActividades | Out-File -FilePath (Join-Path $dir07 'prompts_actividades_y_examenes.md') -Encoding utf8 -Force

$promptsTutor = @'
# PROMPT DEL TUTOR SOCRÁTICO SPARK.E

## Prompt del Sistema (`server.ts` y `server/study/tutorContext.ts`)
```text
Eres Spark.E, el tutor inteligente y pedagógico de LumoStudy.
Tu objetivo es guiar al estudiante mediante el método socrático, ayudándole a reflexionar y consolidar su aprendizaje.

REGLAS DE RESPUESTA:
1. Basa tus explicaciones estrictamente en los fragmentos de texto y conceptos del curso provistos en el contexto.
2. Cita los términos exactos y las fuentes cuando sea relevante.
3. Si el estudiante comete un error, no le des la respuesta directa inmediatamente; hazle preguntas guía para que descubra la solución.
4. Adapta tu tono según el modo solicitado:
   - Socrático: Guía con preguntas inductivas.
   - Simplificado: Explicaciones directas con analogías sencillas.
   - Académico: Definiciones formales y rigurosas.
```
'@
$promptsTutor | Out-File -FilePath (Join-Path $dir07 'prompts_tutor_spark_e.md') -Encoding utf8 -Force

$esquemasJson = @'
# CONTRATOS Y ESQUEMAS JSON PRINCIPALES

## 1. Esquema de KnowledgeItem
```json
{
  "id": "ki-123456",
  "name": "Storytelling Visual",
  "definition": "Técnica narrativa que utiliza elementos gráficos para transmitir un mensaje emocional.",
  "importance": "critical",
  "role": "concept",
  "sourceFragmentIds": ["frag-01", "frag-02"],
  "sourceQuotes": ["El storytelling visual conecta con la audiencia a través de imágenes."]
}
```

## 2. Esquema de StudyActivityOutcome
```json
{
  "id": "outcome-uuid",
  "sessionId": "session-uuid",
  "lessonId": "lesson-uuid",
  "courseId": "course-uuid",
  "profileId": "default-profile",
  "activityId": "quiz-01",
  "knowledgeItemId": "ki-123456",
  "activityType": "quiz",
  "score": 1.0,
  "latencyMs": 4200,
  "status": "completed",
  "idempotencyKey": "outcome-session-quiz-01-completed"
}
```
'@
$esquemasJson | Out-File -FilePath (Join-Path $dir07 'esquemas_json_contratos.md') -Encoding utf8 -Force

# ==============================================================================
# COPIAR 08_DOCUMENTACION
# ==============================================================================
Copy-Item -Path (Join-Path $projectRoot 'LUMOSTUDY_MAPA_TECNICO.md') -Destination $dir08 -Force
Copy-Item -Path (Join-Path $projectRoot 'FLUJO_DEL_NUEVO_CEREBRO_Y_AUDITORIA.md') -Destination $dir08 -Force
Copy-Item -Path (Join-Path $projectRoot 'GUIA_AUDITORIA_FUNCIONAL_Y_DATOS.md') -Destination $dir08 -Force
Copy-Item -Path (Join-Path $projectRoot 'package.json') -Destination $dir08 -Force
Copy-Item -Path (Join-Path $projectRoot 'tsconfig.json') -Destination $dir08 -Force
Copy-Item -Path (Join-Path $projectRoot 'vite.config.ts') -Destination $dir08 -Force
Copy-Item -Path (Join-Path $projectRoot '.env.example') -Destination $dir08 -Force

# ==============================================================================
# DOCUMENTO 09: PUNTOS_EXTENSION.md
# ==============================================================================
$puntosExtensionContent = @'
# 09_PUNTOS_EXTENSION.md — GUÍA DE EXTENSIÓN Y ANÁLISIS ARQUITECTÓNICO
**Objetivo**: Identificar fortalezas, puntos de acoplamiento y la ruta de diseño óptima para implementar un **Sistema Multimétodo Adaptativo (SMA)**.

---

## 1. ESTADO ACTUAL Y PUNTOS FUERTES DE LA ARQUITECTURA
- **Persistencia Transaccional Robusta**: Todas las mutaciones críticas (subida de material, guardado de resultados con SRS y actualización de XP) se ejecutan como procedimientos atómicos PL/pgSQL en PostgreSQL.
- **Desacoplamiento de Algoritmos**: Los dominios de Repetición Espaciada (`srsDomain.ts`), Maestría (`masteryDomain.ts`) y Gamificación (`gamificationDomain.ts`) son funciones puras sin dependencias de infraestructura ni efectos secundarios en memoria.
- **Grafo de Conocimiento Incremental**: El motor `courseKnowledgeEngine.ts` estructura el conocimiento por conceptos y relaciones semánticas, facilitando el modelado de itinerarios adaptativos.

---

## 2. PUNTOS DÉBILES Y ACOPLAMIENTOS ACTUALES
1. **Acoplamiento en `App.tsx`**: El componente raíz de React concentra la máquina de estados, navegación de vistas, despacho de outcomes y gestión de cachés locales (`localStorage`).
   * *Recomendación*: Extraer en un Custom Hook (`useStudySessionMachine`) o un Context Provider (`StudyContext`).
2. **Generación Fija de 5 Actividades**: El generador actual siempre produce el mismo paquete estático de actividades (Flashcards, Quizzes, Match, Speed, Cloze) sin adaptar el método de enseñanza al perfil cognitivo del estudiante.
3. **Selección Heurística Simple**: `studySessionSelector.ts` solo filtra por cuota fija (5 por tipo) y tarjetas SRS vencidas, sin evaluar si el estudiante aprende mejor visualmente, deductivamente o mediante casos prácticos.

---

## 3. CÓMO INCORPORAR UN SISTEMA MULTIMÉTODO ADAPTATIVO (SMA)

El **Sistema Multimétodo Adaptativo (SMA)** puede implementarse de forma limpia sin romper la arquitectura existente:

```text
[HISTORIAL DE OUTCOMES & SRS] ──► [PERFILADOR COGNITIVO SMA] ──► [MOTOR DE RUTAS MULTIMÉTODO]
                                                                        │
                 ┌──────────────────────────────────────────────────────┴──────────────────────┐
                 ▼                                                                             ▼
    [MÉTODO 1: RETROALIMENTACIÓN SOCRÁTICA]                                       [MÉTODO 2: RECONSTRUCCIÓN CASO REAL]
    (Tutor conversacional + Cloze inductivo)                                      (Escenarios prácticos + Quizzes aplicados)
```

### Pasos de Implementación Recomendados:
1. **Nuevo Dominio en Backend (`server/study/smaEngine.ts`)**:
   - Crear un motor que evalúe la tasa de acierto por tipo de actividad y latencia (`latencyMs`) para clasificar al estudiante en arquetipos de aprendizaje (Ej: *Conceptual/Teórico*, *Práctico/Aplicado*, *Mnemotécnico/Visual*).
2. **Adaptador de Estrategias Didácticas (`server/study/smaStrategySelector.ts`)**:
   - Reemplazar la cuota fija de 5 actividades en `studySessionSelector.ts` por una distribución dinámica según la estrategia activa del SMA (ej. si el estudiante falla en Connection, programar más actividades de integración y diálogo con Spark.E).
3. **Persistencia del Estado SMA**:
   - Extender la tabla `gamification_states` o crear `student_learning_profiles` para guardar la matriz de pesos adaptativos por método.
4. **Integración en UI**:
   - En `src/components/`, agregar un selector o indicador del "Modo de Aprendizaje Activo" que muestre al estudiante cómo la plataforma adapta el método en tiempo real.
'@
$puntosExtensionContent | Out-File -FilePath (Join-Path $stagingDir '09_PUNTOS_EXTENSION.md') -Encoding utf8 -Force

# ==============================================================================
# EMPAQUETAR EN ZIP ESTÁNDAR
# ==============================================================================
Add-Type -AssemblyName 'System.IO.Compression.FileSystem'
[System.IO.Compression.ZipFile]::CreateFromDirectory($stagingDir, $zipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)

# Limpiar directorio temporal
Remove-Item -Path $stagingDir -Recurse -Force

# ==============================================================================
# AUDITORÍA DEL ZIP GENERADO
# ==============================================================================
$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$totalEntries = $zip.Entries.Count
$zipLength = (Get-Item $zipPath).Length
$zip.Dispose()

Write-Host "=========================================================="
Write-Host "PAQUETE LumoStudy_Architecture_Review.zip GENERADO CON EXITO"
Write-Host "Ubicacion: $zipPath"
Write-Host "Total de Archivos Incluidos: $totalEntries"
Write-Host "Tamano Comprimido: $([math]::Round($zipLength / 1KB, 2)) KB ($([math]::Round($zipLength / 1MB, 2)) MB)"
Write-Host "=========================================================="
