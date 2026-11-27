# Plan técnico de implementación: SMA 1 con MIL

**Proyecto:** LumoStudy  
**Estado:** plan preparado para ejecución posterior  
**Alcance:** únicamente SMA 1 y su integración con el Motor de Ideas Limpias (MIL)  
**No incluye:** SMA 2, eliminación del SMA actual ni cambios al sistema normal de aprendizaje

## 1. Objetivo

Construir la primera versión funcional de SMA usando MIL como motor de
generación de preguntas.

La pregunta debe nacer de la comprensión estructurada de la unidad, exigir
aplicación real del conocimiento y llegar a Tutor Spark.E sin mostrar conceptos
internos, respuesta correcta, rúbrica ni referencias privadas.

La IA no decidirá libremente todo el examen. El sistema preparará primero una
orden precisa y la IA se ocupará de redactar la situación y la pregunta dentro
de esa orden.

## 2. Decisiones confirmadas que este plan debe respetar

1. SMA 1 será la primera versión que se probará. No se creará todavía SMA 2.
2. SMA 1 empezará con **Método del Caso Integrado + MIL**.
3. MIL usará el Documento Maestro y no volverá a leer los TXT completos para
   cada pregunta.
4. Más adelante se autoriza una validación controlada con IA real, aunque esa
   validación consumirá tokens.
5. Los cuatro puntos aprobados anteriormente se conservan. MIL se integra en
   la generación de la pregunta; no reemplaza el Documento Maestro, la
   trazabilidad, las versiones, la persistencia ni Tutor Spark.E.
6. El SMA normal de aprendizaje y el Tutor normal no se modifican.

## 3. Qué significa MIL dentro de SMA 1

MIL no será una aplicación separada ni un nuevo sistema que decida todo.

Dentro de SMA 1 tendrá dos etapas lógicas:

### Etapa MIL 1: digestión de la idea

El sistema toma del Documento Maestro solamente los elementos que el
Planificador decidió evaluar:

- conceptos objetivo;
- relación entre conceptos;
- error o confusión relevante;
- referencias originales;
- contexto de transferencia permitido.

Esta etapa no volverá a enviar los TXT completos a la IA. En la primera versión
se construirá como una especificación estructurada desde el Documento Maestro,
sin una segunda llamada de IA por pregunta.

### Etapa MIL 2: creación de la pregunta

MIL recibe esa especificación y crea:

- una situación nueva e independiente para cada pregunta;
- un problema que no se resuelva solamente con sentido común;
- una decisión central;
- tres alternativas plausibles y equilibradas;
- una instrucción para elegir y justificar;
- una rúbrica privada;
- una referencia privada de la respuesta esperada.

MIL puede decidir la redacción y la forma visible de la pregunta dentro del
método. No puede cambiar el conocimiento objetivo que el Planificador fijó.

## 4. Flujo definitivo de SMA 1

```text
Usuario pulsa «Preparar examen»
        ↓
SMA carga la unidad y sus lecciones
        ↓
Obtiene o crea el Documento Maestro vigente
        ↓
Planificador SMA crea la ficha de evaluación
        ↓
Caso Integrado selecciona la forma de interacción
        ↓
MIL construye la idea limpia desde la ficha y el maestro
        ↓
MIL redacta preguntas independientes con una llamada de IA
        ↓
Reglas automáticas comprueban errores graves
        ↓
SMA guarda el paquete privado y la versión
        ↓
Tutor Spark.E recibe solamente la parte visible
```

No habrá un “revisor de IA” que genere otra llamada después de cada pregunta.
La prevención principal estará antes de la llamada: objetivo, relación,
confusión, contexto, restricciones y formato estarán definidos de antemano.

## 5. Responsabilidad de cada parte

### Documento Maestro

Es la representación estructurada y versionada de la unidad completa. Debe
seguir teniendo como autoridad los documentos originales y conservar:

- conocimientos esenciales;
- relaciones entre lecciones;
- posibles errores de comprensión sustentados por la fuente;
- cobertura;
- referencias a fragmentos originales;
- contextos de transferencia seguros.

No contiene preguntas de examen.

### Planificador SMA

Crea una **Ficha de Evaluación** antes de llamar a MIL. La ficha debe indicar:

- `conceptIds` objetivo;
- relación o puente que debe demostrarse;
- acción cognitiva: diagnosticar, relacionar, decidir, aplicar o justificar;
- contexto de transferencia permitido;
- confusión que debe poder distinguirse;
- estructuras y ejemplos que no se pueden copiar;
- nivel de dificultad;
- método activo: `integrated_case`;
- generador activo: `mil`.

No redacta el escenario, las opciones ni la respuesta.

### Método del Caso Integrado

Define la interacción de SMA 1: una situación breve y autosuficiente, una
decisión central, tres alternativas plausibles y una justificación escrita.
Cada pregunta tiene su propio escenario; no existe un caso general compartido.

Durante SMA 1 será el único método activo del examen. El código de Síntesis de
Parejas puede permanecer preparado para una fase posterior, pero no participará
en el flujo inicial de SMA 1.

### MIL

Genera cada situación, sus tres alternativas y la pregunta concreta a partir de
la Ficha de Evaluación y del Documento Maestro seleccionado.

MIL no recibe los TXT completos, no inventa los conceptos objetivo y no decide
por sí solo qué parte de la unidad se examina.

### Reglas automáticas

Son una barrera de seguridad, no el diseñador pedagógico. Deben detener el
paquete si detectan errores comprobables como:

- JSON o estructura incompleta;
- conceptos o referencias inexistentes;
- pregunta vacía o repetida;
- caso general compartido o preguntas dependientes de la misma historia;
- copia literal o coincidencia excesiva con fragmentos originales;
- plantilla repetida de datos, cifras o tablas contra historia o emoción;
- opciones desiguales, obvias o con pistas;
- nombre del concepto o respuesta revelada;
- rúbrica o respuesta privada en la parte pública;
- cobertura que no coincide con la ficha;
- datos privados incluidos en Tutor Spark.E.

En SMA 1 no se hará un bucle de regeneración automática para intentar corregir
una salida mala. Si la salida incumple una regla grave, no se guarda ni se
muestra; queda registrada como fallo de preparación para corregir el generador.

## 6. Archivos y responsabilidades

Antes de editar se debe volver a comprobar el estado del espacio de trabajo,
porque contiene cambios previos no aprobados. No se deben borrar ni sobrescribir
sin distinguirlos del trabajo de SMA 1.

### Archivos nuevos

#### `server/sma/questionBlueprint.ts`

Define la Ficha de Evaluación interna. Su responsabilidad será representar la
orden pedagógica que debe cumplirse antes de generar una pregunta.

No llamará a IA, no guardará en Supabase y no contendrá lógica de interfaz.

#### `server/sma/mil/milContract.ts`

Define los datos de entrada y salida de MIL:

- idea limpia;
- confusión común sustentada;
- relación objetivo;
- contexto permitido;
- pregunta visible;
- rúbrica privada;
- referencia privada;
- referencias originales;
- versión del generador.

#### `server/sma/mil/milDigest.ts`

Construye la digestión estructurada desde la Ficha de Evaluación y el Documento
Maestro. No vuelve a leer ni enviar los TXT completos.

#### `server/sma/mil/milGenerator.ts`

Hace la única llamada de generación de MIL para el paquete inicial. Recibe el
Documento Maestro reducido a los elementos necesarios y la digestión de MIL.

No selecciona libremente el objetivo del examen.

#### `server/sma/mil/milQualityRules.ts`

Contiene las comprobaciones deterministas de salida. No usará IA para juzgar la
calidad semántica.

### Archivos existentes que pueden modificarse

#### `server/sma/methodContract.ts`

Extender el contrato para que un método reciba la Ficha de Evaluación y pueda
declarar el generador utilizado, sin mezclar la generación con la persistencia.

#### `server/sma/methodPlanner.ts`

Cambiar el flujo de SMA 1 para producir una ficha y activar únicamente Caso
Integrado + MIL. No debe incluir automáticamente todos los métodos registrados.

#### `server/sma/methodSelector.ts`

Conectar el selector real al flujo de preparación o retirar la duplicación que
deje un selector utilizado únicamente por las pruebas.

#### `server/sma/runtime.ts`

Coordinar la ficha, el método Caso Integrado, MIL y el paquete final. Debe
conservar `masterId`, `masterVersion`, `methodVersion`, `generatorVersion` y
`sourceFingerprint`.

#### `server/sma/methods/caseIntegratedMethod.ts`

Dejar de pedirle a la IA que decida libremente todos los conceptos y delegar la
redacción en MIL usando la ficha preparada.

La evaluación de la respuesta seguirá separada de la generación.

#### `server/sma/masterGenerator.ts`

Solo se modificará si la prueba demuestra que el Documento Maestro no conserva
alguna información necesaria para la digestión MIL. No se cambiará su autoridad
ni se introducirán conceptos basados únicamente en Storytelling.

#### `server/sma/repository.ts`

Conservar el guardado de la pregunta, referencias, rúbrica privada, método y
versiones. La proyección pública no debe devolver datos internos de la ficha.

#### `src/smaExamTypes.ts`

Agregar los tipos internos necesarios para la ficha y, si hace falta, separar
la cobertura privada de la cobertura mínima que puede recibir el estudiante.

#### `server/sma/routes.ts`

Mantener el flujo de preparar, iniciar y responder. Verificar que las rutas no
envíen al cliente conceptos, referencias, rúbrica ni respuesta esperada.

### Archivos que no deben modificarse salvo regresión demostrada

- `src/App.tsx`;
- `server.ts`;
- Tutor Spark normal;
- Flashcards, Quiz, Arcade, SRS y progreso;
- carga y almacenamiento normal de cursos.

## 7. Tratamiento del Documento Maestro

El Documento Maestro se crea una sola vez por versión de contenido de la unidad
y se reutiliza mientras la huella de los TXT no cambie.

El flujo será:

1. Cargar todas las lecciones de la unidad.
2. Obtener el Documento Maestro vigente.
3. Si está vigente, reutilizarlo.
4. Si cambió el contenido, marcarlo desactualizado.
5. Crear una nueva versión solo al preparar un examen.
6. Construir desde él la Ficha de Evaluación y la digestión MIL.

MIL no debe provocar una segunda lectura completa de los TXT por cada pregunta.

## 8. Reglas concretas para evitar las fallas conocidas

La generación de SMA 1 debe impedir o rechazar:

- usar una aplicación del Documento Maestro como escenario literal;
- copiar frases de los TXT;
- cambiar solo nombres, industrias o personajes;
- repetir siempre “datos contra emoción”;
- hacer que la respuesta sea la opción más humana o más completa;
- permitir que el escenario revele la solución;
- crear una pregunta contestable sin conocer la unidad;
- evaluar varias cosas sin una decisión central;
- nombrar los conceptos que el estudiante debe aplicar;
- introducir información técnica no sustentada;
- mostrar la idea limpia, la confusión o la rúbrica al estudiante;
- repetir la misma relación o estructura usada recientemente.

La ficha debe registrar los patrones prohibidos antes de la llamada a MIL. Las
reglas automáticas deben bloquear las coincidencias que puedan medirse sin IA.

## 9. Formato de salida de MIL

La respuesta interna de MIL debe contener, como mínimo:

- una interacción independiente por cada ficha de evaluación;
- `title`, `stimulus`, `prompt` y tres `choices` por interacción;
- `correctChoiceId` privado por interacción;
- `conceptIds` definidos por la ficha;
- `rubric` privada;
- `referenceAnswerOutline` privada;
- `sourceFragmentIds` derivados del Documento Maestro;
- `methodId = integrated_case`;
- `generatorId = mil`;
- versión del método y del generador.

La parte pública solo debe contener título, situación, pregunta e instrucción de
respuesta. Nunca debe incluir respuesta correcta, rúbrica, referencias,
confusión común ni la ficha completa.

## 10. Pruebas automáticas sin IA real

Antes de consumir tokens se deben crear pruebas con proveedor simulado para
comprobar la lógica.

### 10.1. Prueba del contrato MIL

Debe demostrar que:

- MIL recibe la Ficha de Evaluación;
- recibe el Documento Maestro seleccionado;
- no recibe los TXT completos;
- conserva los `conceptIds` establecidos por el Planificador;
- devuelve una situación independiente, tres opciones, rúbrica y referencia privada separadas.

### 10.2. Prueba de prevención

Usar salidas preparadas que contengan:

- copia literal;
- concepto revelado;
- respuesta incluida en el enunciado;
- cobertura falsa;
- referencia inexistente;
- rúbrica pública;
- pregunta repetida;
- JSON incompleto.

Todas deben ser rechazadas sin una segunda llamada automática de IA.

### 10.3. Prueba del flujo SMA 1

Debe demostrar que:

- solo se activa Caso Integrado + MIL;
- el planificador no activa Síntesis de Parejas en la primera versión;
- se crea un paquete con un método de origen claro;
- se conservan maestro, método y generador;
- la pregunta pública no contiene datos privados.

### 10.4. Prueba de reutilización

Debe demostrar que preparar nuevamente la misma unidad sin cambios reutiliza el
Documento Maestro y no vuelve a enviar los TXT completos a MIL.

### 10.5. Prueba de invalidación

Debe demostrar que modificar una lección desactualiza el maestro y el paquete,
y que la nueva generación ocurre solo al pulsar `Preparar examen`.

## 11. Validación con IA real

Después de que las pruebas automáticas pasen y exista autorización explícita,
se probará SMA 1 con IA real usando el curso controlado de Storytelling y sus
tres lecciones originales.

La prueba debe registrar:

- modelo y proveedor;
- versión del Documento Maestro;
- huella de las fuentes;
- versión del método;
- versión de MIL;
- pregunta visible completa;
- referencias privadas;
- resultado de cada regla;
- repetición, copia, pistas y necesidad del conocimiento.

Se generarán varias preguntas o paquetes con el mismo protocolo para comprobar
que el sistema no cambia de calidad por una sola muestra.

La pregunta no se aprobará solo porque suene profesional. Debe demostrar:

- integración entre las lecciones;
- transferencia a una situación nueva;
- decisión central;
- justificación basada en el contenido;
- ausencia de copia y de respuesta evidente.

## 12. Validación profesional en la aplicación PC

No se declarará terminado con pruebas unitarias o compilación solamente.

Se debe comprobar en PC:

1. Abrir un curso ya guardado.
2. Preparar el examen sin volver a subir los TXT.
3. Confirmar que el maestro y el paquete pertenecen a la misma versión.
4. Abrir directamente Tutor Spark.E en modo examen.
5. Confirmar que el estudiante solo ve la pregunta pública.
6. Elegir una opción y justificar la decisión.
7. Confirmar la evaluación y el avance.
8. Recargar y comprobar que el intento conserva su paquete.
9. Regenerar después de cambiar una lección.
10. Confirmar que el intento antiguo no se mezcla con el paquete nuevo.
11. Verificar que Tutor Spark normal, aprendizaje y progreso no cambiaron.

La escritura real en Supabase y la comprobación de persistencia requieren la
autorización correspondiente en el momento de ejecutarlas. Si no se realizan,
el resultado se marcará como **REQUIERE VALIDACIÓN DE PERSISTENCIA**.

## 13. Control de cambios previos no aprobados

El espacio de trabajo contiene cambios anteriores relacionados con SMA que no
deben darse por aprobados automáticamente. Antes de ejecutar este plan se debe:

- registrar el estado inicial;
- identificar qué cambios pertenecen a SMA 1;
- conservar cambios ajenos;
- no restaurar ni borrar archivos de forma destructiva;
- separar el problema de la carpeta temporal de análisis si bloquea el lint;
- medir los archivos afectados antes de editar.

El plan no autoriza por sí solo a aplicar migraciones remotas, eliminar datos,
regenerar cursos reales ni modificar Supabase.

## 14. Criterios de cierre

SMA 1 solo podrá considerarse terminado cuando:

- el Documento Maestro siga siendo la fuente de verdad;
- MIL reciba el maestro y no los TXT completos por cada pregunta;
- el Planificador cree una Ficha de Evaluación antes de generar;
- Caso Integrado + MIL sea el único flujo activo inicial;
- MIL no elija arbitrariamente el objetivo pedagógico;
- las reglas conocidas de copia, pistas, repetición y filtración sean
  rechazadas;
- la pregunta visible y la información privada estén separadas;
- el paquete conserve versiones y trazabilidad;
- la prueba con IA real cubra más de una muestra;
- el curso guardado funcione sin volver a subirlo;
- la recarga, invalidación y sesión sean coherentes;
- la respuesta real se guarde y se recupere si la validación remota fue
  autorizada;
- no existan regresiones en Tutor normal ni en el sistema de aprendizaje;
- los archivos creados y modificados mantengan responsabilidades claras y
  tamaños aceptables.

Si una pregunta falla en calidad semántica, no se declarará que SMA 1 funciona.
Se registrará el fallo, se corregirá la causa en la ficha, el método o MIL y se
repetirá la prueba controlada.

## 15. Resultado esperado

El resultado de este plan no es simplemente “una pregunta que no se ve
mal”. El resultado esperado es un flujo donde:

```text
SMA decide qué comprensión comprobar.
MIL convierte esa orden en una pregunta nueva.
Tutor Spark.E solo muestra la pregunta autorizada.
```

SMA 2 queda reservado como alternativa futura si, después de esta ejecución y
de las pruebas reales, SMA 1 + MIL no alcanza la calidad requerida.
