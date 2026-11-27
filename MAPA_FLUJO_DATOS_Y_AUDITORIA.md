# MAPA DE ARQUITECTURA Y FLUJO DE DATOS - LUMOSTUDY
**Documento Maestro para Auditoría Multi-IA (Claude, Antigravity, Kimi, MiniMax y 5ª IA)**

---

## 1. Visión General del Sistema

**LumoStudy** es una plataforma de aprendizaje acelerado y adaptativo potenciada por IA.
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion (Framer Motion), Lucide React, Vite.
- **Backend**: Node.js / Express con `tsx`, TypeScript, Gemini SDK (`@google/genai`).
- **Base de Datos & Persistencia**: Arquitectura dual:
  - Supabase / PostgreSQL con esquemas relacionales, triggers y RPCs (`supabase/migrations/`).
  - Fallback local en archivos JSON (`server/persistence/`, `server/data/`).
- **Núcleo Didáctico**: Repetición Espaciada (SRS), Árbol Jerárquico de Aprendizaje (Cursos -> Unidades -> Temas -> Subtemas/Objetivos), Paquetes de Estudio Adaptativo, Repasos de Unidad y Gamificación (XP, Rachas, Dominios).

---

## 2. Flujo Completo del Ciclo de Vida de los Datos (End-to-End)

```
[1. Ingesta / Carga de Datos]
        │
        ▼
[2. Creación del Curso & Árbol de Conocimiento]
        │
        ▼
[3. Botón "Aprender" -> Generación de Study Package]
        │
        ▼
[4. Sesión de Flashcards & Algoritmo SRS]
        │
        ▼
[5. Repaso de Unidad (Unit Review)]
        │
        ▼
[6. Cálculo de Estadísticas, Retención, XP y Mastery]
        │
        ▼
[7. Capa de Persistencia (Supabase RPC vs JSON Local)]
```

---

## 3. Desglose Módulo por Módulo y Archivos Críticos

### Fase 1: Carga de Datos y Creación del Curso
- **Archivos**:
  - UI: `src/components/DocumentUploader.tsx`, `src/components/CourseManager.tsx`
  - API Client: `src/services/api.ts`
  - Backend Endpoint: `server/routes/courseRoutes.ts`
  - AI Generation: `server/study/studyPackageGenerator.ts`
- **Flujo**: El usuario sube archivos `.txt`/`.pdf` o ingresa un tema. El backend invoca a Gemini para estructurar el curso en unidades, temas y subtemas con tarjetas didácticas.
- **Punto Crítico a Auditar**: ¿Se genera la jerarquía con IDs consistentes y propiedades completas para el algoritmo SRS y la persistencia?

---

### Fase 2: Botón "Aprender" (Generación de Paquete de Estudio)
- **Archivos**:
  - UI: `src/App.tsx`, `src/components/HierarchyTreeView.tsx`, `src/components/StudyPlanView.tsx`
  - Adaptador: `src/studyPackageAdapter.ts`
  - Backend: `server/study/studyPackageGenerator.ts`, `server/study/studyPackageValidation.ts`, `server/study/studySessionSelector.ts`, `server/study/adaptiveStudyPlan.ts`
- **Flujo**: Al presionar "Aprender", se evalúa el estado del estudiante y se genera un paquete adaptativo (Flashcards priorizadas, preguntas de prueba, material de refuerzo).
- **Punto Crítico a Auditar**: ¿El paquete de estudio respeta las tarjetas vencidas según SRS o genera material desconectado del progreso real?

---

### Fase 3: Sesión de Flashcards y Algoritmo SRS (Spaced Repetition System)
- **Archivos**:
  - UI: `src/components/FlashcardsView.tsx`, `src/components/ArcadeView.tsx`
  - Dominio SRS: `server/study/srsDomain.ts`
  - Dominio de Dominio/Mastery: `server/study/masteryDomain.ts`
  - Endpoint de Guardado: `server/routes/courseRoutes.ts`
- **Flujo**: El usuario califica su recuerdo (Fácil, Bien, Difícil, Otra vez). El algoritmo SRS calcula:
  - Factor de facilidad (`easeFactor`)
  - Intervalo de días (`intervalDays`)
  - Contador de repeticiones (`repetitionNumber`)
  - Próxima fecha de repaso (`nextReviewDate`)
  - Estado de dominio (`masteryLevel`: `novice`, `learning`, `mastered`)
- **Punto Crítico a Auditar**: ¿Se actualiza el estado atómicamente en la base de datos o se queda en la memoria del navegador (`App.tsx`), perdiéndose al recargar?

---

### Fase 4: Repaso de Unidad (Unit Review)
- **Archivos**:
  - UI: `src/components/review/UnitReviewView.tsx`
  - Adaptador: `src/reviewPackageAdapter.ts`
  - Backend Rutas: `server/routes/reviewRoutes.ts`
  - Backend Dominio: `server/review/reviewPackageGenerator.ts`, `server/review/reviewPackageValidation.ts`, `server/review/unitMasteryDomain.ts`, `server/review/reviewSessionSelector.ts`
- **Flujo**: Al solicitar un repaso de unidad, el sistema agrega las tarjetas y temas de toda la unidad, ejecuta la sesión de preguntas y consolida el porcentaje de dominio de la unidad.
- **Punto Crítico a Auditar**: ¿El repaso de unidad actualiza el progreso global del curso o sus resultados quedan aislados?

---

### Fase 5: Estadísticas, Métricas y Gamificación (Analytics)
- **Archivos**:
  - UI: `src/components/AnalyticsView.tsx`, `src/components/StudyCoverageSummary.tsx`, `src/components/Navbar.tsx`
  - Dominio: `server/study/gamificationDomain.ts`, `server/study/masteryDomain.ts`
- **Flujo**: Muestra retención estimada, tiempo de estudio, distribución de dominio, XP acumulado y rachas diarias.
- **Punto Crítico a Auditar**: ¿Las fórmulas de Analytics leen datos reales persistidos o simulan valores / muestran ceros por falta de sincronización?

---

### Fase 6: Capa de Persistencia y Base de Datos (El Núcleo del Problema)
- **Archivos**:
  - Gateway: `server/persistence/persistenceGateway.ts`
  - Repositorios Supabase: `server/persistence/supabaseCourseRepository.ts`, `server/persistence/supabaseCourseWriteRepository.ts`, `server/persistence/supabaseRowMappers.ts`
  - Repositorio Local JSON: `server/persistence/courseRepository.ts`, `server/persistence/courseWriteRepository.ts`
  - Modo de Persistencia: `server/persistence/persistenceMode.ts`
  - Migraciones SQL: `supabase/migrations/`
- **Punto Crítico a Auditar**: 
  - ¿Cómo decide el gateway entre Supabase y JSON local?
  - ¿Existen llamadas RPC en Supabase que fallen silenciosamente?
  - ¿El frontend (`App.tsx`) sobreescribe cursos completos en lugar de hacer mutaciones atómicas incrementales?

---

## 4. Preguntas Centrales que la Auditoría Debe Responder

1. **Pérdida de Datos**: ¿En qué punto exacto del flujo (Frontend -> Adaptador -> Route -> Gateway -> DB) los datos se pierden, se sobreescriben o no se guardan?
2. **Fallas en SRS & Estadísticas**: ¿Por qué las tarjetas no avanzan de intervalo ni impactan el dashboard de Analytics?
3. **Inconsistencias de Estado**: ¿Qué diferencias existen entre el modelo en memoria de TypeScript (`src/types.ts`) y las tablas SQL de `supabase/migrations/`?
4. **Funcionalidades Incompletas o "Falsas"**: ¿Qué botones o flujos parecen implementados pero no tienen backend real o están desconectados?
5. **Plan de Acción Priorizado**: ¿Cuáles son las modificaciones de código exactas para dejar la aplicación 100% funcional y persistente?
