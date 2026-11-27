# Auditoría Estructural, Diagnóstico de Sobrecarga y Plan de Fragmentación Modular
**Proyecto:** LumoStudy (Laboratorio de Aprendizaje Activo Gamificado)  
**Fecha:** 24 de Agosto de 2026  
**Estado:** Análisis & Propuesta Arquitectónica (Sin cambios destructivos)

---

## 1. Resumen Ejecutivo y Diagnóstico

El desarrollo de LumoStudy ha alcanzado un nivel de madurez funcional sobresaliente (jerarquías multinivel, motor de SRS, gamificación, adaptación de paquetes de estudio y soporte de LLM). Sin embargo, el rápido crecimiento ha generado una **alta concentración de responsabilidades en archivos monolíticos**.

Actualmente, varios archivos clave superan las **1,000 y hasta casi 2,000 líneas de código**, acumulando lógica de negocio, manejo de estado, consultas a base de datos, maquetación visual y código legacy en un solo lugar.

### Tabla de Archivos Críticos Sobrecargados

| Archivo | Líneas | Tamaño | Responsabilidades Actuales Mezcladas |
| :--- | :---: | :---: | :--- |
| **`src/App.tsx`** | **1,895** | 77.6 KB | Orquestación de vistas + Estado global masivo + Fetching de API + Mapeo de datos simulados + 8 modales inline + Timers de sincronización. |
| **`server/persistence/supabaseCourseWriteRepository.ts`** | **1,348** | 49.0 KB | 6 dominios de persistencia en una sola clase (Cursos, Unidades, Lecciones, Paquetes de Estudio, Sesiones, Revisiones SRS). |
| **`server/routes/courseRoutes.ts`** | **1,335** | 49.4 KB | CRUD de Cursos/Unidades/Lecciones + Subida de PDFs/TXTs + Generación de paquetes + Sesiones de estudio + SRS + Reset de progreso. |
| **`server.ts`** | **977** | 41.7 KB | Servidor Express + Vite Dev + Procesador de documentos legacy + Traductor de expresiones regulares + Chat del Tutor Spark.E. |
| **`src/types.ts`** | **884** | 23.8 KB | Interfaces de frontend, backend, gamificación, adaptadores, SRS y jerarquías combinadas en un solo archivo. |
| **`server/knowledge/courseKnowledgeEngine.ts`** | **808** | 29.9 KB | Motor de extracción, consolidación, auditoría de omisiones y relaciones conceptuales del curso. |
| **`server/study/studyPackageGenerator.ts`** | **805** | 34.8 KB | Generación de Flashcards, Quizzes, Matches, Speed, Cloze y diseño instruccional. |
| **`src/components/HierarchyTreeView.tsx`** | **745** | 37.7 KB | Árbol jerárquico + 6 modales de creación/edición embebidos + Estados de carga independientes. |

---

## 2. Inconvenientes y Riesgos de la Estructura Actual

Tener archivos con más de 1,000 líneas no es solo una cuestión estética; impacta directamente en el rendimiento y la estabilidad:

1. **Riesgo Crítico de Regresión:** Modificar una línea en `App.tsx` para agregar una vista (como el *Examen de Maestría*) puede romper accidentalmente el estado de los repasos SRS, el temporizador de gamificación o la selección de lecciones.
2. **Re-renderizados Innecesarios en React:** `App.tsx` contiene decenas de `useState`. Cualquier cambio menor (ej. marcar una respuesta o abrir un modal) dispara re-evaluaciones completas del árbol de componentes, ralentizando la interfaz.
3. **Pérdida de la Velocidad de Desarrollo (HMR Lento):** Vite debe recompilar y actualizar módulos gigantescos, lo que incrementa el tiempo de respuesta en caliente.
4. **Dificultad Extrema para Testeo Automatizado:** Una clase como `SupabaseCourseWriteRepository` con 1,348 líneas es casi imposible de probar unitariamente de manera aislada sin levantar toda la base de datos.
5. **Violación del Principio de Responsabilidad Única (SRP):** Un único archivo no debe gestionar simultáneamente UI, lógica de negocio y llamadas de red.

---

## 3. Inventario de Código Redundante / Legacy Identificado

Antes de eliminar cualquier código, se ha realizado este análisis de viabilidad:

### A. Rutas y Funciones Legacy en `server.ts`
* **`POST /api/documents/process` (Líneas 242–450):** 
  * *Diagnóstico:* Procesador de un solo archivo plano previo al sistema jerárquico de Cursos -> Unidades -> Lecciones.
  * *Fallback Generador en Memoria (Líneas 450–660):* Contiene preguntas y tarjetas hardcodeadas de publicidad.
  * *Acción Segura:* Extraer a `server/legacy/legacyDocumentProcessor.ts` o deprecarlo de forma segura si el frontend ya usa exclusivamente `/lessons/:lessonId/materials`.

### B. Mapeo Duplicado en `src/App.tsx`
* **`mapLessonToProcessedDocument` (Líneas 83–211):**
  * *Diagnóstico:* Generador manual de Flashcards y Quizzes inventados con `Math.random()` dentro del frontend para casos donde no hay paquete de estudio generado.
  * *Acción Segura:* Mover esta lógica a `src/utils/lessonFallbackAdapter.ts` para liberar 130 líneas de `App.tsx`.

### C. Traductor Regex en `server.ts`
* **`translateTextToSpanish` (Líneas 166–217):**
  * *Diagnóstico:* Lista de 35 `replace()` con expresiones regulares para traducir muletillas en inglés.
  * *Acción Segura:* Mover a `server/utils/textTranslation.ts`.

---

## 4. Plan de Fragmentación Modular (Paso a Paso Sin Romper Nada)

La refactorización debe seguir una estrategia de **"Extracción Quirúrgica"**, asegurando que todas las firmas de funciones, contratos de API y tipos se mantengan 100% idénticos.

```
ESTADO ACTUAL (Monolitos >1000 líneas)            ESTADO OBJETIVO (Módulos de 150-300 líneas)
┌──────────────────────────────────────┐          ┌──────────────────────────────────────┐
│ App.tsx (1,895 líneas)               │  ───►    │ App.tsx (< 200 líneas - Orquestador) │
│ • Estados globales                   │          │ ├── hooks/useStudyState.ts           │
│ • Fetching API                       │          │ ├── hooks/useCourseHierarchy.ts      │
│ • Modales inline                     │          │ ├── components/modals/ (8 modales)   │
│ • Renderizado masivo                 │          │ └── utils/lessonFallbackAdapter.ts   │
└──────────────────────────────────────┘          └──────────────────────────────────────┘
┌──────────────────────────────────────┐          ┌──────────────────────────────────────┐
│ courseRoutes.ts (1,335 líneas)       │  ───►    │ routes/courseRoutes.ts (Router Hub)  │
│ • Cursos, Unidades, Lecciones        │          │ ├── routes/hierarchyRoutes.ts        │
│ • Materiales y subida                │          │ ├── routes/studyPackageRoutes.ts     │
│ • Paquetes y Sesiones                │          │ └── routes/learningStateRoutes.ts    │
└──────────────────────────────────────┘          └──────────────────────────────────────┘
┌──────────────────────────────────────┐          ┌──────────────────────────────────────┐
│ supabaseCourseWriteRepository.ts     │  ───►    │ persistence/                         │
│ (1,348 líneas)                       │          │ ├── SupabaseHierarchyWriter.ts       │
│ • Todo en una sola clase             │          │ ├── SupabaseStudyPackageWriter.ts    │
│                                      │          │ └── SupabaseReviewSRSWriter.ts       │
└──────────────────────────────────────┘          └──────────────────────────────────────┘
```

---

### Fase 1: Descompresión del Frontend (`src/App.tsx`)

1. **Extracción de Custom Hooks de Estado y Lógica:**
   * `src/hooks/useCourseHierarchy.ts` (~200 líneas): Manejo de cursos, unidad activa, lección seleccionada y carga de árbol.
   * `src/hooks/useStudySessionState.ts` (~180 líneas): Carga del paquete de estudio, envío de respuestas (`submitStudyActivityOutcome`) y cálculo de progreso.
   * `src/hooks/useGamificationSync.ts` (~100 líneas): Puntaje, rachas, nivel y eventos de audio.
2. **Extracción de Modales:**
   * Mover los modales inline de `App.tsx` y `HierarchyTreeView.tsx` a `src/components/modals/`:
     * `CreateCourseModal.tsx` (~80 líneas)
     * `CreateUnitModal.tsx` (~80 líneas)
     * `CreateLessonModal.tsx` (~80 líneas)
     * `UploadMaterialModal.tsx` (~110 líneas)
     * `ConfirmDeleteModal.tsx` (~60 líneas)
3. **Resultado:** `App.tsx` pasa de **1,895 líneas a ~220 líneas limpias**, actuando únicamente como despachador visual de rutas y contenedor de layout.

---

### Fase 2: Descomposición de Rutas del Backend (`server/routes/`)

Dividir `courseRoutes.ts` en sub-enrutadores temáticos que se importan en un índice:

1. `server/routes/hierarchyRoutes.ts` (~250 líneas): CRUD de Cursos, Unidades y Lecciones.
2. `server/routes/materialRoutes.ts` (~220 líneas): Carga, parseo de PDF/TXT y extracción de texto de materiales.
3. `server/routes/studyPackageRoutes.ts` (~280 líneas): Generación de paquetes, consulta de sesión y entrega de actividades.
4. `server/routes/learningStateRoutes.ts` (~200 líneas): Estado de aprendizaje del curso, reportes SRS y reseteo de progreso.
5. **Resultado:** `courseRoutes.ts` se convierte en un agregador de menos de 40 líneas.

---

### Fase 3: Modularización de Persistencia Supabase

Dividir `supabaseCourseWriteRepository.ts` mediante composición:

1. `server/persistence/writers/SupabaseHierarchyWriter.ts` (~300 líneas): Mutaciones de jerarquía.
2. `server/persistence/writers/SupabaseStudyWriter.ts` (~350 líneas): Guardado de paquetes, sesiones y resultados atómicos.
3. `server/persistence/writers/SupabaseReviewWriter.ts` (~300 líneas): Guardado de sesiones de revisión y cálculo SRS.
4. La clase principal `SupabaseCourseWriteRepository` simplemente delega a estas tres sub-clases sin cambiar su interfaz pública `ICourseWriteRepository`.

---

### Fase 4: Limpieza de `server.ts`

1. Extraer el chat de IA a `server/routes/tutorRoutes.ts` (~250 líneas).
2. Extraer funciones de utilidad a `server/utils/`.
3. **Resultado:** `server.ts` queda con menos de **120 líneas**, enfocado exclusivamente en inicializar middlewares, registrar routers y levantar el puerto de Vite/Express.

---

## 5. Integración Limpia del Nuevo "Sistema de Examen de Maestría"

Gracias a la modularización, el nuevo sistema de evaluación cognitiva de alto nivel no tocará ningún archivo sobrecargado:

```text
server/
 └── mastery/
      ├── masteryGenerator.ts       (~200 líneas: Genera las 'Big Stories' y distractores finos)
      ├── masteryEvaluator.ts       (~180 líneas: Ejecuta LLM-as-a-Judge con el prompt de rigor)
      └── masteryRoutes.ts          (~120 líneas: Endpoints POST /mastery/generate y /evaluate)

src/
 ├── components/
 │    └── mastery/
 │         ├── MasteryExamView.tsx   (~200 líneas: Vista principal sin distracciones)
 │         ├── BigStoryCard.tsx      (~80 líneas: Presentación inmersiva del caso)
 │         ├── DefenseInput.tsx      (~90 líneas: Editor obligatorio para justificación)
 │         └── ImpactFeedback.tsx    (~100 líneas: Revelación cualitativa del LLM)
 └── types/
      └── masteryTypes.ts           (~60 líneas: Tipos específicos del examen cognitivo)
```

---

## 6. Matriz de Garantía de No-Regresión

Para asegurar que **ninguna funcionalidad se rompa** durante la fragmentación:

1. **Mantenimiento Estricto de Contratos:** Ningún nombre de endpoint (`/api/...`), ningún campo de respuesta JSON y ninguna firma de método en `types.ts` debe ser alterado.
2. **Batería de Tests Automatizados:**
   * Ejecutar y validar `server/scripts/testStudyPackage.ts`
   * Ejecutar y validar `server/scripts/testUnitReviewMastery.ts`
   * Ejecutar y validar `server/scripts/testAtomicOutcomeAndSRSIncremental.ts`
3. **Extracción Incremental:** Mover un módulo a la vez y verificar la compilación de TypeScript (`tsc --noEmit`) y la ejecución en caliente en cada paso.

---

### Conclusión
Esta fragmentación transforma LumoStudy en una plataforma de arquitectura profesional, ultrarrápida, escalable y mantenible, creando el terreno perfecto para incorporar el **Sistema de Examen de Maestría** sin acumular deuda técnica.
