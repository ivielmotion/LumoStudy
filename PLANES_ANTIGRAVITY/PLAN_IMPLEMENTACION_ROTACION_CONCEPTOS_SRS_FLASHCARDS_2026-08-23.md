# Plan de implementación: rotación interna de conceptos, Flashcards formativas y SRS

## 0. Estado y propósito

- **Fecha:** 23 de agosto de 2026.
- **Tipo:** plan técnico completo para Antigravity.
- **Estado:** listo para aprobación; todavía no ejecutado.
- **Alcance:** aplicación PC/escritorio.
- **Resultado humano esperado:** LumoStudy estudiará como máximo ocho conceptos activos a la vez. Flashcards ayudará a aprenderlos sin alterar el dominio ni el SRS. Quiz Adaptativo y las modalidades actuales de LumoArcade rotarán esos conceptos internamente. Los conceptos consolidados dejarán entrar a otros y los débiles seguirán prioritarios. El estudiante no verá mensajes ni controles nuevos sobre esta rotación.
- **Informe obligatorio de Antigravity:** `REVISIONES_CODEX/REVISION_IMPLEMENTACION_ROTACION_CONCEPTOS_SRS_FLASHCARDS_2026-08-23.md`.

Este documento es la única instrucción ejecutable de esta tarea. Las propuestas anteriores son contexto, no autorización para ampliar el alcance.

## 1. Decisiones ya aprobadas y no negociables

1. **Flashcards es independiente y formativa.**
   - Puede conservar volteo, pistas, autoevaluación y recompensa de participación.
   - Su valoración fácil/medio/difícil no es evidencia evaluativa.
   - No modifica dominio, debilidad, nivel SRS ni fecha del próximo repaso.
   - No cuenta como un formato superado dentro de la rotación.

2. **La rotación evaluativa incluye únicamente las herramientas actuales:**
   - `quiz` — Quiz Adaptativo.
   - `match` — Matcher de LumoArcade.
   - `speed` — Speed de LumoArcade.
   - `cloze` — Cloze de LumoArcade.

3. **No crear modalidades nuevas de LumoArcade en esta tarea.** La arquitectura debe permitir incorporarlas después sin rehacer el selector, pero no se diseñan ni implementan ahora.

4. **No añadir cambios visuales.**
   - No mostrar etiquetas de “formato dominado”.
   - No mostrar mensajes de “ahora cambiaremos a Arcade”.
   - No añadir indicadores, paneles, botones, pestañas ni animaciones.
   - La rotación debe ocurrir completamente por detrás.

5. **No implementar Tutor Spark.E/KitoSpark en esta tarea.** El rescate tras errores será una fase posterior, cuando la rotación esté validada.

6. **Ventana activa máxima: ocho conceptos.**
   - Si la lección tiene entre uno y ocho objetivos de dominio, se usan todos.
   - Si tiene más de ocho, solo ocho permanecen activos.
   - La ventana es progresiva, no una división rígida en bloques visibles.

7. **Cambio y liberación del concepto:**
   - Un resultado bueno en un formato hace que el siguiente intento evite ese formato cuando exista otra alternativa compatible.
   - Dos resultados buenos en dos formatos evaluativos distintos permiten que el concepto deje espacio a otro en la siguiente sesión.
   - Esto significa “consolidación inicial”, no “dominio definitivo”. El SRS continúa revisándolo a largo plazo.

8. **La sesión actual es inmutable.** Las respuestas de una sesión modifican la selección de la sesión siguiente. No se reemplazan preguntas mientras el usuario está respondiendo ni se recarga la pantalla automáticamente.

## 2. Estado actual confirmado en el repositorio

1. `server/study/studySessionSelector.ts` selecciona hasta cinco actividades de cada tipo de forma independiente. Puede entregar hasta veinticinco actividades y no mantiene dominio por formato.
2. Las actividades ya conservan `knowledgeItemIds`, por lo que existe el vínculo necesario entre actividad y concepto.
3. `src/components/FlashcardsView.tsx` envía fácil/medio/difícil como un resultado con puntuaciones `1`, `0.5` y `0`.
4. `server/study/masteryDomain.ts` mezcla actualmente Flashcards, Quiz y Arcade al calcular dominio.
5. El SRS actual avanza con cada resultado, incluida una Flashcard. Una puntuación igual o superior a `0.80` se considera buena.
6. El SRS ya guarda un único estado persistente por concepto y ya puede priorizar conceptos nuevos o pendientes.
7. Supabase es la única fuente de persistencia activa. No existe un modo local alternativo válido.
8. La cobertura actual cuenta Flashcard como uno de los tipos de práctica y puede completar huecos con actividades mecánicas. Eso no garantiza dos formatos evaluativos útiles.
9. El generador usa actualmente la versión `2.2.0-content-structured-fields-clear-language`, mientras el navegador mantiene una lista de versiones distinta. Esta duplicación debe eliminarse para evitar paquetes vigentes tratados como incompatibles.
10. `courseRoutes.ts` y `supabaseCourseWriteRepository.ts` ya superan 1.200 líneas. Esta tarea no debe añadirles nueva lógica de dominio; debe extraer la parte tocada a módulos pequeños.

## 3. Definiciones exactas

### 3.1 Resultado bueno

Un resultado es bueno cuando:

- pertenece a `quiz`, `match`, `speed` o `cloze`;
- tiene estado `completed`;
- tiene puntuación mayor o igual a `0.80`.

Flashcard nunca cumple esta definición aunque su puntuación histórica sea `1`.

### 3.2 Formato superado

Un formato queda superado para un concepto cuando existe al menos un resultado bueno de ese concepto en ese formato.

### 3.3 Consolidación inicial

Un concepto queda consolidado para liberar un espacio cuando posee resultados buenos en dos formatos evaluativos distintos.

Esta consolidación solo controla la ventana activa. No cambia directamente el estado SRS a `mastered`.

### 3.4 Compatibilidad limitada de paquetes antiguos

- Si un paquete guardado ofrece dos o más formatos evaluativos compatibles para el concepto, se exige éxito en dos formatos distintos.
- Si solo ofrece un formato evaluativo, se permiten dos resultados buenos en dos sesiones distintas dentro de ese único formato. Debe registrarse internamente como compatibilidad limitada, sin inventar otra actividad.
- Si no ofrece ningún formato evaluativo, Flashcard no puede sustituir la evaluación. El concepto permanece pendiente, pero no debe bloquear que otros conceptos entren. El diagnóstico debe aparecer en pruebas e informe, no en la interfaz.
- Los paquetes antiguos no se regeneran automáticamente ni se obliga al usuario a volver a subir materiales.

## 4. Relación exacta entre rotación, dominio y SRS

### 4.1 Rotación: decide el formato siguiente

La rotación usa resultados evaluativos para responder:

- qué conceptos están activos;
- qué formatos ya superó cada concepto;
- cuál fue el último formato utilizado;
- qué actividad compatible y menos repetida debe aparecer después.

### 4.2 Dominio: resume la evidencia obtenida

El cálculo de dominio debe ignorar todos los resultados de Flashcard. Solo Quiz y Arcade pueden modificar:

- intentos evaluados;
- promedio de aciertos;
- concepto débil;
- progreso de práctica.

Los resultados históricos de Flashcard se conservan, pero dejan de participar en los cálculos.

### 4.3 SRS: decide cuándo volver a revisar

- Se conserva un único estado SRS por concepto, no uno por cada juego.
- Flashcard no modifica el SRS.
- Cada sesión nueva debe contener como máximo una actividad evaluativa por concepto. Así un concepto no sube varios niveles SRS en una misma sesión por aparecer repetido en distintos juegos.
- Un buen resultado evaluativo avanza el nivel SRS con las reglas actuales.
- Un resultado parcial o malo mantiene o adelanta el repaso según las reglas existentes.
- Un concepto liberado de la ventana puede volver a entrar cuando el SRS lo marque pendiente o cuando su rendimiento vuelva a ser débil.
- `mastered` en SRS continúa dependiendo de la repetición a lo largo del tiempo. Completar dos formatos no equivale automáticamente a `mastered`.

### 4.4 Flujo circular

1. El SRS entrega conceptos nuevos, pendientes o débiles como prioridad.
2. La rotación completa la ventana hasta un máximo de ocho conceptos.
3. Flashcards presenta esos conceptos para aprenderlos, sin evaluación.
4. El selector elige una actividad evaluativa por concepto.
5. Los resultados alimentan dominio, rotación y SRS.
6. La siguiente sesión rota formatos, conserva débiles y abre espacios para conceptos nuevos.

## 5. Regla de selección de la ventana activa

La selección debe ser pura, determinista y repetible con los mismos datos.

### 5.1 Orden de prioridad

1. Conceptos SRS vencidos o débiles.
2. Conceptos críticos y altos todavía no consolidados.
3. Conceptos nuevos sin exposición evaluativa.
4. Conceptos medios y bajos pendientes.
5. Conceptos consolidados que vuelven por SRS.

Dentro del mismo nivel, ordenar por:

1. menor cantidad de resultados buenos;
2. menor exposición reciente;
3. orden estable del concepto en el paquete;
4. ID como último desempate.

### 5.2 Entrada y salida

- Elegir hasta ocho conceptos.
- Un concepto no consolidado permanece activo.
- Cuando se consolida, libera su espacio en la sesión siguiente.
- El siguiente concepto pendiente entra según prioridad.
- Un concepto difícil puede seguir activo sin impedir que los otros siete espacios progresen.
- Un concepto consolidado vuelve a entrar si el SRS lo marca vencido o si una respuesta posterior lo debilita.

## 6. Regla de selección de actividades

Para cada concepto activo:

1. Seleccionar como máximo una Flashcard compatible, usando primero la menos expuesta.
2. Seleccionar como máximo una actividad evaluativa.
3. Preferir un formato compatible que todavía no haya sido superado.
4. Si varios formatos sirven, elegir el menos reciente y menos expuesto.
5. Evitar el último formato usado cuando exista otra alternativa válida.
6. No seleccionar dos actividades evaluativas que vuelvan a evaluar el mismo concepto en la misma sesión.
7. Una actividad con varios conceptos solo puede entrar si todos sus objetivos evaluados pertenecen a la ventana activa. Se selecciona una sola vez y cuenta para todos sus conceptos relacionados.
8. No inventar Match, Speed o Cloze para rellenar una modalidad vacía.
9. No exigir que cada lección tenga todas las modalidades de Arcade. Exigir únicamente formatos compatibles y pedagógicamente válidos.

El máximo normal de una sesión será de dieciséis actividades: hasta ocho Flashcards formativas y hasta ocho actividades evaluativas. Si faltan actividades compatibles, la sesión puede contener menos.

## 7. Arquitectura que debe implementarse

### 7.1 Política compartida de actividades

Crear un módulo pequeño que concentre:

- lista de formatos formativos;
- lista de formatos evaluativos;
- umbral de resultado bueno (`0.80`);
- función para saber si un resultado afecta dominio/SRS;
- versión vigente y versiones compatibles del paquete.

Debe ser reutilizable por servidor y navegador para eliminar constantes duplicadas.

### 7.2 Dominio de rotación

Crear `server/study/conceptRotationDomain.ts` con funciones puras para:

- agrupar resultados por concepto y formato;
- excluir Flashcards;
- calcular formatos disponibles y superados;
- detectar consolidación normal o compatibilidad limitada;
- ordenar candidatos;
- formar la ventana de ocho;
- elegir el siguiente formato y la siguiente actividad;
- devolver diagnósticos internos de cobertura insuficiente.

No debe leer Supabase, llamar IA ni conocer componentes visuales.

### 7.3 Selector de sesión

Reescribir `server/study/studySessionSelector.ts` para recibir:

- paquete vigente;
- estado de entrega;
- resultados evaluativos de la lección;
- prioridades SRS;
- límite de conceptos, con valor predeterminado `8`.

Debe devolver actividades, conceptos activos y diagnósticos. Se elimina el comportamiento de “cinco por cada tipo”.

### 7.4 Servicio de creación de sesiones

Crear `server/study/studySessionService.ts` y mover allí la lógica duplicada de creación de sesiones que hoy está dentro de `courseRoutes.ts`.

El servicio debe:

1. validar paquete y huella vigentes;
2. cargar en paralelo estado de entrega, resultados de la lección, SRS y conocimiento del curso;
3. ejecutar el selector puro;
4. actualizar exposición;
5. guardar estado y sesión;
6. devolver la sesión persistida.

`courseRoutes.ts` debe quedar como enrutador corto. No duplicar la misma creación de sesión en dos lugares.

### 7.5 Lectura eficiente de resultados

Extender el repositorio de lectura para obtener resultados por `courseId + lessonId`, ordenados por fecha. No cargar todo el historial de un curso cada vez que se crea una sesión.

La creación de sesión no debe:

- llamar IA;
- regenerar el paquete;
- hacer una petición por concepto;
- recorrer repetidamente toda la base remota.

### 7.6 Separación de Flashcard en dominio y SRS

Modificar las proyecciones de dominio y reconstrucción SRS para excluir `kind === "flashcard"`.

En Supabase, crear una migración nueva y reversible en el sentido de que no borre resultados históricos. Debe:

- conservar la inserción del resultado formativo y su gamificación;
- omitir la actualización SRS cuando el resultado sea Flashcard;
- reconstruir SRS usando solo Quiz, Match, Speed y Cloze;
- conservar idempotencia, bloqueo atómico y aislamiento por curso, lección y perfil;
- no borrar cursos, paquetes, sesiones ni resultados.

Nombre previsto: `supabase/migrations/20260823120000_separate_formative_flashcards_and_rotation_srs.sql`.

La migración se crea y prueba localmente. **No se aplica a Supabase remoto sin autorización explícita de Ivan.**

### 7.7 Cobertura de paquetes nuevos

Separar dos coberturas:

- cobertura formativa: Flashcard;
- cobertura evaluativa: Quiz o Arcade.

Para paquetes nuevos:

- todo objetivo de dominio debe tener al menos una actividad evaluativa compatible;
- los conceptos críticos y altos deben tener dos formatos evaluativos distintos cuando su tipo lo permita;
- nunca contar Flashcard como formato evaluativo;
- no crear reparaciones mecánicas como un Speed verdadero que copie literalmente la explicación;
- si la IA no entrega cobertura evaluativa profesional después de los reintentos permitidos, dejar el paquete en error con diagnóstico claro.

Incrementar la versión del generador y centralizarla en la política compartida. Mantener como compatibles los paquetes actuales para evitar regeneraciones forzadas.

## 8. Archivos previstos

### 8.1 Crear

- `src/studyActivityPolicy.ts`
- `server/study/conceptRotationDomain.ts`
- `server/study/studySessionService.ts`
- `server/persistence/studyOutcomePersistence.ts` si es necesario para extraer la parte atómica tocada del repositorio grande.
- `server/scripts/testConceptRotation.ts`
- `server/scripts/testFormativeFlashcardsSRS.ts`
- `supabase/migrations/20260823120000_separate_formative_flashcards_and_rotation_srs.sql`
- `REVISIONES_CODEX/REVISION_IMPLEMENTACION_ROTACION_CONCEPTOS_SRS_FLASHCARDS_2026-08-23.md`

### 8.2 Modificar solo cuando sea necesario

- `src/types.ts`
- `src/App.tsx` únicamente para consumir la política/versiones compartidas; no añadir lógica de rotación ni cambios visuales.
- `server/study/studySessionSelector.ts`
- `server/study/studyPackageValidation.ts`
- `server/study/studyPackageGenerator.ts`
- `server/study/masteryDomain.ts`
- `server/study/srsDomain.ts`
- `server/routes/courseRoutes.ts`
- `server/persistence/courseRepository.ts`
- `server/persistence/supabaseCourseRepository.ts`
- `server/persistence/supabaseCourseWriteRepository.ts`
- `package.json` para registrar las nuevas pruebas.
- Pruebas existentes directamente afectadas.

### 8.3 No modificar

- `src/components/QuizView.tsx`
- `src/components/ArcadeView.tsx`
- `src/components/TutorChatView.tsx`
- estilos, navegación o diseño visual;
- modelos o proveedor de IA;
- generación de nuevas modalidades de LumoArcade;
- funciones de subida, borrado o creación de cursos;
- publicación, GitHub o Vercel.

### 8.4 Límite de tamaño y separación

- Ningún archivo nuevo puede superar 500 líneas.
- Ningún módulo nuevo debe mezclar selección, persistencia, interfaz y SRS.
- No añadir lógica de negocio directamente a `App.tsx`, `courseRoutes.ts` o `supabaseCourseWriteRepository.ts`.
- Extraer la lógica tocada de `courseRoutes.ts` y `supabaseCourseWriteRepository.ts` para que esos archivos no sigan creciendo; registrar conteos antes y después.
- No convertir esta tarea en una refactorización general de `App.tsx`, porque no cambia la interfaz y ampliaría el riesgo. La única modificación permitida allí es retirar la constante duplicada de versión y usar el módulo compartido.

## 9. Fases de ejecución

### Fase 0 — Congelar línea base

1. Confirmar `git status` y conservar cambios ajenos.
2. Registrar tamaños de los archivos previstos.
3. Registrar, sin regenerar, el curso/lección de Storytelling y Publicidad que se utilizará después:
   - curso, unidad y lección;
   - paquete, versión, modelo, fecha y huella;
   - cantidad de objetivos de dominio;
   - cantidad de Flashcards, Quiz, Match, Speed y Cloze en banco y sesión;
   - sesión vigente y si ya contiene resultados.
4. No abrir un flujo que pueda regenerar antes de congelar esos datos.

### Fase 1 — Pruebas del contrato antes de integrar

Crear pruebas deterministas que fallen con el comportamiento actual y definan:

- ocho conceptos como máximo;
- un concepto no sale por un solo acierto;
- un acierto cambia el siguiente formato;
- dos formatos buenos liberan espacio;
- Flashcard no cuenta;
- error conserva prioridad;
- SRS vencido reintroduce un concepto consolidado;
- paquete de un solo formato usa compatibilidad limitada;
- paquete sin evaluación no inventa actividades;
- una sola actividad evaluativa por concepto y sesión.

### Fase 2 — Dominio de rotación y nuevo selector

1. Crear la política compartida.
2. Crear el dominio puro de rotación.
3. Reescribir el selector.
4. Sustituir las pruebas antiguas de veinticinco actividades por pruebas de ventana y rotación.
5. Mantener desempates deterministas para obtener la misma sesión con la misma entrada.

### Fase 3 — Integración rápida de sesiones

1. Crear el servicio de sesión.
2. Añadir lectura de resultados limitada a la lección.
3. Mover la lógica duplicada fuera de las rutas.
4. Mantener validaciones de paquete vigente y sesión válida.
5. Asegurar que paquete y sesión antiguos incompatibles se descarten sin borrar el curso.

### Fase 4 — Flashcards, dominio y SRS

1. Excluir Flashcards de dominio y debilidad.
2. Excluir Flashcards del SRS incremental y reconstruido.
3. Conservar resultado formativo y gamificación sin convertirlo en nota.
4. Mantener el guardado atómico de resultado, SRS evaluativo y gamificación.
5. Añadir pruebas históricas que demuestren que un resultado antiguo de Flashcard ya no cambia el SRS reconstruido.

### Fase 5 — Cobertura de paquetes y compatibilidad

1. Separar cobertura formativa y evaluativa.
2. Ajustar instrucciones y validación del generador sin ejecutar una llamada real.
3. Eliminar reparaciones mecánicas de evaluación.
4. Centralizar versión y compatibilidad.
5. Confirmar que paquetes guardados se abren sin regeneración forzada.

### Fase 6 — Validación técnica y de PC

Ejecutar todas las pruebas indicadas en la sección siguiente. Después reiniciar servidor y comprobar el flujo real en PC.

## 10. Pruebas automáticas obligatorias

Antigravity debe registrar el comando y resultado exacto de cada prueba:

1. `npm.cmd run lint`
2. `npm.cmd run build`
3. `npm.cmd run test-study-package`
4. `npm.cmd run test-study-learning-design`
5. `npm.cmd run test-srs`
6. `npm.cmd run test-unit-review`
7. `npm.cmd run test-support-examples`
8. `npm.cmd run test-persistence-selection`
9. `npm.cmd run test-persistence-boundary`
10. `npm.cmd run test-persistence-resilience`
11. `npx.cmd tsx server/scripts/testAtomicOutcomeAndSRSIncremental.ts`
12. Nueva prueba de rotación.
13. Nueva prueba de Flashcards formativas/SRS.
14. `git diff --check`

Las pruebas nuevas deben cubrir como mínimo:

- lecciones de 1, 8, 9, 20 y 40 conceptos;
- equilibrio de la ventana sin un último bloque de una sola actividad visible;
- dos formatos disponibles;
- un solo formato disponible;
- cero formatos evaluativos;
- respuestas correctas, parciales, incorrectas y abandonadas;
- conceptos enlazados a más de una actividad;
- actividad enlazada a varios conceptos;
- idempotencia de resultados repetidos;
- cursos y lecciones con IDs repetibles en ámbitos distintos;
- historial antiguo con Flashcards;
- sesión antigua perteneciente a otro paquete;
- selección sin IA ni acceso a red;
- rendimiento con al menos 100 conceptos, 500 actividades y 1.000 resultados, sin crecimiento cuadrático evitable.

## 11. Validación profesional en aplicación PC

### 11.1 Sin autorización de escritura remota

Se permite:

- inspeccionar código y datos de forma read-only;
- ejecutar pruebas con datos controlados;
- compilar;
- comprobar que la aplicación abre;
- revisar que no aparecieron elementos visuales nuevos.

No se permite:

- aplicar la migración remota;
- reconstruir SRS real;
- responder actividades reales que escriban resultados;
- regenerar el paquete con IA.

En este estado, el informe debe terminar con **REQUIERE VALIDACIÓN DE PERSISTENCIA**.

### 11.2 Con autorización explícita posterior de Ivan

Usar un curso ya guardado, preferentemente Storytelling y Publicidad, sin volver a subirlo.

1. Congelar paquete y sesión actuales antes de abrir la lección.
2. Aplicar la migración controlada y confirmar su presencia.
3. Reconstruir el SRS del curso de manera atómica sin borrar resultados.
4. Abrir la lección con la caché antigua conservada.
5. Confirmar que el servidor entrega el paquete vigente y descarta una sesión incompatible.
6. Completar una Flashcard:
   - el resultado formativo puede guardarse;
   - puede conservar XP;
   - dominio y SRS no cambian.
7. Completar una actividad evaluativa correcta:
   - dominio y SRS cambian una vez;
   - el concepto registra el formato.
8. Crear la sesión siguiente:
   - el mismo concepto usa otro formato compatible;
   - no aparecen más de ocho conceptos activos;
   - no hay más de una evaluación por concepto.
9. Completar correctamente el segundo formato:
   - en la sesión posterior entra un concepto pendiente;
   - el concepto consolidado sigue existiendo en el SRS.
10. Responder mal otro concepto:
    - continúa prioritario;
    - no aparece Tutor;
    - no se añade ningún mensaje visual nuevo.
11. Reiniciar servidor y recargar navegador.
12. Confirmar que resultados, SRS y siguiente rotación permanecen en Supabase y no se duplican.

## 12. Criterios de rechazo

La implementación se rechaza si ocurre cualquiera de estos casos:

- una Flashcard cambia dominio, debilidad o SRS;
- un concepto sale de la ventana por un solo acierto;
- se exige completar todos los juegos para dominar un concepto;
- se seleccionan más de ocho conceptos activos;
- un concepto recibe más de una actividad evaluativa en la misma sesión;
- el siguiente formato ignora el historial disponible;
- se inventan actividades incompatibles para evitar un cero;
- se añade una modalidad nueva de Arcade;
- aparece un mensaje, indicador o cambio visual de rotación;
- se activa Tutor;
- se regenera o elimina un curso guardado sin autorización;
- la caché conserva una sesión de un paquete antiguo;
- se aplican migraciones o escrituras remotas sin autorización;
- se añaden grandes bloques de lógica a archivos ya sobredimensionados;
- las pruebas solo demuestran compilación y no el comportamiento real.

## 13. Criterio exacto de aprobación

El trabajo solo puede considerarse completo cuando se demuestre que:

1. Flashcards sigue funcionando como aprendizaje y no altera dominio/SRS.
2. La ventana nunca supera ocho conceptos.
3. Las sesiones rotan Quiz y Arcade según el historial real del concepto.
4. Dos éxitos en formatos distintos liberan espacio sin declarar dominio SRS definitivo.
5. Los débiles y vencidos permanecen prioritarios.
6. Los paquetes antiguos continúan abriendo sin volver a subir materiales.
7. El paquete, la sesión y los resultados pertenecen a la misma versión vigente.
8. No hay cambios visuales, Tutor ni juegos nuevos.
9. Todas las pruebas automáticas aplicables pasan.
10. La prueba real en PC y la persistencia Supabase pasan después de recibir autorización.
11. El informe enumera archivos, pruebas, límites, conteos antes/después y cualquier punto no comprobado.

## 14. Formato obligatorio del informe de Antigravity

El informe debe incluir:

1. plan ejecutado;
2. resumen humano del resultado;
3. decisiones respetadas;
4. archivos creados y modificados;
5. conteo de líneas antes y después de archivos grandes tocados;
6. migración creada y si fue o no aplicada;
7. pruebas automáticas con comando y resultado;
8. prueba de navegador con pasos y resultado;
9. curso, lección, paquete, sesión y conteos usados;
10. prueba de Flashcard sin impacto SRS;
11. prueba de rotación entre dos formatos;
12. prueba de entrada progresiva de conceptos;
13. estado de persistencia real;
14. confirmación de que no hubo IA, juegos nuevos, Tutor ni cambios visuales;
15. limitaciones o trabajo pendiente;
16. resultado final: `LISTO PARA REVISIÓN DE CODEX`, `REQUIERE VALIDACIÓN DE PERSISTENCIA` o `FALLÓ`.

## 15. Instrucción final para Antigravity

Lee y ejecuta exactamente `PLANES_ANTIGRAVITY/PLAN_IMPLEMENTACION_ROTACION_CONCEPTOS_SRS_FLASHCARDS_2026-08-23.md`. No amplíes el alcance. No añadas juegos, cambios visuales ni Tutor. No apliques migraciones ni escribas datos reales de Supabase sin autorización explícita de Ivan. Ejecuta todas las pruebas permitidas, crea `REVISIONES_CODEX/REVISION_IMPLEMENTACION_ROTACION_CONCEPTOS_SRS_FLASHCARDS_2026-08-23.md` y después detente.
