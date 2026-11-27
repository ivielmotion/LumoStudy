# PROPUESTA DE EVOLUCIÓN PEDAGÓGICA Y FUNCIONAL — LUMOSTUDY
## Documento Maestro de Análisis, Auditoría y Evaluación de Viabilidad para CODEX

> **Fecha:** 23 de Agosto de 2026  
> **Destinatario del Análisis:** Codex (Agente Programador / Auditor Técnico de LumoStudy)  
> **Objetivo:** Auditar el código fuente actual de LumoStudy (frontend y backend), evaluar la viabilidad técnica para evolucionar la experiencia pedagógica hacia un modelo dinámico, no punitivo, con dosificación por bloques, rotación multimodal e intervención activa del Tutor Spark.E en los errores, y presentar el plan de implementación óptimo.

---

## 1. Visión del Producto: El Nuevo Enfoque de LumoStudy

LumoStudy se encuentra en su fase final de desarrollo. Para consolidar su éxito pedagógico y de retención, buscamos que la aplicación deje de comportarse como un simple banco estático de tests con penalizaciones de nota, y se convierta en un **Laboratorio de Aprendizaje Activo, Adaptativo, Dinámico y Divertido**.

### Los 5 Pilares Fundamentales de la Propuesta:

```mermaid
graph TD
    A["1. LECTURA Y ESQUEMA<br>(Guía inicial estructurada)"] --> B["2. DOSIFICACIÓN Y APRENDIZAJE<br>(Bloques de 5 a 10 conceptos en Flashcards formativas SIN NOTA)"]
    B --> C["3. EVALUACIÓN Y RETO ACTIVO<br>(Quizzes adaptativos y LumoArcade completo)"]
    C --> D{"¿Hubo error en Quiz o Arcade?<br>(Aparece 'X')"}
    D -- SÍ --> E["4. TUTOR SPARK.E AL RESCATE<br>(Intervención socrática + Recomprobación inmediata)"]
    D -- NO --> F["5. CONSOLIDACIÓN Y RETENCIÓN<br>(Repetición Espaciada SRS a largo plazo)"]
    E --> F
```

---

## 2. Puntos Clave a Analizar e Implementar

### A. Flashcards como Herramienta Pura de Aprendizaje (Sin Calificación Punitiva)
* **Situación actual:** La autoevaluación o interacción en Flashcards puede afectar directamente los cálculos de notas y porcentajes de dominio.
* **Nueva regla pedagógica:** Las Flashcards deben ser una **herramienta formativa de asimilación sin presión**.
  * El alumno puede voltear la tarjeta, reflexionar, leer el dorso y pedir pistas sin temor a que se le baje la nota de la lección.
  * No deben otorgar notas negativas ni inflar falsamente un "Dominio de examen". Su función es preparar la memoria activa antes de pasar a las herramientas evaluativas.

---

### B. Dosificación Progresiva de Conceptos en Bloques (Batching de 5 a 10)
* **Problema:** En lecciones densas que contienen 15, 20 o más conceptos, presentar todos los conceptos simultáneamente genera sobrecarga cognitiva y frustración en el estudiante.
* **Nueva regla pedagógica:**
  1. **Priorización inteligente:** Los conceptos deben ordenarse desde los más esenciales/críticos (`importance: 'alta' | 'critica'` o con historial débil) hacia los secundarios.
  2. **Bloques manejables:** Si una lección tiene, por ejemplo, 20 conceptos, el sistema debe estructurar el estudio en **bloques o paquetes progresivos (ej. Bloque 1: 5 a 10 conceptos)**.
  3. **Ciclo por bloque:** El estudiante asimila primero ese bloque en Flashcards, y luego las actividades de Quiz y LumoArcade refuerzan y evalúan específicamente esos conceptos antes de desbloquear o avanzar hacia el siguiente bloque.

---

### C. Rotación Multimodal & LumoArcade 100% Operativo
* **Rotación Dinámica:** Un concepto no debe quedar "atrapado" permanentemente en un solo formato. Un concepto clave debe poder presentarse en Flashcard (para aprender), en Quiz (para comprobar comprensión) y en LumoArcade (para agilidad).
* **LumoArcade Completo:** Ninguna modalidad de juego (**Matcher / Acrobacia Conceptual**, **Speed / Desafío Contrarreloj**, **Cloze / Matriz de Memoria**) debe aparecer vacía ("0 actividades") o deshabilitada en ninguna lección. Todas deben contar con desafíos listos y entretenidos.

---

### D. Cierre del Ciclo del Error: Intervención Activa del Tutor Spark.E
* **El Problema Anterior:** Cuando el alumno fallaba en un Quiz o juego de LumoArcade, la aplicación simplemente mostraba una "X" roja, restaba puntos y pasaba a la siguiente pantalla sin resolver la confusión del estudiante.
* **El Flujo de Rescate Diseñado:**
  1. **Detección Inmediata:** Al producirse un fallo ("X") en Quiz o LumoArcade, el sistema identifica el concepto curricular exacto (`activityId -> knowledgeItemId`).
  2. **Intervención Amigable de Spark.E:** El tutor interviene proactivamente como un compañero de estudio cercano (*peer tutor*):  
     > *"¡Ey! Vi que tuviste dudas en [Nombre del Concepto]. No te preocupes, te explico rápido por qué la respuesta correcta era esa..."*
  3. **Explicación Cotidiana:** Entrega una explicación breve con una analogía visual o ejemplo práctico basado en el material original.
  4. **Oportunidad de Recomprobación:** Ofrece una pregunta de rescate o comprobación antes de concluir la sesión para que el estudiante cierre el ciclo del error con éxito y refuerce su confianza.

---

### E. Experiencia de Usuario: Dinámica, Gamificada y Divertida
* La interfaz debe mantener una estética fluida y motivadora (Bento UI, retroalimentación positiva, microanimaciones de éxito).
* El alumno debe sentir que la aplicación lo acompaña a aprender a su propio ritmo, premiando la constancia y el progreso real en lugar de castigar el error inicial.

---

## 3. Guía de Auditoría Técnica para CODEX

Por favor, Codex, realiza una auditoría minuciosa del repositorio real de LumoStudy (backend en `server/` y frontend en `src/`) y responde a las siguientes consultas técnicas:

### 1. Diagnóstico del Código Actual
* **Generación de Actividades (`server/study/studyPackageGenerator.ts` y `studyPackageValidation.ts`):**  
  ¿Cómo se determinan actualmente las actividades de cada lección y qué ajustes se requieren para garantizar que LumoArcade cuente siempre con actividades completas para todos sus modos?
* **Dosificación y Selector de Sesiones (`server/study/studySessionSelector.ts`):**  
  ¿Cómo reparte hoy las actividades la función `selectStudySessionActivities` y cómo podemos implementar la lógica de dosificación en bloques (5 a 10 conceptos) respetando el progreso del alumno?
* **Cálculo de Dominio (`server/study/masteryDomain.ts`):**  
  ¿Qué peso le dan actualmente las Flashcards al cálculo de dominio y cómo podemos asegurar que la interacción con Flashcards sea 100% formativa (sin penalizaciones ni sesgo artificial en las métricas de evaluación)?
* **Vistas de Interfaz (`src/components/QuizView.tsx`, `ArcadeView.tsx`, `FlashcardsView.tsx`, `TutorChatView.tsx`):**  
  ¿Dónde se captura el evento de error ("X") y cómo se puede conectar el trigger contextual para invocar el endpoint de Spark.E (`/api/tutor/chat` con `tutorContext.ts`)?

---

### 2. Viabilidad, Cero Cambios Destructivos y Compatibilidad
* **Compatibilidad de Base de Datos:** ¿Es 100% viable implementar esta evolución sin romper la base de datos de Supabase ni alterar las tablas de paquetes de estudio ya generadas?
* **Compatibilidad hacia atrás:** ¿Cómo garantizamos que los cursos y lecciones ya guardados en el sistema sigan funcionando sin requerir regeneraciones forzadas?

---

### 3. Solicitud de Dictamen y Propuesta de Codex
1. **Evaluación de la Propuesta:** ¿Consideras que este modelo de dosificación por bloques (5-10 conceptos), Flashcards formativas e intervención de Spark.E es la mejor solución técnica y pedagógica para LumoStudy?
2. **Propuestas Alternativas o Mejoras:** Si identificas una alternativa más limpia, eficiente o elegante para el código existente, preséntala con su respectiva justificación.
3. **Plan de Acción Técnico por Fases:** Presenta una hoja de ruta estructurada (P0: Calidad y contratos base → P1: Intervención de Spark.E en errores → P2: Dosificación en bloques y ajuste de Flashcards en el selector → P3: Verificación y pulido visual).

---

> **Regla de Ejecución para Codex:** En esta primera instancia, emite únicamente tu informe de auditoría y plan de acción técnico detallado sin aplicar modificaciones destructivas de código.
