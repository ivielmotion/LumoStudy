# Fallas al generar la pregunta del sistema SMA

**Proyecto:** LumoStudy  
**Fecha del análisis:** 28 de agosto de 2026  
**Tipo de documento:** análisis de fallas, pruebas y requisitos  
**Estado:** informativo; no autoriza por sí solo cambios en la aplicación

## 1. Conclusión directa

Sí se encontraron fallas importantes en las pruebas realizadas con Google/NotebookLM y en los diseños experimentales para generar preguntas. Las principales fueron: repetir la misma fórmula con nombres nuevos, copiar ejemplos de las lecciones, revelar la respuesta, crear opciones desequilibradas y producir preguntas que podían responderse por sentido común.

El código SMA actual tiene una base técnica y pruebas automáticas de conexión entre sus partes, pero esas pruebas **no demuestran todavía que las preguntas reales sean pedagógicamente buenas**. No se debe afirmar que el SMA ya evita todas las fallas hasta probarlo con contenido real, sin historia contaminada y con una evaluación semántica rigurosa.

La conclusión de este documento es: las pruebas externas sirven para definir lo que el SMA no debe hacer; no son, por sí mismas, métodos aprobados de la aplicación.

## 2. Qué se estaba intentando resolver

El problema original no era simplemente “crear una pregunta que sonara bien”. Era generar una pregunta que comprobara si el estudiante:

- comprendió los conceptos de la unidad;
- entiende las relaciones entre conceptos y lecciones;
- puede aplicar ese conocimiento en una situación nueva;
- puede tomar una decisión y justificarla;
- no está acertando solo porque la opción correcta parece más humana, más larga o más razonable.

Las primeras preguntas podían parecer profesionales y relacionadas con el tema, pero muchas no demostraban comprensión real. Por eso se probaron distintos protocolos con Google/NotebookLM y se analizaron los resultados antes de fijar la arquitectura del SMA.

## 3. Separación importante de las fuentes

Para no mezclar conceptos, este documento separa tres cosas:

### 3.1. Pruebas externas con Google/NotebookLM

Fueron experimentos de diseño. Se usaron lecciones, instrucciones y documentos para descubrir qué tipos de preguntas fallaban y qué reglas podían mejorar el resultado.

No forman parte automáticamente de LumoStudy. Los nombres “Generador Universal”, “Generador Provisional”, V1, V2, V3, V4 y V5 describen experimentos o protocolos, no necesariamente componentes aprobados de la aplicación.

### 3.2. Sistema SMA dentro de LumoStudy

El SMA sí tiene una base de código propia dentro de la aplicación. Tiene un Documento Maestro, un registro de métodos, un planificador, métodos de evaluación, preparación del examen y evaluación de respuestas.

Que esos archivos existan no significa que la generación real ya haya demostrado calidad pedagógica. Parte de las pruebas del código usa un proveedor de IA simulado, es decir, una respuesta preparada para comprobar el cableado técnico.

### 3.3. Decisiones de diseño deseadas

Son las reglas que se desprenden de las conversaciones y de los errores encontrados. Deben considerarse requisitos a conservar, pero no deben confundirse con una prueba de que ya estén completamente implementadas.

## 4. Registro de las pruebas recuperadas

### Prueba 1. Primer experimento externo: “Colas Felices”

**Fuente:** historial de la conversación de diseño del SMA y documentos experimentales.  
**Tipo:** Google/NotebookLM.  
**Resultado:** rechazado.

Se pidió generar una situación sobre Clara, su perro Sombra y una organización comunitaria. La respuesta enfrentó “datos fríos” contra una historia emocional y construyó una decisión con escenario, opciones, respuesta correcta y rúbrica.

#### Problemas observados

- El resultado ya incluía casi todo el examen terminado: escenario, opciones, respuesta y rúbrica.
- El supuesto planificador estaba haciendo también el trabajo de redactar la pregunta.
- Repitió una lectura superficial del contenido.
- Inventó el nombre “Abismo de la Transparencia Cuantitativa”.
- Añadió afirmaciones no justificadas sobre Broca y Wernicke.
- La respuesta correcta se podía deducir por la oposición “datos fríos contra historia emocional”.

#### Qué demostró

La falla no podía atribuirse automáticamente solo al Documento Maestro. También podía venir del modo de generación, de las instrucciones y de la ausencia de controles contra repetición e invención.

---

### Prueba 2. Protocolo V1, pregunta sobre una interfaz de pago

**Fuente:** lecciones originales.  
**Tipo:** Google/NotebookLM con un protocolo de generación.  
**Resultado:** rechazado.

La pregunta presentaba una pantalla de confirmación de pago con un texto técnico frente a una experiencia con sonido de paquete, cinta y un gesto de celebración. Preguntaba qué opción produciría alivio o satisfacción.

#### Problemas observados

- Copió directamente el ejemplo de la lección sobre cierre de una interacción y sensación de alivio.
- Cambió la forma superficial, pero no creó una transferencia real.
- El escenario ya decía cuál era el efecto emocional buscado.
- La opción correcta quedaba prácticamente anunciada.
- El estudiante podía acertar sin dominar la relación conceptual.

#### Qué demostró

Una pregunta no es nueva solo porque se cambien el producto, el nombre o la pantalla. Debe cambiar la situación y exigir la aplicación de la relación aprendida, sin copiar el ejemplo original.

---

### Prueba 3. Protocolo V1, pregunta sobre un comité y logística

**Fuente:** lecciones originales.  
**Tipo:** Google/NotebookLM.  
**Resultado:** rechazado.

La situación trataba de automatización logística en supermercados. Una opción presentaba datos financieros y otra contaba la historia de una encargada de tienda. La pregunta pedía superar la resistencia de un comité.

#### Problemas observados

- Repitió casi literalmente la fórmula “comité + datos fríos + historia + presentación”.
- Una opción mencionaba de forma directa “tres actos” y “transformación”.
- Las demás opciones eran decisiones técnicas o incompletas.
- La respuesta podía resolverse por sentido común: elegir la opción más humana.
- No se comprobaba si el estudiante podía aplicar el principio en una estructura distinta.

#### Qué demostró

Un método puede producir texto correcto y aun así evaluar mal. La pregunta debe impedir que el estudiante gane solo identificando la opción emocionalmente más atractiva.

---

### Prueba 4. Variación sobre repartidores y aplicación de rutas

**Fuente:** pruebas posteriores con lecciones originales.  
**Resultado:** mejorada, pero todavía insuficiente.

La aplicación de seguimiento y rutas era percibida como vigilancia. Las opciones proponían medir métricas, contar la historia de un repartidor veterano que quería asistir al partido de su hija o crear un ranking de rendimiento.

#### Problemas observados

- El escenario era más variado, pero mantenía la misma lógica de datos contra historia emocional.
- La opción de la historia humana parecía automáticamente la más correcta.
- Seguía evaluándose principalmente un solo principio.
- La pregunta podía acertarse por intuición y simpatía, no por comprender la lección.

#### Qué demostró

Cambiar el contexto laboral o el personaje no basta. La variedad debe estar en el problema conceptual, la relación aplicada, la decisión, las restricciones y las consecuencias.

---

### Prueba 5. Variación sobre comercio electrónico de café

**Fuente:** pruebas posteriores con lecciones originales.  
**Resultado:** parcialmente aceptable, pero no suficiente.

Una tienda de café contaba historias emotivas de productores, pero tenía fallas en los pagos, envíos lentos y confirmaciones poco claras. Se proponían mejorar la experiencia digital, añadir más historias o sustituirlas por datos.

#### Mejoras

- Introdujo una contradicción entre la promesa emocional y la experiencia real del usuario.
- Ya no se limitó completamente a “datos contra historia”.
- El problema podía exigir una decisión de producto más completa.

#### Problemas que permanecieron

- Algunas opciones usaban directamente los conceptos o la fórmula de la lección.
- Los distractores eran incompletos o demasiado fáciles de descartar.
- La respuesta correcta seguía pareciendo la solución más completa.
- Todavía no estaba probado que exigiera comprensión profunda y transferencia.

---

### Prueba 6. Protocolo V1 contaminado por una prueba anterior

**Fuente:** historial de las pruebas externas.  
**Resultado:** inválido como comparación.

Se reutilizó una situación anterior de “Colas Felices”, Clara y Sombra aunque no pertenecía al conjunto de lecciones que debía usar la prueba V1.

#### Problemas observados

- El historial anterior contaminó el resultado.
- Las instrucciones y respuestas previas podían influir en la nueva pregunta.
- La pregunta repetía la oposición de datos y emoción.
- Las explicaciones previas podían revelar el concepto o la respuesta.

#### Corrección establecida

Las pruebas deben hacerse en un cuaderno o contexto limpio, con las fuentes seleccionadas explícitamente y sin introducir documentos, preguntas, respuestas ni instrucciones de experimentos anteriores.

#### Qué demostró

Si una prueba no está aislada, no se puede saber si el resultado provino de las lecciones, del protocolo o de la memoria de la conversación.

---

### Prueba 7. Ticket del planificador con los conceptos C03 y C11

**Fuente:** experimentos con Documento Maestro y protocolos V1/V2.  
**Resultado:** rechazado.

El planificador eligió conceptos recientes y los convirtió en una situación comercial de negociación, contratación y acuerdos medibles.

#### Problemas observados

- Reutilizó conceptos o estructuras recién usadas.
- Transformó aplicaciones del Documento Maestro directamente en escenarios.
- Impuso un ambiente corporativo y una conversación presencial.
- Organizó las opciones como “solo razón / solo emoción / ambas”, revelando la respuesta.
- El ticket ya contenía demasiada información: problema, contexto, orientación, posibles opciones y criterio de éxito.

#### Corrección establecida

El planificador debe indicar qué conocimiento y qué relación se evaluarán, además de las restricciones. El método debe convertir ese objetivo abstracto en una situación nueva. El planificador no debe escribir anticipadamente el escenario, las opciones ni la respuesta.

---

### Prueba 8. Pregunta sobre una plataforma petrolera en aguas profundas

**Fuente:** experimento externo de transferencia de contexto.  
**Resultado:** rechazado.

Se trasladó la lógica a una plataforma petrolera y se usaron tres opciones. La opción correcta incluía contexto, acción y propósito físico; las otras omitían elementos o se iban a la teoría.

#### Problemas observados

- La respuesta correcta era claramente la más completa.
- Se repitió una estructura de emergencia en una industria nueva sin demostrar que la transferencia fuera válida.
- Se inventaron o introdujeron afirmaciones técnicas y de seguridad que no estaban sustentadas por las lecciones.
- La respuesta añadió YAML, introducciones y una invitación final que no formaban parte de la pregunta.
- El formato se contaminó con explicaciones internas.

#### Qué demostró

Una situación llamativa o profesional no garantiza calidad. En temas de salud, seguridad o ingeniería, el sistema no debe inventar hechos ni convertirlos en criterios de evaluación.

---

### Prueba 9. Compilación de preguntas y sistemas experimentales

**Fuente:** `docs/experimentos-sma-notebooklm/lecciones-originales/Preguntas .md`.  
**Resultado:** material de análisis, no aprobación de métodos.

El documento reúne 14 preguntas o escenarios experimentales y los clasifica en cuatro sistemas o formatos que se probaron:

1. Método del Caso Integrado Dinámico.
2. Examen de Justificación Cruzada.
3. Flujo Conversacional Adaptativo.
4. Generador Universal SMA.

Entre los escenarios aparecen “El Silencio de Sofía”, “Crisis del Black Friday”, “App de Finanzas”, “La Sopa de RCP de Don Manuel”, “El Abuelo y las Medicinas”, “El Santuario de la Tortuga Golondrina”, “El Violonchelo Desafinado de Tomás”, “El Primo, el Tío y la Bicicleta” y “Fusión en la Central Nuclear”.

#### Interpretación correcta

Esta compilación demuestra que se exploraron diferentes formatos y contextos. No demuestra que los cuatro sean métodos aprobados de la aplicación ni que todas las preguntas hayan pasado una validación pedagógica.

También confirma el riesgo de mezclar el nombre de un protocolo, un método de evaluación y un generador de texto como si fueran la misma cosa.

---

### Prueba 10. Protocolos V2, V4 y V5

**Fuente:** documentos experimentales de `docs/experimentos-sma-notebooklm`.  
**Resultado:** reglas útiles de diseño; no prueba de producción.

Los protocolos intentaron corregir las fallas anteriores.

#### Cambios introducidos

- Usar únicamente las lecciones originales seleccionadas.
- Crear tres preguntas independientes y no repetir la misma situación.
- Variar problema, decisión, restricciones, consecuencias, personas afectadas y relación conceptual.
- Separar conceptos de ejemplos y aplicaciones concretas.
- Crear opciones plausibles, profesionales y de longitud equilibrada.
- Prohibir pistas, nombres explícitos de conceptos y respuestas visibles.
- Crear primero una solución correcta y después distractores que fallen por un solo error conceptual.
- Mezclar la posición de la opción correcta.
- Rechazar y regenerar una pregunta cuando fallara una regla.
- Comprobar superficialidad, necesidad del conocimiento, pistas, equilibrio, realismo y novedad.
- Prohibir la plantilla repetida de “muchos datos y poca emoción”.
- Evitar que las opciones fueran “solo historia / solo datos / ambas cosas”.

#### Limitación

Estas reglas son una buena especificación de calidad, pero escribirlas en un protocolo no demuestra que Google/NotebookLM ni el código del SMA las cumplan siempre. Deben convertirse en validaciones observables y pruebas repetibles.

---

### Prueba 11. Comparación entre TXT original y Documento Maestro

**Fuente:** análisis del historial y de los experimentos.  
**Resultado:** conclusión causal todavía no cerrada.

En una comparación inicial, el TXT original pareció producir preguntas más variadas que el Documento Maestro. Sin embargo, al cambiar también el protocolo, las instrucciones y el contexto de la prueba, esa comparación no permitía atribuir la causa solo al Documento Maestro.

En pruebas posteriores, incluso usando lecciones originales, aparecieron fórmulas repetidas. Por ello, el problema podía estar en el generador, el planificador, las restricciones o la forma de evaluar la salida.

#### Prueba necesaria para cerrar la causa

Comparar TXT original y Documento Maestro usando exactamente:

- el mismo modelo;
- el mismo protocolo;
- el mismo número de preguntas;
- la misma dificultad;
- el mismo conjunto de relaciones;
- el mismo validador;
- un contexto limpio para cada ejecución.

Sin esa comparación controlada, no es correcto afirmar que el Documento Maestro sea el único culpable.

---

### Prueba 12. Test técnico del método Caso Integrado

**Archivo:** `server/scripts/testSmaCaseMethod.ts`.  
**Tipo:** prueba automática sintética con un proveedor de IA simulado.  
**Resultado registrado:** correcto en la conexión técnica.

La prueba verifica que:

- el paquete de fuentes y el Documento Maestro se construyen una vez;
- existen dos métodos registrados;
- el selector determinista puede alternar entre los métodos;
- el método Caso Integrado recibe el Documento Maestro y no vuelve a recibir el TXT;
- el método puede preparar una interacción;
- la evaluación de una respuesta devuelve una puntuación;
- el segundo método también puede preparar y evaluar.

#### Qué sí demuestra

Demuestra que las partes principales pueden conectarse técnicamente y que el método conserva la separación entre fuente, preparación y evaluación.

#### Qué no demuestra

- No demuestra que la pregunta generada por un modelo real sea novedosa.
- No demuestra que no copie ejemplos.
- No demuestra que los distractores sean buenos.
- No demuestra que el estudiante necesite conocer la lección para responder.
- No demuestra que el resultado sea correcto en cursos reales.

---

### Prueba 13. Test técnico del Planificador SMA

**Archivo:** `server/scripts/testSmaPlanner.ts`.  
**Tipo:** prueba automática sintética con proveedor simulado.  
**Resultado registrado:** correcto en la coordinación técnica.

La prueba verifica que:

- el planificador puede incluir los dos métodos compatibles;
- el paquete registra `sma_planner`;
- se conservan los identificadores `integrated_case` y `pair_synthesis`;
- se crean dos bloques y dos interacciones;
- cada interacción conserva el método que la generó;
- se mantiene la cobertura y la versión del Documento Maestro.

#### Qué sí demuestra

Demuestra que el planificador organiza la participación de métodos y que el origen de cada pregunta puede quedar identificado.

#### Qué no demuestra

No demuestra que el planificador haya elegido el mejor objetivo pedagógico ni que las preguntas resultantes sean de alta calidad. La prueba usa datos controlados y no una evaluación real de las salidas de un modelo.

---

### Prueba 14. Lint, pruebas técnicas y compilación registrados históricamente

**Fuente:** registro histórico de la conversación técnica.  
**Resultado registrado:** correcto en ese momento.

Se registró la ejecución de lint, `test-sma-planner`, `test-sma-case-method` y build sin errores.

#### Precaución

Ese registro es histórico y estaba relacionado con cambios que quedaron sin aprobar en el espacio de trabajo. No debe presentarse como una validación actual ni como una prueba de calidad pedagógica. Tampoco reemplaza una prueba con cursos guardados, persistencia, recarga, sesión, caché y Tutor funcionando en la aplicación real.

## 5. Lista completa de fallas observadas o riesgos descubiertos

### A. Fallas de contenido y comprensión

1. **Variación superficial:** se cambia el nombre, la industria o el escenario, pero la lógica de la pregunta permanece igual.
2. **Fórmula repetida:** demasiadas preguntas reducidas a “datos técnicos contra historia emocional”.
3. **Copia del ejemplo:** el escenario nuevo conserva los personajes, la estructura o la aplicación del ejemplo original.
4. **Copia de aplicaciones del Documento Maestro:** una aplicación ya escrita se convierte directamente en examen.
5. **Cobertura estrecha:** se evalúa repetidamente una sola relación y se dejan fuera otros conocimientos importantes.
6. **Pregunta de sentido común:** el estudiante puede responder sin estudiar, eligiendo la opción más completa o más humana.
7. **Transferencia falsa:** usar una industria llamativa no prueba que el estudiante pueda transferir el concepto.
8. **Objetivo mal definido:** no queda claro qué diferencia a una comprensión completa de una incompleta.
9. **Situación irrelevante:** la historia es atractiva, pero no exige el conocimiento que supuestamente se evalúa.
10. **Repetición entre preguntas:** se cambia el texto, pero se usa otra vez la misma relación, decisión o estructura.

### B. Fallas de opciones y respuestas

11. **Respuesta correcta obvia:** es la más larga, detallada, positiva, humana o completa.
12. **Distractores absurdos:** una opción es irresponsable, fría, ridícula o claramente incompleta.
13. **Opciones desequilibradas:** cambia mucho la longitud, el tono o el nivel de detalle.
14. **Pista conceptual:** la opción correcta menciona literalmente el nombre del concepto o la estructura estudiada.
15. **Patrón previsible:** la respuesta correcta siempre aparece en la misma posición o tiene la misma forma.
16. **Opciones de caricatura:** se presentan como extremos “solo razón / solo emoción / ambas”, haciendo visible la respuesta.
17. **Evaluación incompleta:** se evalúa únicamente marcar una opción, aunque la comprensión real requiere justificar la decisión.
18. **Rúbrica contaminada:** la explicación, la respuesta correcta o el criterio privado terminan visibles para el estudiante.

### C. Fallas del flujo de generación

19. **Planificador y método mezclados:** el planificador decide el escenario y redacta la pregunta en vez de definir solo el objetivo y las restricciones.
20. **Método mal entendido:** se confunde el método de evaluación con el archivo o función que ejecuta la generación.
21. **Generador sin límites:** una función de generación puede producir texto correcto en apariencia, pero sin controles de novedad, cobertura o pistas.
22. **Un solo método para todo:** usar siempre la misma forma de preguntar reduce la capacidad de medir diferentes tipos de comprensión.
23. **Selección de conceptos recientes:** el planificador puede volver a escoger algo ya usado si no existe un historial de cobertura y repetición.
24. **No separar fuente, plan y salida:** se vuelve imposible saber si la falla nació en el contenido, en la decisión de qué evaluar o en la redacción.
25. **No conservar versiones:** sin versión de método, generador, evaluador y Documento Maestro, no se puede reproducir una pregunta anterior.

### D. Fallas de pruebas y datos

26. **Contaminación por historial:** una conversación o respuesta anterior influye en una prueba nueva.
27. **Comparación sin control:** se cambia la fuente y el protocolo al mismo tiempo.
28. **Confundir prueba técnica con prueba pedagógica:** que el código termine sin errores no significa que la pregunta sea buena.
29. **Proveedor simulado:** una prueba con respuestas preparadas no verifica el comportamiento de la IA real.
30. **Muestra insuficiente:** una sola pregunta correcta no prueba que el sistema sea consistente.
31. **No medir rechazo y regeneración:** si una pregunta falla, el sistema debe detectarlo y no mostrarla simplemente.
32. **No revisar la pregunta visible:** la salida interna puede ser correcta, pero el Tutor podría mostrar explicaciones, pistas o datos privados.
33. **No comprobar persistencia:** preparar un paquete en memoria no demuestra que se conserve bien al recargar o volver a abrir un curso.

### E. Fallas por contenido inventado

34. **Afirmaciones externas no sustentadas:** por ejemplo, usar precisión neurocientífica que no está en las lecciones.
35. **Antipatrones inventados:** poner un nombre nuevo a una idea que el material no define.
36. **Contextos técnicos peligrosos:** salud, seguridad o ingeniería pueden introducir hechos falsos y criterios de evaluación inseguros.
37. **Escenario adornado:** añadir YAML, explicaciones, invitaciones o comentarios internos que no deben llegar al estudiante.

## 6. Qué queremos evitar definitivamente en el SMA

El SMA no debe mostrar una pregunta si ocurre cualquiera de estas situaciones:

- copia un ejemplo o una aplicación del material;
- conserva la misma plantilla con nombres nuevos;
- deja la respuesta correcta evidente;
- permite acertar por sentido común sin usar el contenido;
- usa opciones absurdas o desequilibradas;
- revela el método, el concepto, la respuesta o la rúbrica;
- evalúa una relación que ya se repitió sin justificación;
- agrega hechos que no están respaldados por la fuente;
- mezcla el escenario con la respuesta privada;
- incumple el formato que Tutor Spark.E debe mostrar;
- no permite identificar qué conocimiento y qué método originaron la pregunta.

## 7. Qué debe hacer el SMA

### 7.1. Documento Maestro

Debe organizar el conocimiento de la unidad: conceptos, relaciones, errores comunes, profundidad esperada, contextos de transferencia y referencias a las lecciones originales.

El Documento Maestro aporta conocimiento estructurado. No debe escribir directamente la pregunta final.

### 7.2. Planificador SMA

Debe decidir:

- qué relación o conocimiento se evaluará;
- qué nivel de comprensión se necesita;
- qué método es compatible;
- qué restricciones debe respetar la pregunta;
- qué contenidos o estructuras deben evitarse por repetición.

No debe decidir el texto final, las opciones visibles ni la respuesta correcta.

### 7.3. Registro de métodos

Debe contener los métodos disponibles y sus versiones. Un método define la forma de evaluar: por ejemplo, un caso integrado o una síntesis de pares.

El registro permite que el SMA sepa qué métodos existen, cuáles están activos y qué reglas tiene cada uno. No es lo mismo que un “generador universal” independiente.

### 7.4. Método seleccionado

Debe recibir el Documento Maestro y el objetivo abstracto del planificador. Después debe crear la interacción concreta según sus reglas.

En palabras sencillas: el planificador decide **qué comprensión se quiere comprobar** y el método decide **cómo convertir esa comprobación en una pregunta**.

### 7.5. Generación de la pregunta

La generación puede ser una función interna del método, siempre que su responsabilidad esté clara. No es obligatorio crear otro sistema independiente solo para redactar el texto.

La salida visible puede incluir escenario, pregunta, opciones e instrucciones. La salida privada debe conservar la respuesta correcta, las referencias, el objetivo y la rúbrica.

### 7.6. Validador

Antes de mostrar la pregunta, debe comprobar como mínimo:

- cobertura del objetivo;
- ausencia de copia directa;
- novedad del escenario y de la estructura;
- ausencia de pistas;
- equilibrio de opciones;
- plausibilidad de distractores;
- necesidad real del conocimiento;
- formato limpio;
- separación entre información visible y privada.

Si falla una regla, la pregunta debe rechazarse y regenerarse o enviarse a revisión. No debe mostrarse automáticamente.

### 7.7. Tutor Spark.E

Debe mostrar la pregunta preparada y recibir la respuesta del estudiante. No debe decidir por su cuenta qué conocimiento evaluar ni cambiar la rúbrica privada.

## 8. Separación de responsabilidades, en una sola línea

**Documento Maestro aporta el conocimiento → Planificador decide qué comprobar → Método define cómo comprobarlo → Generador crea el texto concreto → Validador decide si puede mostrarse → Tutor Spark.E lo presenta.**

La línea anterior describe la arquitectura deseada. No significa que cada parte sea actualmente perfecta ni que todos los controles estén demostrados con IA real.

## 9. Estado actual del código SMA

En el proyecto existen archivos propios para el subsistema SMA dentro de `server/sma/`. Entre ellos están:

- `methodRegistry.ts`: mantiene en memoria los métodos disponibles.
- `methodPlanner.ts`: coordina qué métodos compatibles participan en un examen.
- `methodSelector.ts`: aplica la selección configurada.
- `methodContract.ts`: define el contrato común que deben respetar los métodos.
- `methods/caseIntegratedMethod.ts`: método de Caso Integrado.
- `methods/pairSynthesisMethod.ts`: método de Síntesis de Pares.
- `masterGenerator.ts` y `masterRepository.ts`: creación y reutilización del Documento Maestro.
- `runtime.ts`: coordina la preparación y la evaluación.
- `routes.ts`: expone el flujo del SMA a la aplicación.

El registro actual conecta dos métodos: **Caso Integrado** y **Síntesis de Pares**. Eso es evidencia de una base técnica, no una prueba de que ya exista una tercera técnica de generación de preguntas ni de que los nombres experimentales de Google formen parte de la aplicación.

Los archivos de pruebas técnicas comprueban principalmente que los componentes se conectan, conservan identificadores y pueden preparar/evaluar interacciones. No comprueban por sí solos la calidad semántica de cada pregunta.

## 10. Requisitos de aceptación para considerar buena una pregunta

Una pregunta SMA debería pasar todas estas comprobaciones:

| Comprobación | Debe ocurrir |
|---|---|
| Objetivo | Se puede decir exactamente qué conocimiento o relación se evalúa. |
| Necesidad | Sin estudiar la unidad, la respuesta no se puede justificar bien. |
| Transferencia | El contexto es nuevo, pero sigue siendo válido para el contenido. |
| No copia | No repite ejemplos, nombres ni la estructura superficial de una lección. |
| Variedad | No repite automáticamente el problema, método, relación o plantilla anterior. |
| Decisión | Existe una decisión o tarea central, no varias preguntas mezcladas. |
| Opciones | Si hay opciones, todas son plausibles, equilibradas y profesionales. |
| Distractores | Cada distractor falla por un error conceptual identificable, no por ser absurdo. |
| Pistas | No se revela el concepto, la respuesta ni la opción correcta. |
| Fuente | No aparecen hechos inventados o innecesarios. |
| Rúbrica | La respuesta esperada y el criterio de evaluación permanecen privados. |
| Formato | Tutor Spark.E recibe solamente lo que debe ver el estudiante. |
| Trazabilidad | Quedan registrados objetivo, método, versión y referencias. |

Si una de estas comprobaciones falla, la pregunta debe considerarse fallida aunque su redacción sea bonita.

## 11. Pruebas que todavía faltan

Para afirmar que el SMA funciona en la aplicación real todavía hace falta:

1. Ejecutar el Caso Integrado con IA real y contenido real de un curso.
2. Ejecutar Síntesis de Pares con IA real y contenido real.
3. Revisar la pregunta visible, no solo el resultado interno.
4. Medir copia, repetición, pistas, equilibrio y necesidad del conocimiento.
5. Probar varias preguntas dentro del mismo examen y entre exámenes.
6. Comprobar que el historial impida repetir relaciones y estructuras recientes.
7. Comparar de forma controlada TXT original frente a Documento Maestro.
8. Comprobar rechazo y regeneración de preguntas defectuosas.
9. Verificar que la rúbrica y la respuesta correcta nunca lleguen a Tutor Spark.E.
10. Probar cursos guardados, recarga, caché, sesión, persistencia y evaluación real.
11. Confirmar que las modificaciones actuales del espacio de trabajo estén aprobadas antes de tratarlas como versión definitiva.

## 12. Estado de las decisiones

### Confirmado como objetivo de diseño

- El SMA debe evaluar comprensión y aplicación, no repetición literal.
- El Documento Maestro es una fuente estructurada y reutilizable.
- El planificador no debe redactar por completo la pregunta final.
- Los métodos deben tener responsabilidades claras y versiones identificables.
- Las preguntas deben evitar copia, pistas, fórmulas repetidas y respuestas obvias.
- La respuesta correcta y la rúbrica deben permanecer privadas.
- Las preguntas deben conservar trazabilidad del objetivo, método y fuente.
- La selección de métodos debe ser controlable y reproducible.

### Experimental o no aprobado como componente definitivo

- “Generador Universal de Preguntas SMA”.
- “Generador Provisional”.
- “Sistema Pro” como nombre de un componente de la aplicación; fue el nombre de una conversación de trabajo.
- Protocolos V1, V2, V3, V4 y V5 como si fueran métodos distintos.
- “Decisión aplicada con justificación” como método general definitivo.
- Los cuatro sistemas de la compilación de preguntas como arquitectura final.

### Todavía no demostrado

- Que el SMA real genere preguntas consistentemente novedosas.
- Que la IA real respete todas las reglas sin un validador fuerte.
- Que el Documento Maestro mejore por sí solo la calidad.
- Que las preguntas puedan evaluarse correctamente en todos los tipos de contenido.
- Que las pruebas técnicas sintéticas representen el comportamiento de producción.

## 13. Recomendación final

No conviene crear ahora otro sistema ambiguo con un nombre nuevo. Conviene conservar el SMA como un sistema con responsabilidades separadas:

1. Documento Maestro: organiza el conocimiento.
2. Planificador: decide qué comprensión evaluar.
3. Método: define cómo evaluarla.
4. Generación interna del método: redacta la pregunta concreta.
5. Validador: rechaza preguntas defectuosas.
6. Tutor Spark.E: muestra la pregunta.

La prioridad debe ser convertir las fallas descubiertas en pruebas automáticas y criterios de rechazo. La arquitectura técnica puede estar bien conectada y aun así producir malas preguntas si no se verifica la calidad real de la salida.

## 14. Nota de alcance y honestidad

Este documento reúne la evidencia recuperable del historial de la conversación de trabajo del SMA, los documentos experimentales guardados en el proyecto y las pruebas técnicas registradas. No afirma haber visto conversaciones externas que no estén presentes en ese historial o en archivos del proyecto.

Cuando se indica “resultado registrado”, se distingue entre:

- una prueba externa observada en Google/NotebookLM;
- una prueba técnica sintética del código;
- una conclusión de diseño;
- una hipótesis que todavía necesita validación.

Esa separación es necesaria para no convertir una demostración de conexión técnica en una promesa de calidad pedagógica.
