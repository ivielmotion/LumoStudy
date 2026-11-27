# PROPUESTA DE MEJORAS PEDAGÓGICAS Y FUNCIONALES — LUMOSTUDY
## Documento de Análisis y Evaluación de Viabilidad para CODEX

> **Fecha:** 23 de Agosto de 2026  
> **Destinatario del Análisis:** Codex (Agente Programador / Auditor Técnico)  
> **Objetivo:** Analizar las propuestas de optimización pedagógica derivadas de la auditoría de Claudia, contrastarlas con el código fuente real actual de LumoStudy y determinar la viabilidad técnica, el esfuerzo requerido y el impacto/beneficios de su implementación.

---

## 1. Contexto General y Situación Actual de LumoStudy

La propuesta de auditoría pedagógica (los 7 puntos críticos) plantea que LumoStudy debe garantizar que un estudiante no solo responda actividades de memoria a corto plazo, sino que aprenda, aplique y retenga el conocimiento a largo plazo.

### Estado Técnico Actual del Sistema:
En etapas recientes se han consolidado componentes clave en el backend y frontend:
1. **Persistencia Única y Atómica en Supabase:** Transacciones seguras (`submit_study_activity_outcome_atomic_rpc`), eliminación de duplicados por idempotencia y coherencia relacional.
2. **Cerebro Pedagógico NotebookLM (`studyLearningDesign.ts`):** Clasificación de conocimientos en `essential`, `component` y `support`, asignación de grupos conceptuales y auditoría de omisiones.
3. **Motor de Repetición Espaciada (`srsDomain.ts`):** Niveles 0 a 5, intervalos de consolidación hasta 60 días, y penalizaciones por respuestas parciales o abandonadas.
4. **Repaso de Unidad Multinivel (`unitMasteryDomain.ts`):** Evaluación separada por niveles cognitivos (**Recall → Connection → Application**) con umbrales del 70% y cobertura total de ítems críticos.
5. **Contexto de Tutoría Socrática (`tutorContext.ts`):** Envío de snapshots de dominio, temas no cubiertos y fuentes directas a Spark.E.

---

## 2. Los 7 Puntos Críticos: Propuesta, Estado Actual y Beneficios para Evaluación de Codex

A continuación se detalla cada punto para que Codex revise el código correspondiente, valide su viabilidad técnica y emita recomendaciones de diseño.

---

### PUNTO 1 — Definición Real de "Aprendido" (Mastery Holístico)

#### A. Propuesta
Evitar que un concepto se considere "dominado" únicamente por el promedio aritmético de aciertos recientes. Se propone que el estatus de **Dominado** exija:
1. **Recuerdo Activo (Recall)**
2. **Comprensión y Conexión (Connection)**
3. **Aplicación Práctica (Application)**
4. **Retención en el Tiempo (SRS / Estabilidad)**

#### B. Dónde buscar en el código actual
* `server/study/masteryDomain.ts` (función `projectPracticeToMastery` y `aggregatePracticeByHierarchy`).
* `server/review/unitMasteryDomain.ts` (función `calculateUnitMasterySummary`).
* `server/study/courseLearningState.ts`.

#### C. Beneficios esperados
* **Pedagógico:** Elimina el falso dominio por reconocimiento pasivo o memorización momentánea.
* **Producto:** El estudiante percibe un progreso genuino y confía en los diagnósticos de la plataforma.

#### D. Tarea para Codex
* Evaluar cómo enriquecer `KnowledgeMasterySnapshot` en `masteryDomain.ts` para que incorpore el nivel SRS o la retención temporal sin generar sobrecarga en la base de datos.

---

### PUNTO 2 — Diferenciar "Estoy Aprendiendo" de "Estoy Demostrando que Sé"

#### A. Propuesta
Separar claramente las instancias asistidas (fase formativa: flashcards, pistas, lectura socrática, feedback inmediato) de las instancias no asistidas (fase evaluativa: recuperación activa, quizzes de comprobación sin pistas, retos cronometrados).
* Las flashcards y vistas guiadas no deberían ponderar el 100% del dominio como si fuesen un examen formal.

#### B. Dónde buscar en el código actual
* `src/components/FlashcardsView.tsx` (función `handleRateCard`).
* `src/components/QuizView.tsx` (función `handleSubmitAnswer`).
* `src/App.tsx` (función `handleStudyActivityResult`).
* `server/study/masteryDomain.ts`.

#### C. Beneficios esperados
* **Pedagógico:** Fomenta la exploración sin miedo a penalizaciones en la fase de estudio, y garantiza rigor en la fase de evaluación.
* **Producto:** Métricas de aprendizaje mucho más limpias y realistas en la pestaña de analíticas.

#### D. Tarea para Codex
* Determinar si es viable agregar un campo `mode: 'learning' | 'assessment'` o ponderar el peso (`weight`) de los outcomes según el tipo de actividad (`kind`) en `masteryDomain.ts`.

---

### PUNTO 3 — Adaptar "Cómo" Estudiar (Tratamiento Pedagógico Específico)

#### A. Propuesta
Hacer que el motor adaptativo no solo decida *qué concepto* estudiar por prioridad de ID, sino *qué receta pedagógica* necesita:
* **Concepto Nuevo:** Introducción → Explicación → Ejemplo → Práctica guiada.
* **Concepto Olvidado (SRS vencido):** Recuperación activa directa.
* **Concepto con Errores de Aplicación:** Ejercicio de aplicación o caso práctico.
* **Concepto Fallado Repetidamente:** Reenseñanza socrática antes de volver a evaluar.

#### B. Dónde buscar en el código actual
* `server/study/studySessionSelector.ts` (función `selectStudySessionActivities`).
* `server/study/learningDesignScope.ts` y `server/study/studyLearningDesign.ts`.
* `server/routes/courseRoutes.ts` (ruta `/lessons/:lessonId/study-session`).

#### C. Beneficios esperados
* **Pedagógico:** Aprendizaje personalizado real, adaptado a la dificultad cognitiva específica del alumno.
* **Producto:** Sesiones de estudio dinámicas y menos monótonas que la simple entrega fija de 5 actividades por tipo.

#### D. Tarea para Codex
* Analizar cómo conectar los estados de error históricos y el resumen SRS directamente dentro de `selectStudySessionActivities` para ajustar las cuotas y tipos de actividades seleccionadas.

---

### PUNTO 4 — Control de Calidad Pedagógica de Actividades Generadas por IA

#### A. Propuesta
Asegurar que las actividades generadas cumplan criterios pedagógicos de alta calidad y no solo validación estructural JSON:
1. **Quizzes:** Distractores plausibles, una sola respuesta indiscutible, ausencia de pistas accidentales en la redacción.
2. **Cloze / Match:** Que exijan comprensión real y no deducción gramatical o emparejamiento obvio.
3. **Fidelidad:** Citas textuales verificables contra el material original (`sourceQuote`).

#### B. Dónde buscar en el código actual
* `server/study/studyPackageValidation.ts` (funciones `validateStudyPackageAIResponse`, `validateActivityPedagogicalRules`).
* `server/study/studyPackageGenerator.ts` (prompts y esquemas de respuesta).
* `server/knowledge/lessonOmissionAudit.ts`.

#### C. Beneficios esperados
* **Pedagógico:** Evita frustración por preguntas ambiguas, mal formuladas o triviales.
* **Producto:** Percepción de calidad profesional de nivel universitario en los materiales generados.

#### D. Tarea para Codex
* Verificar los prompts del generador y proponer reglas de validación semántica rápida o heurísticas adicionales en `studyPackageValidation.ts`.

---

### PUNTO 5 — Cerrar el Ciclo del Error (Intervención y Recomprobación)

#### A. Propuesta
Cuando un alumno falla un concepto:
1. Identificar el concepto curricular subyacente.
2. Intervenir pedagógicamente (explicación directa, analogía o activación contextual de Spark.E).
3. Ofrecer una actividad de rescate / recomprobación antes de cerrar la sesión.

#### B. Dónde buscar en el código actual
* `src/components/QuizView.tsx` y `src/components/ArcadeView.tsx`.
* `src/components/TutorChatView.tsx`.
* `server/study/tutorContext.ts`.

#### C. Beneficios esperados
* **Pedagógico:** El error se convierte en una oportunidad de aprendizaje inmediata en lugar de una simple penalización de puntaje.
* **Producto:** Integración natural y protagonista de Spark.E como tutor proactivo en el flujo diario.

#### D. Tarea para Codex
* Evaluar el diseño de un componente o disparador en frontend que invoque la API de tutor (`sendTutorChatMessage` / `tutorContext`) tras $N$ fallos consecutivos de un mismo concepto.

---

### PUNTO 6 — Coordinación Armónica: Dominio (Mastery) + Adaptativo + SRS

#### A. Propuesta
Mantener la estricta separación de responsabilidades:
* **Mastery:** Diagnostica qué sabe y qué no sabe el alumno.
* **SRS:** Gestiona el calendario de repaso espaciado para combatir la curva del olvido.
* **Motor Adaptativo:** Decide qué actividad y qué formato pedagógico entregar en la sesión actual.

#### B. Dónde buscar en el código actual
* `server/study/masteryDomain.ts`.
* `server/study/srsDomain.ts`.
* `server/study/studySessionSelector.ts`.
* `server/persistence/supabaseCourseWriteRepository.ts` (métodos atómicos).

#### C. Beneficios esperados
* **Arquitectura:** Código desacoplado, modular, testeable con funciones puras e inmutables.
* **Mantenibilidad:** Facilidad para calibrar algoritmos de SRS sin romper la lógica de dominio.

#### D. Tarea para Codex
* Validar que los datos de entrada y salida entre estos tres dominios fluyan de manera determinista y documentar el grafo de dependencias.

---

### PUNTO 7 — Limpieza de Mocks, Demos y Código Legacy

#### A. Propuesta
Eliminar generadores locales de prueba, datos falsos residuales y fallbacks obsoletos en el frontend y backend para asegurar que la aplicación dependa 100% de los datos reales de Supabase.

#### B. Dónde buscar en el código actual
* `src/App.tsx` (ej. generador local de respaldo en `mapLessonToProcessedDocument`).
* Scripts de prueba antiguos en `server/scripts/`.

#### C. Beneficios esperados
* **Robustez:** Evita inconsistencias donde un error de red cargue contenido inventado.
* **Claridad:** Reducción del tamaño del código y eliminación de deuda técnica.

#### D. Tarea para Codex
* Identificar funciones sin referencias (`dead code`), asegurar mensajes de error transparentes al usuario cuando falle la conexión y certificar la limpieza.

---

## 3. Matriz de Priorización Sugerida para el Plan de Acción

| Nivel | Ítems | Justificación |
|---|---|---|
| **P0 (Bloqueantes / Calidad Base)** | Punto 7 (Limpieza de fallbacks) y Punto 4 (Calidad en prompts de IA) | Garantiza estabilidad, fidelidad del material y confianza en los datos. |
| **P1 (Alto Impacto Pedagógico)** | Punto 5 (Ciclo del error con Spark.E) y Punto 2 (Separar práctica de evaluación) | Transforma la experiencia del estudiante de un test estático a un aprendizaje asistido. |
| **P2 (Optimización del Motor)** | Punto 3 (Adaptación de recetas pedagógicas) y Punto 1 (Mastery holístico con SRS) | Eleva la inteligencia adaptativa del selector y la precisión del dominio. |
| **P3 (Consolidación Arquitectural)**| Punto 6 (Alineación final de contratos de dominio) | Mantiene el código desacoplado y optimiza consultas en Supabase. |

---

## 4. Instrucciones para la Revisión de Codex

1. **Revisión estática y dinámica del código:** Contrastar cada uno de los 7 puntos con los archivos señalados.
2. **Validar viabilidad técnica:** Confirmar qué partes ya están construidas, cuáles requieren ajustes menores y cuáles necesitan nuevas funciones de dominio.
3. **Respetar la arquitectura existente:** No crear sistemas paralelos; extender los dominios ya aprobados (`masteryDomain`, `srsDomain`, `unitMasteryDomain`, `studySessionSelector`, `tutorContext`).
4. **Emitir informe técnico final:** Indicar veredicto por punto, archivos a intervenir, riesgos de regresión y estrategia de pruebas.
