# AUDITORÍA PEDAGÓGICA Y FUNCIONAL DE LUMOSTUDY

## Objetivo de esta auditoría

Analiza el **código fuente actual completo de LumoStudy** y determina el estado real de los siete puntos descritos en este documento.

No quiero una respuesta basada únicamente en nombres de archivos, comentarios, documentación, tipos TypeScript o funciones que aparentemente existen.

Hay que comprobar el recorrido real:

**Interfaz → estado → función → API → backend → lógica pedagógica → persistencia → respuesta → siguiente decisión de aprendizaje.**

El objetivo principal de LumoStudy es:

> **Que una persona pueda subir un curso, una lección o material de estudio y que LumoStudy pueda ayudarla realmente a aprender ese contenido, detectar qué sabe y qué no sabe, reforzar sus debilidades y conseguir que recuerde el conocimiento a largo plazo.**

La auditoría debe determinar si el sistema actual realmente permite cumplir ese propósito.

---

# REGLA PRINCIPAL DE LA AUDITORÍA

Para cada uno de los siete puntos:

No asumir que algo está implementado porque existe:

- un archivo;
- una función;
- una interfaz;
- una tabla;
- una ruta;
- un prompt;
- una variable;
- un tipo;
- una pantalla.

Hay que comprobar que realmente está:

1. creado;
2. llamado;
3. conectado;
4. recibiendo datos reales;
5. produciendo una decisión;
6. persistiendo cuando corresponde;
7. afectando realmente al flujo posterior del estudiante.

Clasifica cada punto obligatoriamente como una de estas opciones:

- **IMPLEMENTADO CORRECTAMENTE**
- **IMPLEMENTADO PARCIALMENTE**
- **IMPLEMENTADO PERO MAL CONECTADO**
- **IMPLEMENTADO PERO PEDAGÓGICAMENTE INSUFICIENTE**
- **EXISTE CÓDIGO PERO NO SE UTILIZA**
- **NO IMPLEMENTADO**

Además indica:

- qué había antes;
- qué existe ahora;
- qué avance se produjo;
- qué sigue faltando;
- qué habría que modificar;
- qué código actual puede reutilizarse;
- qué no debería duplicarse.

---

# PUNTO 1 — ¿QUÉ SIGNIFICA REALMENTE “APRENDIDO”?

## Problema original

LumoStudy calculaba principalmente el dominio de un conocimiento utilizando señales como:

- número de intentos;
- actividades completadas;
- puntuación media;
- conceptos sin practicar;
- conceptos con score bajo.

El riesgo de ese modelo es considerar:

> “ha contestado correctamente varias actividades”

como equivalente a:

> “realmente sabe este conocimiento”.

No necesariamente son lo mismo.

Una persona puede acertar repetidamente un quiz por reconocimiento de respuestas y aun así ser incapaz de recordar, explicar, relacionar o aplicar el concepto sin ayuda.

---

## Qué debe comprobarse ahora

Analiza completamente:

- `masteryDomain`
- `unitMasteryDomain`
- `courseLearningState`
- resultados de actividades
- resultados de repaso
- tipos de evidencia pedagógica
- Recall
- Connection
- Application
- SRS
- cualquier nueva lógica relacionada con mastery creada después de la auditoría anterior.

Determina exactamente:

### A. Cómo se calcula actualmente el dominio de un concepto

Explica la fórmula o reglas reales.

Ejemplo:

- ¿promedio de scores?
- ¿número mínimo de intentos?
- ¿peso diferente por actividad?
- ¿peso diferente según dificultad?
- ¿peso diferente según tipo de evidencia?
- ¿retención en el tiempo?
- ¿Recall?
- ¿Connection?
- ¿Application?

---

### B. ¿Todas las actividades valen igual?

Comprueba si:

- flashcard;
- quiz;
- match;
- speed;
- cloze;
- actividades de unidad;
- Recall;
- Connection;
- Application;

aportan la misma evidencia o tienen pesos diferentes.

Determina si una actividad fácil puede aumentar mastery igual que una actividad que exige aplicar el conocimiento.

---

### C. ¿Recall, Connection y Application afectan realmente al concepto?

Anteriormente existía:

`unitMasteryDomain.ts`

con niveles:

**Recall → Connection → Application**

Hay que comprobar ahora si esos tres niveles:

1. solamente aparecen en el repaso de unidad;
2. solamente aparecen en Analytics;
3. calculan un resumen independiente;
4. o realmente cambian la consideración de que un conocimiento está dominado.

---

### D. ¿La retención posterior importa?

Comprueba si algo que fue respondido correctamente hoy pero olvidado dentro de varias semanas sigue apareciendo como “dominado”.

Determina si mastery utiliza también:

- tiempo;
- SRS;
- olvidos posteriores;
- última práctica;
- estabilidad del recuerdo.

---

## Estado ideal

Un conocimiento no debería considerarse realmente aprendido únicamente porque tiene un buen promedio.

Idealmente debería existir evidencia suficiente de:

**Recuerdo + Comprensión/Conexión + Aplicación + Retención.**

No es obligatorio que esos cuatro componentes tengan exactamente esos nombres.

Lo importante es comprobar si el código actual diferencia distintos niveles de evidencia.

---

## Pregunta final obligatoria del Punto 1

Responde:

> **¿Puede LumoStudy afirmar razonablemente, con el código actual, que un concepto está realmente aprendido?**

Explica por qué.

---

# PUNTO 2 — DIFERENCIAR “ESTOY APRENDIENDO” DE “ESTOY DEMOSTRANDO QUE SÉ”

## Problema original

Las actividades de estudio servían simultáneamente para:

- enseñar;
- practicar;
- medir dominio.

Esto puede inflar artificialmente el mastery.

Ejemplo:

Una flashcard muestra la respuesta.

Después el estudiante marca:

**Fácil.**

Eso no es la misma evidencia que recuperar la misma respuesta sin verla previamente.

---

## Qué debe comprobarse ahora

Busca cualquier implementación nueva relacionada con:

- práctica;
- evaluación;
- assessment;
- learning mode;
- verification;
- retrieval;
- evidence;
- assisted/unassisted;
- hints;
- feedback;
- attempts;
- activity phase;
- session phase.

Determina si el sistema diferencia actividades cuyo objetivo es:

### APRENDER

Por ejemplo:

- mostrar explicación;
- flashcard;
- pista;
- tutor;
- feedback inmediato;
- ejemplo guiado.

de actividades cuyo objetivo es:

### COMPROBAR

Por ejemplo:

- recuperación sin ayuda;
- pregunta sin pistas;
- aplicación;
- pregunta posterior en el tiempo;
- evaluación integradora.

---

## Debe revisarse especialmente

### Flashcards

¿La autoevaluación:

- Fácil;
- Medio;
- Difícil;

se utiliza directamente como prueba de mastery?

Si sí, ¿con qué peso?

---

### Quiz

¿Una respuesta correcta después de haber visto inmediatamente la explicación del concepto pesa igual que una respuesta realizada posteriormente sin ayuda?

---

### Juegos

¿Los juegos son tratados como práctica o como evidencia fuerte de dominio?

---

### Repaso de unidad

¿Está funcionando como una verdadera evaluación separada o simplemente como otra fuente de scores?

---

## Estado ideal

LumoStudy debería poder distinguir internamente:

> “Te estoy ayudando a aprender esto.”

de:

> “Ahora quiero comprobar si realmente puedes recuperarlo solo.”

No necesariamente requiere dos interfaces diferentes.

Puede resolverse mediante metadata, tipo de sesión, peso de evidencia u otra solución compatible con la arquitectura existente.

---

## Pregunta final obligatoria del Punto 2

> **¿El sistema actual distingue práctica de evaluación real?**

Si la respuesta es parcialmente, explica exactamente dónde empieza y dónde termina esa separación.

---

# PUNTO 3 — ¿EL MOTOR ADAPTATIVO DECIDE SOLAMENTE “QUÉ” ESTUDIAR O TAMBIÉN “CÓMO” ESTUDIARLO?

## Avance conocido anteriormente

LumoStudy ya contaba con sistemas como:

- `adaptiveStudyPlan`
- `studySessionSelector`
- SRS
- prioridad de conceptos débiles;
- prioridad de conceptos nuevos;
- conceptos vencidos;
- importancia crítica/alta;
- exposición previa;
- rotación de actividades.

Eso significa que el sistema ya podía tomar decisiones sobre:

> **qué conocimiento necesita aparecer.**

---

## Pregunta principal

Hay que determinar si la versión actual también puede decidir:

> **qué tratamiento pedagógico necesita ese conocimiento.**

Ejemplo:

### Caso A

Concepto nuevo.

El sistema debería potencialmente:

> introducir → explicar → práctica sencilla.

### Caso B

Concepto conocido pero olvidado.

Podría:

> recuperación activa → feedback.

### Caso C

Concepto recordado pero mal aplicado.

Podría:

> ejercicio de aplicación.

### Caso D

Dos conceptos dominados individualmente pero desconectados.

Podría:

> actividad de Connection.

### Caso E

Concepto repetidamente fallado.

Podría:

> reenseñanza antes de continuar preguntándolo.

---

## Qué debe analizarse

Seguir el recorrido completo:

**Mastery + SRS + historial → adaptiveStudyPlan → selector → actividades elegidas → interfaz.**

Comprobar:

- qué variables utiliza el selector;
- si sólo prioriza IDs;
- si prioriza tipos de actividad;
- si prioriza dificultad;
- si utiliza errores anteriores;
- si utiliza Recall/Connection/Application;
- si utiliza patrones por tipo de actividad;
- si cambia de estrategia ante varios fallos;
- si adapta una sesión en tiempo real;
- si sólo adapta entre sesiones.

---

## Pregunta crítica

Ejemplo:

Si una persona obtiene:

- Flashcard: 1.0
- Quiz: 1.0
- Application: 0.2

¿puede el motor detectar:

> “Esta persona recuerda el concepto pero no sabe aplicarlo”

y seleccionar específicamente una nueva actividad de aplicación?

Hay que demostrar la respuesta desde el código.

---

## Estado ideal

El motor no debería limitarse a:

> “Concepto X es prioritario.”

Debería poder llegar progresivamente a:

> “Concepto X necesita este tipo concreto de intervención.”

---

## Pregunta final obligatoria del Punto 3

> **¿LumoStudy adapta únicamente el contenido que aparece o también adapta la manera en que la persona necesita aprenderlo?**

---

# PUNTO 4 — CONTROL DE CALIDAD PEDAGÓGICA DE LAS ACTIVIDADES GENERADAS POR IA

## Problema original

LumoStudy ya podía validar estructura y cobertura.

Pero:

> **Cobertura no significa calidad.**

Una pregunta puede estar perfectamente formada técnicamente y seguir siendo una mala pregunta educativa.

---

## Qué debe comprobarse

Analizar:

- `studyPackageGenerator`
- `studyPackageValidation`
- `reviewPackageGenerator`
- `reviewPackageValidation`
- prompts utilizados;
- validadores nuevos;
- auditorías nuevas;
- regeneración;
- retries;
- scoring de calidad;
- cualquier agente o segunda pasada de IA.

---

## Primera capa: estructura

Determinar si se comprueba:

- actividad válida;
- IDs correctos;
- knowledgeItemIds reales;
- opción correcta válida;
- número adecuado de opciones;
- cloze válido;
- match válido;
- cobertura;
- conceptos críticos cubiertos.

Esto es necesario, pero no suficiente.

---

## Segunda capa: calidad pedagógica

Determinar si existe comprobación real de cosas como:

### Quiz

- distractores plausibles;
- una sola respuesta claramente correcta;
- respuesta no revelada por el enunciado;
- dificultad apropiada;
- ausencia de opciones absurdas;
- ausencia de pistas accidentales;
- pregunta realmente relacionada con el conocimiento indicado.

### Flashcard

- frente que exige recuperación real;
- dorso correcto;
- no demasiado información;
- pista que ayuda sin regalar la respuesta.

### Verdadero/Falso

- afirmaciones no triviales;
- evitar pistas lingüísticas;
- no basarse únicamente en negaciones obvias.

### Cloze

- el hueco realmente exige conocer el concepto;
- respuesta no deducible simplemente por gramática;
- distractores plausibles.

### Match

- asociaciones conceptualmente útiles;
- no demasiado evidentes;
- términos no ambiguos.

### Application / Connection

- verdaderamente exigen aplicar o conectar;
- no son simplemente Recall disfrazado.

---

## Tercera capa: verificación contra la fuente

Comprobar si las actividades:

- permanecen fieles al material;
- utilizan `sourceQuote` o referencias;
- evitan inventar información;
- pueden verificarse contra fragmentos originales.

---

## Cuarta capa: regeneración

Si una actividad falla una validación:

¿qué ocurre?

- ¿se elimina?
- ¿se regenera?
- ¿se acepta igualmente?
- ¿se bloquea todo el paquete?
- ¿hay retry?
- ¿se registra el motivo?

---

## Pregunta final obligatoria del Punto 4

> **¿LumoStudy valida solamente que las actividades “tengan buena forma”, o también que sean buenas herramientas para aprender y medir conocimiento?**

---

# PUNTO 5 — CERRAR EL CICLO DEL ERROR

## Problema original

El flujo anterior era aproximadamente:

**error → resultado bajo → SRS → volver a mostrar posteriormente.**

Eso gestiona repetición.

Pero no necesariamente enseña.

---

## Objetivo

Comprobar qué sucede actualmente cuando un estudiante falla.

Hay que seguir exactamente:

**Actividad incorrecta → Outcome → identificación del conocimiento → mastery → SRS → intervención → próxima actividad.**

---

## Preguntas obligatorias

### A. ¿Se identifica exactamente qué conocimiento falló?

No sólo qué actividad falló.

Debe comprobarse la relación:

`activityId → knowledgeItemId(s)`

---

### B. ¿Se identifica qué tipo de fallo ocurrió?

Por ejemplo:

- no recuerda;
- confunde conceptos;
- entiende pero no aplica;
- aplicación incorrecta;
- relación incorrecta;
- fallo repetido.

Si no existe diagnóstico de tipo de error, indicarlo.

---

### C. ¿Existe intervención inmediata?

Después de fallar:

¿LumoStudy hace algo aparte de mostrar feedback?

Por ejemplo:

- explicación;
- ejemplo;
- pista;
- pregunta más sencilla;
- pregunta diferente;
- comparación;
- intervención de Spark.E.

---

### D. ¿Spark.E está conectado al error?

Spark.E ya existe como tutor.

Comprobar si actualmente puede ser invocado automáticamente como consecuencia de:

- error;
- múltiples errores;
- debilidad de concepto;
- dificultad detectada.

No confundir:

> “Spark.E podría recibir contexto”

con:

> “el flujo realmente lo llama”.

Hay que demostrar la llamada real.

---

### E. ¿Existe re-comprobación?

Después de enseñar nuevamente el concepto:

¿LumoStudy comprueba otra vez si la persona ya lo entiende?

---

## Flujo ideal

Algo semejante a:

**Fallo**

↓

**Identificación de qué falló**

↓

**Explicación o intervención**

↓

**Nueva práctica diferente**

↓

**Comprobación sin ayuda**

↓

**Actualización de dominio**

↓

**SRS**

No es obligatorio que la implementación tenga exactamente estas etapas.

Hay que evaluar si funcionalmente consigue el mismo objetivo.

---

## Pregunta final obligatoria del Punto 5

> **Cuando una persona falla, ¿LumoStudy solamente registra el fallo y lo vuelve a programar, o realmente intenta corregir la causa del error?**

---

# PUNTO 6 — RELACIÓN CORRECTA ENTRE MASTERY, MOTOR ADAPTATIVO Y SRS

## Principio

Estos tres sistemas tienen funciones diferentes.

### Mastery

Debería responder:

> **¿Qué sabe la persona y qué no sabe?**

### Motor adaptativo

Debería responder:

> **¿Qué conviene hacer ahora?**

### SRS

Debería responder:

> **¿Cuándo conviene volver a comprobar este conocimiento para evitar olvidarlo?**

---

## Problema a evitar

No queremos que SRS se convierta por sí solo en el “cerebro pedagógico”.

SRS es excelente para decidir cuándo volver a mostrar algo.

Pero no necesariamente sabe:

- por qué falló;
- qué tipo de actividad necesita;
- si recuerda pero no aplica;
- si necesita explicación;
- si necesita conexión con otro conocimiento.

---

## Qué debe comprobarse

Analizar:

- `srsDomain`
- `masteryDomain`
- `adaptiveStudyPlan`
- `courseLearningState`
- `studySessionSelector`
- `unitMasteryDomain`
- resultados de estudio;
- resultados de repaso.

Crear un mapa de decisión real.

Ejemplo:

```text
Outcome
↓
Mastery
↓
SRS
↓
Adaptive Plan
↓
Study Session Selector
↓
Actividad siguiente
```

Determinar qué sistema realmente manda sobre cuál.

---

## Preguntas importantes

### ¿Mastery utiliza SRS?

Si sí:

¿cómo?

### ¿SRS utiliza Mastery?

Si sí:

¿cómo?

### ¿Adaptive Study Plan utiliza ambos?

¿O solamente utiliza flags simples?

### ¿El selector usa la prioridad adaptativa?

Hay que comprobar la conexión real.

### ¿Review modifica ambos sistemas?

Comprobar si los resultados de:

- Recall;
- Connection;
- Application;

afectan:

- mastery;
- SRS;
- ambos;
- ninguno.

---

## Estado ideal

Ejemplo:

> Concepto X está vencido según SRS.

Eso solamente significa:

> “conviene comprobarlo.”

Luego Mastery podría indicar:

> “antes estaba muy sólido.”

Por tanto:

> recuperación exigente.

Otro ejemplo:

> Concepto Y está vencido y además está débil.

Entonces:

> recuperación + posible reenseñanza.

Otro:

> Concepto Z se recuerda correctamente pero falla aplicación.

Entonces:

> no hace falta otra flashcard; hace falta aplicación.

---

## Pregunta final obligatoria del Punto 6

> **¿Mastery, adaptativo y SRS tienen responsabilidades diferenciadas y trabajan juntos correctamente, o algunas decisiones están duplicadas/confundidas?**

---

# PUNTO 7 — LIMPIEZA DE DEMOS, FALLBACKS, LEGACY Y FUNCIONES FANTASMA

## Problema original

Anteriormente seguían existiendo elementos como:

- `SAMPLE_DOCUMENTS`
- `DEMO_LESSON`
- inicializadores locales;
- código legacy;
- Boss Mode declarado pero no conectado.

Supabase ya era la fuente oficial, pero quedaban restos del desarrollo anterior.

---

## Qué debe comprobarse ahora

Buscar completamente:

- `DEMO`
- `SAMPLE`
- `MOCK`
- `FALLBACK`
- `LOCAL`
- `LEGACY`
- `courses.json`
- estados iniciales falsos;
- hardcoded IDs;
- perfiles ficticios;
- datos de ejemplo;
- funciones sin llamadas;
- componentes sin imports;
- rutas sin consumidores;
- tipos sin implementación;
- RPC obsoletas;
- tablas ya no utilizadas;
- cachés que puedan reemplazar incorrectamente datos reales.

---

## Clasificar cada hallazgo

### Seguro

Ejemplo:

Un objeto vacío inicial mientras se carga Supabase.

### Conveniente pero no peligroso

Ejemplo:

Caché local que se invalida correctamente.

### Confuso

Ejemplo:

Función antigua todavía exportada.

### Riesgoso

Ejemplo:

Contenido demo que puede aparecer como si fuera contenido real.

### Código muerto

Ejemplo:

Boss Mode declarado pero imposible de ejecutar.

---

## Especialmente importante

Comprobar que no existe ningún camino donde:

**error de API → fallback demo → usuario ve información ficticia como real.**

Ese sería un problema serio.

---

## Pregunta final obligatoria del Punto 7

> **¿Puede eliminarse todo el código demo/legacy sin afectar funcionalidad real? ¿Qué debe mantenerse y qué debe eliminarse?**

---

# AUDITORÍA TRANSVERSAL DEL FLUJO COMPLETO

Después de revisar individualmente los siete puntos, realiza también esta prueba conceptual completa.

Supongamos que un usuario sube una lección nueva sobre un tema que nunca ha estudiado.

Sigue en el código lo que sucede desde el principio hasta el final:

## Etapa 1 — Ingesta

Archivo

↓

Texto

↓

Fragmentos

↓

Conceptos

↓

Auditoría de omisiones

↓

Conocimiento de lección

↓

Conocimiento de curso

---

## Etapa 2 — Preparación pedagógica

Conceptos

↓

Guía

↓

Banco de actividades

↓

Validación

↓

Cobertura

↓

Persistencia

---

## Etapa 3 — Primera sesión

Determinar:

- qué actividades recibe;
- por qué esas;
- qué conceptos aparecen primero;
- si hay introducción previa;
- si se mezcla enseñanza con evaluación.

---

## Etapa 4 — Respuesta correcta

Determinar exactamente qué cambia en:

- outcome;
- mastery;
- SRS;
- gamificación;
- adaptive plan;
- siguiente sesión.

---

## Etapa 5 — Respuesta incorrecta

Determinar exactamente qué cambia y qué intervención ocurre.

---

## Etapa 6 — Error repetido

Simular conceptualmente tres fallos seguidos sobre el mismo conocimiento.

Determinar si LumoStudy:

- continúa preguntando;
- baja mastery;
- cambia estrategia;
- invoca tutor;
- cambia actividad;
- reenseña;
- programa SRS.

---

## Etapa 7 — Dominio

Determinar qué tiene que ocurrir exactamente para que el sistema considere:

> “Este conocimiento está dominado.”

---

## Etapa 8 — Repaso de unidad

Determinar qué añade:

- Recall;
- Connection;
- Application.

Y si sus resultados modifican realmente el conocimiento previo.

---

## Etapa 9 — Paso del tiempo

Determinar qué ocurre si el estudiante vuelve:

- mañana;
- dentro de 7 días;
- dentro de 30 días;
- después de olvidar un concepto previamente dominado.

---

# PRUEBAS DE ESCENARIO QUE DEBEN REALIZARSE

Además del análisis estático, si el entorno permite ejecutar tests, crear o utilizar pruebas para estos escenarios.

## Escenario 1

Concepto nuevo sin outcomes.

¿Qué selecciona el sistema?

## Escenario 2

Concepto con varios scores perfectos.

¿Cuándo se considera dominado?

## Escenario 3

Flashcard perfecta pero Application incorrecta.

¿Qué dice Mastery?

## Escenario 4

Recall correcto + Connection correcto + Application incorrecto.

¿Qué sucede?

## Escenario 5

Concepto vencido por SRS con mastery alto.

¿Qué actividad recibe?

## Escenario 6

Concepto vencido por SRS con mastery bajo.

¿Recibe exactamente lo mismo?

## Escenario 7

Tres fallos consecutivos.

¿Cambia la estrategia?

## Escenario 8

Concepto aprendido hace 30 días y posteriormente olvidado.

¿Mastery retrocede?

## Escenario 9

Actividad inválida generada por Gemini.

¿La validación la detecta?

## Escenario 10

Actividad estructuralmente válida pero pedagógicamente mala.

¿La validación puede detectarla?

## Escenario 11

Spark.E disponible pero alumno falla.

¿Spark.E participa automáticamente?

## Escenario 12

API/Supabase falla.

¿Existe algún fallback que muestre datos demo?

---

# FORMATO OBLIGATORIO DE LA RESPUESTA

No entregar solamente un informe técnico largo.

Primero entregar una tabla:

| Punto | Estado | Avance desde versión anterior | Problema actual | Prioridad |
|---|---|---|---|---|
| 1. Definición de aprendido | ... | ... | ... | ... |
| 2. Práctica vs evaluación | ... | ... | ... | ... |
| 3. Adaptación de cómo estudiar | ... | ... | ... | ... |
| 4. Calidad pedagógica IA | ... | ... | ... | ... |
| 5. Ciclo del error | ... | ... | ... | ... |
| 6. Mastery + Adaptativo + SRS | ... | ... | ... | ... |
| 7. Demo/Legacy | ... | ... | ... | ... |

Después desarrollar cada punto utilizando esta estructura:

## Punto X

### Veredicto

Uno de:

**IMPLEMENTADO CORRECTAMENTE**

**IMPLEMENTADO PARCIALMENTE**

**IMPLEMENTADO PERO MAL CONECTADO**

**IMPLEMENTADO PERO PEDAGÓGICAMENTE INSUFICIENTE**

**EXISTE PERO NO SE UTILIZA**

**NO IMPLEMENTADO**

### Qué hace actualmente

Explicación sencilla.

### Evidencia en código

Indicar:

- archivo;
- función;
- ruta;
- tipo;
- RPC;
- tabla;

según corresponda.

Incluir líneas sólo si pueden comprobarse realmente.

No inventar números de línea.

### Cómo está conectado

Mostrar el recorrido real.

### Qué ha mejorado

Comparar con el problema descrito en este documento.

### Qué sigue mal o incompleto

Explicar el problema real.

### Solución recomendada

Priorizar:

- mínimo cambio;
- reutilizar arquitectura existente;
- no duplicar sistemas;
- mantener compatibilidad con Supabase;
- mantener resultados históricos si es posible.

### Qué podría afectar

Explicar posibles efectos secundarios.

---

# AL FINAL: RESPONDER ESTAS 10 PREGUNTAS

## 1.

¿Puede LumoStudy actualmente diferenciar:

> “lo practicó”

de

> “realmente lo sabe”?

## 2.

¿Puede detectar que alguien recuerda un concepto pero no sabe aplicarlo?

## 3.

¿Puede decidir automáticamente qué tipo de actividad necesita una persona después?

## 4.

¿Puede detectar una actividad generada por IA que sea pedagógicamente mala aunque tenga JSON válido?

## 5.

Cuando alguien falla, ¿LumoStudy reenseña o sólo vuelve a programar?

## 6.

¿Spark.E forma parte activa del ciclo adaptativo o sigue siendo principalmente un chat al que entra el usuario?

## 7.

¿SRS, Mastery y Adaptativo cumplen funciones claramente diferentes?

## 8.

¿Recall, Connection y Application cambian realmente la consideración de dominio?

## 9.

¿Quedan fallbacks, demos o código antiguo que puedan afectar al usuario real?

## 10.

La pregunta principal:

> **Si una persona sube una lección o un curso, ¿el LumoStudy actual tiene un ciclo suficientemente completo para llevarla desde “no sé esto” hasta “lo aprendí y puedo recordarlo/aplicarlo posteriormente”?**

Responder:

**Sí.**

**Parcialmente.**

o

**No.**

Y explicar exactamente qué es lo que todavía impide responder **Sí**.

---

# PROPUESTA DE IMPLEMENTACIÓN

Después de la auditoría, no empezar a modificar código inmediatamente.

Crear primero una sección:

# PLAN DE MEJORAS PROPUESTO

Separada en:

## P0 — Bloqueantes

Problemas que impiden confiar en que LumoStudy cumple su propósito.

## P1 — Muy importantes

Mejoras con alto impacto pedagógico.

## P2 — Importantes

Mejoras de calidad, precisión y experiencia.

## P3 — Limpieza

Código legacy, demos, simplificaciones y deuda técnica.

Para cada cambio propuesto indicar:

- qué problema resuelve;
- archivos implicados;
- funciones que pueden reutilizarse;
- si requiere migración de Supabase;
- si afecta datos históricos;
- dificultad aproximada;
- riesgo de regresión;
- tests necesarios.

---

# REGLA FINAL PARA CODEX / ANTI GRAVITY

No diseñes un sistema nuevo antes de comprobar si el sistema existente puede extenderse.

En particular, intenta reutilizar antes de crear nuevos motores:

- `masteryDomain`
- `unitMasteryDomain`
- `adaptiveStudyPlan`
- `courseLearningState`
- `studySessionSelector`
- `srsDomain`
- resultados existentes;
- `StudyActivityOutcome`;
- `ReviewActivityOutcome`;
- `tutorContext`;
- Spark.E;
- validadores de paquetes;
- conocimiento canónico del curso.

El objetivo no es añadir complejidad.

El objetivo es conseguir que las piezas existentes formen un ciclo pedagógico coherente:

**Identificar qué aprender**

↓

**Enseñar**

↓

**Practicar**

↓

**Comprobar sin ayuda**

↓

**Detectar debilidad**

↓

**Intervenir**

↓

**Volver a comprobar**

↓

**Programar retención**

↓

**Comprobar aplicación y conexión**

↓

**Mantener el conocimiento a largo plazo**

La auditoría debe decir claramente qué partes de ese ciclo ya existen, cuáles están conectadas y cuáles siguen faltando.