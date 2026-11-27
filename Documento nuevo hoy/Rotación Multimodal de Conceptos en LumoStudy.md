# LumoStudy — Propuesta de Rotación Multimodal de Conceptos

## Documento para análisis técnico por Codex

**Objetivo del documento:**  
Este documento describe una propuesta de evolución del sistema de aprendizaje de LumoStudy. **No debe asumirse que la propuesta es técnicamente correcta ni que la interpretación aquí descrita del funcionamiento actual es completa.**

La tarea de Codex es revisar el **código fuente real de LumoStudy**, comprobar cómo funciona actualmente el sistema y determinar si esta propuesta:

- es viable;
- mejora realmente la arquitectura y el modelo de aprendizaje;
- puede implementarse aprovechando los sistemas existentes;
- introduce riesgos o duplicaciones;
- o debería sustituirse por una solución diferente.

La conclusión debe salir del código real, no de este documento.

---

# 1. Contexto

LumoStudy genera conocimiento a partir del material de una lección.

Por ejemplo, una lección podría producir:

**12 conceptos o KnowledgeItems.**

Después, esos conceptos alimentan distintas formas de estudio:

- Flashcards
- Quiz Adaptativo
- LumoArcades:
  - Acrobacia Conceptual / Concept Matcher
  - Velocidad de Evocación / Speed Recall
  - Matriz de Memoria / Cloze Challenge

La aplicación también dispone de sistemas relacionados con:

- banco de actividades;
- sesiones de estudio;
- resultados de actividades;
- dominio o mastery;
- repetición espaciada (SRS);
- priorización adaptativa;
- gamificación.

---

# 2. Pregunta que origina esta propuesta

Queremos determinar qué ocurre realmente cuando una lección genera, por ejemplo, **12 conceptos**.

La percepción actual es que esos conceptos pueden terminar distribuidos entre las distintas modalidades.

Ejemplo conceptual:

```text
12 conceptos
     ↓
Flashcards → algunos conceptos
Quiz → otros conceptos
Concept Matcher → otros conceptos
Speed Recall → otros conceptos
Cloze → otros conceptos
```

Esto plantea una pregunta pedagógica importante:

> ¿Por qué un concepto debería quedar principalmente asociado a una modalidad concreta de práctica?

Un mismo conocimiento puede potencialmente practicarse de diferentes maneras.

---

# 3. Ejemplo

Supongamos este concepto:

> La fotosíntesis transforma energía luminosa en energía química.

El mismo conocimiento podría practicarse de varias maneras.

### Flashcard

**Frente:**  
¿Qué transformación energética ocurre durante la fotosíntesis?

**Reverso:**  
La energía luminosa se transforma en energía química.

### Quiz

¿Cuál describe correctamente la transformación energética de la fotosíntesis?

Se presentan varias alternativas.

### Concept Matcher / Acrobacia Conceptual

```text
Fotosíntesis ↔ Transformación de energía luminosa en energía química
```

### Speed Recall / Velocidad de Evocación

> Durante la fotosíntesis, la energía luminosa se transforma en energía química.

Verdadero / Falso.

### Cloze / Matriz de Memoria

> Durante la fotosíntesis, la energía luminosa se transforma en energía ______.

Respuesta:

> química

Todas estas actividades trabajan **el mismo conocimiento**, pero exigen recuperarlo o reconocerlo de maneras diferentes.

---

# 4. Hipótesis de mejora

La propuesta que queremos investigar es cambiar conceptualmente de:

```text
Conceptos
   ↓
Distribución entre tipos de actividad
```

a algo más parecido a:

```text
Concepto
   ↓
Varias representaciones posibles
   ↓
Flashcard
Quiz
Matcher
Speed
Cloze
   ↓
Rotación inteligente durante diferentes sesiones
```

La intención NO es simplemente multiplicar ejercicios.

No queremos convertir automáticamente:

```text
12 conceptos
×
5 modalidades
=
60 actividades obligatorias por sesión
```

Eso podría hacer LumoStudy más largo, repetitivo y aburrido.

La propuesta es diferente.

---

# 5. Concepto principal: el conocimiento debe poder circular

Queremos estudiar la posibilidad de que un concepto **no pertenezca prácticamente a una actividad concreta**.

En su lugar, el concepto debería poder circular entre diferentes formas de práctica.

Ejemplo:

## Sesión 1

```text
Concepto A → Flashcard
Concepto B → Quiz
Concepto C → Matcher
Concepto D → Speed
Concepto E → Cloze
```

## Sesión posterior

```text
Concepto A → Quiz
Concepto B → Speed
Concepto C → Flashcard
Concepto D → Cloze
Concepto E → Matcher
```

## Sesiones posteriores

El sistema podría seguir variando las representaciones dependiendo de:

- qué conceptos ya aparecieron;
- qué modalidad se utilizó anteriormente;
- cuáles están débiles;
- cuáles están dominados;
- cuáles están pendientes de repaso;
- resultados anteriores;
- SRS;
- importancia del concepto;
- compatibilidad pedagógica entre concepto y modalidad.

La idea central es:

> **El concepto permanece; la forma de practicarlo cambia.**

---

# 6. No todos los conceptos tienen que funcionar en todas las modalidades

Esta propuesta NO significa que debamos obligar artificialmente a todos los conceptos a entrar en todas las actividades.

Puede haber conocimientos que no sean adecuados para determinado formato.

Por ejemplo:

- una definición puede funcionar especialmente bien como Flashcard;
- una relación entre conceptos puede funcionar especialmente bien en Matcher;
- una afirmación verificable puede funcionar bien en Speed Recall;
- un término preciso puede funcionar bien en Cloze;
- un concepto que exige razonamiento puede necesitar Quiz.

Por tanto, queremos estudiar un modelo de:

## Compatibilidad multimodal

En lugar de:

```text
Concepto A pertenece a Quiz
```

podría existir conceptualmente algo parecido a:

```text
Concepto A
├── Flashcard ✓
├── Quiz ✓
├── Matcher ✓
├── Speed ✓
└── Cloze ✓
```

Mientras otro concepto podría tener:

```text
Concepto B
├── Flashcard ✓
├── Quiz ✓
├── Matcher ✗
├── Speed ✓
└── Cloze ✗
```

Codex debe determinar si esta idea tiene sentido con la arquitectura real o si existe una representación mejor.

---

# 7. Objetivo pedagógico

LumoStudy fue concebido como una aplicación que debe evitar que estudiar se convierta en una experiencia monótona.

Por ello, **no buscamos simplemente aumentar la cantidad de ejercicios**.

Buscamos que un mismo conocimiento pueda volver a aparecer bajo una exigencia cognitiva diferente.

Por ejemplo:

```text
Primero:
Reconocer el concepto.

Después:
Recordarlo.

Después:
Distinguirlo de conceptos parecidos.

Después:
Aplicarlo.

Después:
Recuperarlo rápidamente.

Después:
Relacionarlo con otros conocimientos.
```

Queremos determinar si las modalidades actuales de LumoStudy pueden utilizarse de esta manera.

---

# 8. Posible modelo

Una posibilidad conceptual sería:

```text
LECCIÓN
│
├── Concepto A
│   ├── representación Flashcard
│   ├── representación Quiz
│   ├── representación Matcher
│   ├── representación Speed
│   └── representación Cloze
│
├── Concepto B
│   ├── representación Flashcard
│   ├── representación Quiz
│   └── representación Speed
│
└── Concepto C
    ├── representación Quiz
    ├── representación Matcher
    └── representación Cloze
```

Después existiría un banco suficientemente amplio de actividades.

La sesión de estudio decidiría qué combinación entregar.

```text
CONCEPTOS
      ↓
BANCO MULTIMODAL
      ↓
SELECTOR DE SESIÓN
      ↓
Historial + Mastery + SRS + Cobertura
      ↓
Actividad más conveniente
```

Esto es solamente una hipótesis.

Codex debe comprobar si el código actual ya funciona parcialmente de esta manera.

---

# 9. Sistemas que aparentemente deben investigarse

Revisar especialmente, pero **sin limitar el análisis a estos archivos**:

```text
server/study/studyPackageGenerator.ts
server/study/studyPackageValidation.ts
server/study/studySessionSelector.ts
server/study/adaptiveStudyPlan.ts
server/study/courseLearningState.ts
server/study/masteryDomain.ts
server/study/srsDomain.ts
```

También revisar:

```text
src/studyPackageAdapter.ts
src/components/FlashcardsView.tsx
src/components/QuizView.tsx
src/components/ArcadeView.tsx
src/App.tsx
src/types.ts
server/routes/courseRoutes.ts
```

Y cualquier estructura de persistencia relacionada con:

```text
study_packages
study_sessions
study_activity_outcomes
srs_card_states
lesson_knowledge_items
course_knowledge_items
```

No asumir que estos son los únicos archivos implicados.

Seguir las conexiones reales del código.

---

# 10. Primera tarea de Codex: comprobar el funcionamiento actual

Antes de proponer cambios, responder:

### A. Generación

Cuando una lección tiene, por ejemplo, 12 KnowledgeItems:

1. ¿Cómo decide `studyPackageGenerator` qué conceptos aparecen en Flashcards?
2. ¿Cómo decide cuáles aparecen en Quiz?
3. ¿Cómo decide cuáles aparecen en Match?
4. ¿Cómo decide cuáles aparecen en Speed?
5. ¿Cómo decide cuáles aparecen en Cloze?
6. ¿Existe realmente una distribución deliberada de conceptos?
7. ¿Puede actualmente un mismo KnowledgeItem generar actividades de varios tipos?
8. ¿Existen reglas que impidan determinadas combinaciones?
9. ¿Es Gemini quien toma principalmente esta decisión o existe lógica determinista en el backend?
10. ¿Hay límites de cantidad por modalidad durante la generación?

---

# 11. Diferenciar banco y sesión

Es especialmente importante no confundir:

**Banco de actividades**

con:

**Actividades entregadas en una sesión.**

Determinar:

- cuántas actividades puede contener realmente un StudyPackage;
- cuántas se generan por concepto;
- cuántas se generan por tipo;
- cómo funciona la cobertura;
- cómo se vincula cada actividad con sus KnowledgeItems;
- cómo funciona `studySessionSelector`;
- qué significa la cuota de actividades por tipo;
- qué ocurre cuando las actividades ya fueron entregadas;
- cómo funciona la rotación;
- si la rotación actual rota actividades solamente o también consigue variar la modalidad utilizada para practicar un mismo concepto.

---

# 12. Pregunta fundamental

Determinar si actualmente sucede esto:

```text
Concepto A → Flashcard
Concepto B → Quiz
Concepto C → Matcher
```

o si realmente ya puede suceder:

```text
Concepto A
├── Flashcard
├── Quiz
└── Speed
```

pero la interfaz o el selector de sesión hacen que el comportamiento parezca una distribución exclusiva.

Esta diferencia es fundamental.

No proponer cambios hasta haberla comprobado.

---

# 13. Analizar el vínculo Activity ↔ KnowledgeItem

Comprobar cómo se almacena la relación entre una actividad y los conocimientos que practica.

Queremos saber:

- si una actividad puede apuntar a un solo KnowledgeItem;
- si puede apuntar a varios;
- qué identificadores utiliza;
- si son conceptos locales de lección o conceptos canónicos del curso;
- cómo esa relación llega hasta los outcomes;
- cómo afecta posteriormente a Mastery;
- cómo afecta al SRS.

Determinar si la arquitectura actual ya permite reutilizar un concepto en múltiples modalidades **sin modificar el modelo de datos**.

---

# 14. Analizar Mastery y SRS antes de recomendar el cambio

Esta parte es crítica.

Si un mismo concepto empieza a aparecer mediante:

- Flashcard;
- Quiz;
- Matcher;
- Speed;
- Cloze;

debemos saber qué ocurriría con su estado de aprendizaje.

Investigar:

1. ¿Todos esos resultados actualizan el mismo concepto?
2. ¿Todos afectan Mastery?
3. ¿Todos afectan SRS?
4. ¿El sistema distingue el tipo de evidencia?
5. ¿Cinco actividades diferentes sobre el mismo concepto podrían hacerlo avanzar demasiado rápido?
6. ¿Podría generarse una falsa sensación de dominio porque el estudiante contestó varias variantes muy similares?
7. ¿Deberían pesar diferente Flashcard, Quiz, Speed, Match y Cloze?
8. ¿Existe ya alguna protección contra este problema?

No implementar una expansión multimodal sin revisar estas consecuencias.

---

# 15. Evitar repetición artificial

Una implementación ingenua podría producir:

```text
¿Qué es X?
¿Qué significa X?
X significa...
Relaciona X con...
Completa: X es...
```

cinco veces consecutivas.

Eso NO es el objetivo.

Queremos saber si sería posible producir **variación pedagógica real**, no solamente reformulación textual.

Codex debe evaluar si la generación actual mediante IA puede garantizar suficiente diversidad o si habría que introducir reglas adicionales.

---

# 16. Posible principio de diseño

Evaluar esta regla:

> **Todo concepto debería poder practicarse mediante múltiples modalidades compatibles, pero ninguna modalidad debería ser obligatoria cuando no aporta una forma diferente y útil de recuperar, distinguir, relacionar o aplicar ese conocimiento.**

El sistema podría aspirar a diversidad de exposición en lugar de cobertura obligatoria por modalidad.

Por ejemplo:

```text
Concepto A
Exposición 1 → Flashcard
Exposición 2 → Quiz
Exposición 3 → Speed
Exposición 4 → aplicación
```

en lugar de:

```text
Concepto A → siempre Flashcard
```

o:

```text
Concepto A → obligatoriamente las cinco modalidades
```

---

# 17. Posible uso del historial

Investigar si el selector podría conocer algo equivalente a:

```text
Concepto A:
- Flashcard: ya practicado
- Quiz: ya practicado
- Matcher: nunca practicado
- Speed: nunca practicado
- Cloze: ya practicado
```

y utilizar esa información para escoger la siguiente actividad.

Ejemplo:

```text
Si Concepto A necesita volver a practicarse
y nunca fue practicado mediante Speed
y existe una actividad Speed compatible,
priorizar esa representación.
```

Esto permitiría una verdadera **rotación multimodal**.

Determinar si la información necesaria ya existe o si habría que añadirla.

---

# 18. Relación con SRS

También queremos explorar un modelo en el que el SRS no solamente responda:

> ¿Cuándo debe volver este concepto?

sino que la selección de actividades pueda responder:

> ¿De qué manera conviene volver a practicar este concepto?

Ejemplo conceptual:

```text
SRS:
Concepto A debe repasarse hoy.
        ↓
Selector:
Ya hizo Flashcard varias veces.
Nunca hizo Quiz.
        ↓
Entrega:
Quiz del Concepto A.
```

O:

```text
Concepto A tiene bajo dominio.
        ↓
Selector:
Presentarlo nuevamente,
pero mediante otra modalidad compatible.
```

Determinar si esto puede añadirse limpiamente al sistema existente.

---

# 19. Preguntas técnicas que Codex debe responder

Después de revisar el código, necesitamos una respuesta concreta sobre:

1. ¿La interpretación inicial del problema es correcta?
2. ¿Los conceptos realmente están siendo repartidos entre modalidades?
3. ¿Un mismo concepto ya puede aparecer en varias modalidades?
4. ¿Qué parte exacta del código determina ese comportamiento?
5. ¿La propuesta de rotación multimodal es compatible con la arquitectura actual?
6. ¿Requiere modificar solamente generación y selección?
7. ¿Requiere cambios en tipos o contratos?
8. ¿Requiere cambios de base de datos?
9. ¿Requiere migraciones?
10. ¿Requiere cambios en Mastery?
11. ¿Requiere cambios en SRS?
12. ¿Requiere cambios en los outcomes?
13. ¿Requiere cambios en frontend?
14. ¿Puede implementarse sin romper paquetes ya almacenados?
15. ¿Cómo afectaría a sesiones ya existentes?
16. ¿Cómo afectaría a la cobertura?
17. ¿Cómo evitaría generar demasiadas actividades?
18. ¿Cómo evitaría ejercicios repetitivos?
19. ¿Cómo impediría inflar artificialmente el dominio?
20. ¿Existe una solución más sencilla que la propuesta en este documento?

---

# 20. Complejidad

Clasificar la implementación como:

- **Baja**
- **Media**
- **Alta**
- **Reestructuración profunda**

Pero justificar la clasificación basándose en código real.

Separar además:

```text
Generación de actividades:
Complejidad = ?

Selector de sesiones:
Complejidad = ?

Persistencia:
Complejidad = ?

Mastery:
Complejidad = ?

SRS:
Complejidad = ?

Frontend:
Complejidad = ?

Migraciones:
Complejidad = ?
```

---

# 21. Compatibilidad con datos existentes

Determinar específicamente qué ocurriría con:

- cursos existentes;
- lecciones existentes;
- KnowledgeItems existentes;
- StudyPackages ya generados;
- sesiones existentes;
- outcomes existentes;
- estados SRS existentes;
- progreso de Mastery existente.

Priorizar una solución compatible hacia atrás si es posible.

No recomendar borrar o regenerar información salvo que exista una razón técnica clara.

---

# 22. Principio de mínima modificación

Antes de crear nuevas tablas, motores o sistemas, comprobar si puede reutilizarse:

- `StudyPackage`;
- relación actividad-concepto;
- `studySessionSelector`;
- historial de outcomes;
- `CourseLearningState`;
- Mastery;
- SRS;
- delivery state existente.

La solución preferida debe:

1. reutilizar la arquitectura actual;
2. modificar la menor cantidad posible de código;
3. mantener una sola fuente de verdad;
4. evitar lógica duplicada;
5. mantener compatibilidad con los datos existentes;
6. conservar la trazabilidad Concepto → Actividad → Resultado → Mastery/SRS.

---

# 23. No implementar todavía

**En esta primera fase NO realizar cambios en el código.**

Primero realizar la auditoría.

No crear migraciones.

No modificar prompts.

No modificar selectores.

No cambiar contratos.

No regenerar paquetes.

La primera entrega debe ser exclusivamente:

**análisis + conclusión + propuesta técnica.**

La implementación se decidirá después.

---

# 24. Formato solicitado para la respuesta de Codex

## 1. Conclusión sencilla

Explicar en palabras no técnicas:

- cómo funciona actualmente;
- si existe realmente el problema descrito;
- si la propuesta tiene sentido;
- y qué solución recomienda Codex.

## 2. Funcionamiento actual comprobado

Describir el recorrido real:

```text
KnowledgeItem
→ generación
→ StudyPackage
→ actividad
→ sesión
→ interfaz
→ outcome
→ Mastery
→ SRS
```

Indicar archivos y funciones responsables.

## 3. Qué está provocando la distribución actual

Identificar exactamente:

- archivo;
- función;
- regla;
- prompt;
- selector;
- límite;

que determina qué concepto aparece en cada modalidad.

## 4. Evaluación de la propuesta

Clasificar:

**RECOMENDADA / RECOMENDADA CON CAMBIOS / NO RECOMENDADA**

Explicar por qué.

## 5. Arquitectura recomendada

Describir cómo debería funcionar el sistema si se realiza el cambio.

Preferiblemente mediante un esquema:

```text
Conceptos
   ↓
Banco multimodal
   ↓
Compatibilidad
   ↓
Historial
   ↓
Mastery + SRS
   ↓
Selector
   ↓
Modalidad adecuada
```

O sustituir este esquema si Codex encuentra una arquitectura mejor.

## 6. Archivos que habría que modificar

Para cada archivo:

```text
Archivo:
Función:
Cambio:
Motivo:
Riesgo:
```

## 7. Base de datos

Indicar claramente:

**¿Requiere cambios de base de datos? Sí / No.**

Si sí:

- qué tablas;
- qué columnas;
- qué migraciones;
- compatibilidad con información existente.

## 8. Riesgos

Analizar como mínimo:

- repetición;
- exceso de actividades;
- coste de IA;
- tiempo de generación;
- paquetes demasiado grandes;
- falsa subida de Mastery;
- avance incorrecto del SRS;
- actividades pedagógicamente inadecuadas;
- compatibilidad con datos existentes;
- impacto en frontend.

## 9. Plan de implementación

Si se recomienda realizar el cambio, entregar un plan por fases.

Por ejemplo:

```text
Fase 1
...

Fase 2
...

Fase 3
...
```

No implementar todavía.

## 10. Veredicto final

Responder claramente:

> ¿Conviene evolucionar LumoStudy hacia un sistema donde los conceptos circulen entre diferentes modalidades de aprendizaje?

Y, si la respuesta es sí:

> ¿Cuál es la forma más sencilla, segura y pedagógicamente sólida de hacerlo aprovechando la arquitectura que ya existe?

---

# 25. Criterio final

El objetivo NO es conseguir que:

> “todos los conceptos tengan cinco ejercicios”.

El objetivo es conseguir que:

> **un conocimiento pueda ser encontrado varias veces por el estudiante desde perspectivas diferentes, sin convertir el aprendizaje en repetición mecánica.**

Idealmente LumoStudy debería poder decidir:

```text
QUÉ concepto necesita práctica
+
CUÁNDO necesita práctica
+
DE QUÉ MANERA conviene practicarlo ahora
```

El sistema actual de Mastery y SRS puede potencialmente responder a las dos primeras preguntas.

Esta auditoría debe determinar si la arquitectura puede evolucionar para responder también de forma robusta a la tercera.

---

# 26. Instrucción final para Codex

**No aceptes las suposiciones de este documento como hechos.**

Utilízalo únicamente para comprender la propuesta.

Después:

1. revisa el código fuente real;
2. reconstruye el flujo actual;
3. confirma o rechaza nuestras suposiciones;
4. busca primero mecanismos existentes que puedan reutilizarse;
5. identifica las consecuencias sobre generación, sesiones, resultados, Mastery y SRS;
6. determina si la propuesta aporta una mejora real;
7. propón una alternativa si encuentras una solución mejor;
8. entrega el análisis antes de modificar código.

La prioridad es mejorar LumoStudy **sin crear sistemas duplicados, sin romper el aprendizaje existente y sin convertir variedad pedagógica en simple repetición de ejercicios**.