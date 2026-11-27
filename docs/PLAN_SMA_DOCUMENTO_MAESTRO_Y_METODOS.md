# Plan de evolución del sistema SMA

## Documento Maestro de Conocimiento, métodos y preguntas de examen

**Estado:** especificación para revisión y aprobación. Todavía no se implementan los cambios descritos aquí.

**Alcance:** únicamente el nuevo sistema de exámenes SMA. El sistema de aprendizaje existente permanece separado y sin cambios.

---

## 1. Decisión principal

SMA no debe enviar nuevamente todos los documentos originales a la IA cada vez que se agregue un método.

La unidad debe analizarse una sola vez por cada versión de su contenido. El resultado será un **Documento Maestro de Conocimiento de Unidad SMA**. Los métodos de evaluación utilizarán ese documento maestro para crear sus propias preguntas.

El Documento Maestro no será un archivo TXT ni un documento visible para el estudiante. Será un registro estructurado, versionado y guardado en la base de datos de SMA.

La idea central será:

```text
Documentos originales de la unidad
        ↓
Análisis maestro de SMA, una sola vez
        ↓
Documento Maestro de Conocimiento SMA
        ↓
Método seleccionado
        ↓
Preguntas integradoras
        ↓
Examen mostrado en Tutor Spark · Modo examen
```

---

## 2. Qué queda fuera del alcance

SMA no modificará:

- Flashcards.
- Quiz Adaptativo.
- LumoArcade.
- Repasos SRS.
- Guía y Esquema.
- El Tutor Spark normal.
- Los paquetes de estudio de las lecciones.
- El sistema de aprendizaje que ya utiliza los conceptos procesados.

El sistema antiguo de exámenes queda eliminado. Todos los exámenes nuevos pertenecen a SMA.

El Documento Maestro de SMA no reemplaza los datos de aprendizaje existentes ni los convierte en la fuente principal del examen.

---

## 3. Nombre de las partes del sistema

Para evitar confusiones, se utilizarán estos nombres:

### 3.1 SMA

Es el sistema completo de exámenes. Administra la preparación de la unidad, los métodos, las preguntas, las sesiones, las respuestas y la corrección.

### 3.2 Documento Maestro de Conocimiento de Unidad SMA

Es el conocimiento estructurado y reutilizable de una unidad completa. Se genera a partir de todas las lecciones de esa unidad.

También puede llamarse internamente **SMA Unit Master**.

### 3.3 Método pedagógico

Es una forma concreta de evaluar. El primer método será el **Método del Caso Integrado**. En el futuro podrán agregarse otros métodos sin modificar el núcleo de SMA.

### 3.4 Paquete de examen

Es el examen concreto creado por un método. Contiene el caso, las preguntas, las referencias, las rúbricas y la cobertura evaluada.

El Documento Maestro y el Paquete de Examen son cosas diferentes:

```text
Documento Maestro = conocimiento reutilizable de la unidad
Paquete de Examen = preguntas concretas creadas por un método
```

---

## 4. Fuentes que utilizará SMA

### 4.1 Fuente principal: documentos originales

El Documento Maestro se generará usando como autoridad principal el contenido completo de los TXT originales de todas las lecciones de la unidad.

Esto evita que un concepto importante quede fuera únicamente porque el sistema anterior no lo clasificó correctamente.

SMA deberá leer:

- Todas las lecciones de la unidad.
- Todos los materiales originales listos.
- El texto completo de cada material.
- Los fragmentos originales asociados a cada material.

### 4.2 Datos auxiliares

También podrá utilizar como orientación secundaria:

- Conceptos procesados.
- Evidencias de esos conceptos.
- Relaciones entre conceptos.
- Referencias que ya existen en la base de conocimiento del curso.

Estos datos ayudan a ordenar y relacionar la información, pero no pueden eliminar ni contradecir una idea presente en los TXT originales.

### 4.3 Lo que SMA no hará

SMA no utilizará únicamente los conceptos procesados para decidir qué entra en el examen.

Tampoco tratará el `StudyPackage` de una lección como si fuera el conocimiento completo de la unidad. Ese paquete pertenece al sistema de aprendizaje y puede tener objetivos distintos.

---

## 5. Cuándo se genera el Documento Maestro

La generación se activa únicamente al pulsar **Preparar examen**.

No se generará automáticamente:

- Al abrir la unidad.
- Al entrar a Tutor Spark.
- Al consultar el estado del examen.
- Al cargar la aplicación.
- Al agregar una lección, sin que el usuario solicite preparar el examen.

Cuando el usuario pulse el botón, SMA comprobará si existe un Documento Maestro vigente.

### 5.1 Si no existe

SMA leerá las lecciones y los TXT originales, enviará el contenido al analizador maestro y guardará el resultado.

### 5.2 Si existe y la unidad no cambió

SMA reutilizará el Documento Maestro. No volverá a enviar los tres TXT a la IA para crear otro método.

### 5.3 Si la unidad cambió

SMA detectará que la versión anterior ya no corresponde al contenido actual. Marcará el Documento Maestro y los paquetes de examen relacionados como desactualizados.

La nueva versión se generará únicamente cuando el usuario vuelva a pulsar **Preparar examen**.

---

## 6. Cómo se generan los datos reutilizables

El analizador maestro no debe crear preguntas directamente. Primero debe construir el conocimiento de la unidad.

Debe producir una respuesta estructurada que contenga, como mínimo:

### 6.1 Objetivos integradores

Qué debe poder comprender, relacionar y aplicar el estudiante al terminar la unidad completa.

No serán objetivos aislados de una sola lección, sino objetivos que representen la importancia de la unidad.

### 6.2 Conocimientos esenciales

Cada conocimiento debe indicar:

- Qué idea representa.
- Por qué es importante.
- En qué lección aparece.
- Qué otras ideas se relacionan con él.
- Qué evidencia del TXT lo respalda.
- Qué tipo de comprensión exige: explicar, relacionar, aplicar, decidir o justificar.

### 6.3 Relaciones entre lecciones

El documento maestro debe indicar qué ideas de una lección se conectan con ideas de otra.

Estas relaciones son necesarias para crear preguntas que evalúen la unidad y no conceptos aislados.

### 6.4 Ejemplos y situaciones importantes

Debe conservar ejemplos que ayuden a comprender cómo se aplica el conocimiento. Cada ejemplo debe tener una referencia al fragmento original.

### 6.5 Posibles confusiones

Cuando los documentos permitan identificar diferencias, errores frecuentes o conceptos que se pueden confundir, el maestro podrá registrarlos para que los métodos creen situaciones de evaluación más exigentes.

### 6.6 Mapa de cobertura

El mapa debe indicar qué conocimientos y relaciones esenciales deben quedar comprobados por el examen.

El mapa no debe ser una lista de palabras. Debe representar capacidades de comprensión de la unidad, por ejemplo:

- Comprender una idea central.
- Relacionar dos lecciones.
- Aplicar una estructura a un caso.
- Justificar una decisión.
- Transferir el conocimiento a una situación nueva.

---

## 7. Validación del Documento Maestro

Antes de guardarlo, SMA debe comprobar que el resultado sea confiable.

Debe verificar:

1. Que todas las lecciones de la unidad estén representadas.
2. Que cada conocimiento importante tenga una referencia original válida.
3. Que las relaciones entre lecciones existan realmente en los documentos.
4. Que no haya conocimientos inventados.
5. Que no haya elementos duplicados sin motivo.
6. Que el mapa de cobertura tenga objetivos de la unidad completa.
7. Que los datos procesados no hayan eliminado información presente en los TXT.
8. Que el contenido tenga un formato estructurado válido.
9. Que el documento tenga una versión y una huella del contenido analizado.

Si la validación falla, SMA no debe guardar un maestro incompleto como si fuera correcto.

---

## 8. Cómo se guarda el Documento Maestro

Se creará una tabla propia de SMA, separada de las tablas de aprendizaje. El nombre conceptual será:

```text
sma_exam_unit_masters
```

Cada registro representará una versión del conocimiento maestro de una unidad.

### 8.1 Datos de control

El registro debe conservar:

- Identificador del maestro.
- Curso y unidad a los que pertenece.
- Identificadores de las lecciones incluidas.
- Versión del maestro.
- Huella del contenido original.
- Versión del generador.
- Proveedor y modelo utilizado.
- Estado: listo, desactualizado o error.
- Fecha de creación.
- Fecha de actualización.
- Indicador de versión vigente.

### 8.2 Datos de conocimiento

El registro debe guardar una estructura validada con:

- Objetivos integradores.
- Conocimientos esenciales.
- Relaciones entre conocimientos.
- Ejemplos.
- Posibles confusiones.
- Mapa de cobertura.
- Referencias a lecciones.
- Referencias a materiales y fragmentos originales.

No se debe duplicar dentro del maestro todo el texto de los TXT. Se guardarán referencias a los documentos y fragmentos existentes.

### 8.3 Versiones

Nunca se debe cambiar silenciosamente un maestro que ya fue usado para un examen.

Si cambia una lección, se crea otra versión. Los exámenes anteriores continuarán vinculados a la versión del maestro que utilizaron.

---

## 9. Cómo reutilizarán el maestro los métodos

Cada método recibirá el Documento Maestro como contexto principal.

El método no recibirá automáticamente los tres TXT completos otra vez.

Recibirá:

- Objetivos de la unidad.
- Conocimientos esenciales.
- Relaciones relevantes.
- Cobertura pendiente.
- Ejemplos necesarios.
- Referencias a fragmentos originales.

Si necesita comprobar un detalle concreto, SMA recuperará únicamente los fragmentos originales relacionados con esa parte. Así se conserva la fidelidad sin volver a enviar todos los documentos en cada método.

El método podrá crear su propio paquete, pero todos los métodos trabajarán sobre la misma versión del conocimiento maestro.

```text
Un Documento Maestro
        ↓
Método del Caso Integrado
        ↓
Paquete de preguntas del caso

El mismo Documento Maestro
        ↓
Método futuro
        ↓
Paquete de preguntas del método futuro
```

---

## 10. Registro y selección de métodos

SMA conservará la arquitectura extensible ya confirmada:

- Registro de métodos.
- Contrato común.
- Selector determinista.
- Ejecutor genérico.
- Estado de sesión.
- Evaluación independiente del método.

El núcleo de SMA no debe contener un gran bloque de `switch` ni reconocer manualmente cada método.

Agregar otro método debe consistir principalmente en:

1. Crear un módulo nuevo.
2. Implementar el contrato común.
3. Declarar sus capacidades y requisitos.
4. Registrarlo.
5. Permitir que el selector lo considere.

El método nuevo utilizará el Documento Maestro, no el paquete de preguntas del método anterior.

---

## 11. Primer método: Método del Caso Integrado

El primer método recibirá el Documento Maestro y elegirá los conocimientos y relaciones más importantes para construir una situación práctica.

Debe crear:

- Un caso breve y realista.
- Una situación que no pueda resolverse solo con sentido común.
- Preguntas que obliguen a diagnosticar, decidir y justificar.
- Una cobertura relacionada con la unidad.
- Una rúbrica privada para corregir cada respuesta.
- Referencias a los fragmentos que sustentan la pregunta.

El caso no debe copiar literalmente los documentos. Debe presentar una situación nueva que obligue a transferir lo aprendido.

---

## 12. Cómo deben ser las preguntas

No habrá una cantidad fija de preguntas. El número dependerá de la cobertura esencial que deba comprobarse.

Sin embargo, el sistema debe impedir que una pregunta demasiado general pretenda cubrir toda la unidad sin exigir conocimiento real.

Las preguntas deben cumplir estas reglas:

- Evaluar la unidad, no una lección aislada.
- Integrar conocimientos de varias lecciones cuando la unidad tenga varias lecciones.
- Exigir comprensión, relación, aplicación y justificación.
- Evitar preguntas de definición simple.
- Evitar verdadero o falso.
- Evitar preguntas de opción múltiple como formato principal del primer método.
- No formular una pregunta por concepto individual.
- No repetir literalmente una pregunta de las herramientas de estudio.
- Ser claras y razonablemente breves.
- No contener la respuesta.
- No indicar cuántos elementos, fases o componentes debe recordar el estudiante.
- No incluir pistas visibles.
- Tener una rúbrica privada y trazable.

Una pregunta correcta no debe decirle al estudiante qué conceptos debe mencionar. Debe plantear un problema que le obligue a demostrar que conoce y puede conectar esos conceptos.

### 12.1 Datos que debe guardar cada pregunta

Cada interacción de examen debe conservar:

- Identificador.
- Posición.
- Tipo de interacción.
- Texto de la pregunta.
- Objetivos y cobertura que evalúa.
- Lecciones requeridas.
- Fragmentos originales relacionados.
- Rúbrica privada.
- Versión del método.
- Versión del Documento Maestro utilizada.

La rúbrica y las referencias no se muestran durante el examen.

---

## 13. Preparación con un solo clic

Para el estudiante habrá un solo botón: **Preparar examen**.

Internamente pueden existir dos etapas, pero no deben convertirse en dos decisiones ni en dos pantallas:

### Etapa interna A: conocimiento maestro

Si no existe una versión vigente, se genera y se guarda el Documento Maestro.

### Etapa interna B: preguntas del método

El método seleccionado utiliza el maestro para crear y validar el paquete de preguntas.

Cuando ambas etapas terminan, se abre directamente Tutor Spark en modo examen.

Si el Documento Maestro y el paquete ya están vigentes, no se llama a la IA para volver a generarlos.

---

## 14. Interfaz del examen

La interfaz utilizará la experiencia visual de Tutor Spark, sin alterar el Tutor normal.

Debe mostrar claramente:

- `Tutor Spark.E · Examen SMA`.
- `Modo examen`.
- Nombre de la unidad.
- Caso o contexto breve.
- Una pregunta clara.
- Campo para responder con texto.
- Botón para enviar la respuesta.

Durante la preparación no se mostrarán selecciones de métodos ni opciones de personalización.

Durante la pregunta no se mostrarán pistas, rúbricas ni referencias originales.

---

## 15. Guardado del paquete de examen

El Documento Maestro no reemplaza al paquete del examen.

El paquete debe guardar:

- Identificador del maestro utilizado.
- Versión del maestro.
- Método utilizado.
- Versión del método.
- Caso.
- Preguntas.
- Cobertura.
- Rúbricas.
- Referencias de origen.
- Proveedor y modelo.
- Huella del contenido.
- Versión del paquete.

Las respuestas y evaluaciones se guardarán en las tablas propias de sesiones SMA:

- Intentos.
- Respuestas.
- Evaluaciones.

Esto permite reconstruir qué conocimiento se evaluó y con qué versión del método.

---

## 16. Cambios de contenido e invalidación

Cuando se agregue, elimine o modifique una lección o un TXT:

1. SMA recalcula la huella de la unidad.
2. El Documento Maestro actual queda desactualizado.
3. Los paquetes de examen basados en él quedan desactualizados.
4. Los intentos anteriores conservan su versión histórica.
5. No se hace una llamada automática a la IA durante la edición.
6. La nueva extracción ocurre al pulsar nuevamente `Preparar examen`.

Esto evita gastar tokens sin que el usuario lo solicite y evita que un examen viejo se interprete con conocimiento nuevo.

---

## 17. Partes del código que se deberán modificar

La implementación posterior debe respetar módulos pequeños y separados.

### 17.1 Backend SMA

Crear o separar módulos para:

- Tipos del Documento Maestro.
- Carga de fuentes originales.
- Generación del maestro.
- Validación del maestro.
- Persistencia del maestro.
- Control de versiones.
- Invalidación.
- Integración del maestro con el registro de métodos.

### 17.2 Método del Caso Integrado

Modificarlo para que reciba el Documento Maestro y fragmentos seleccionados, en lugar de volver a recibir todos los documentos completos en cada generación.

Debe mantener su contrato común, su rúbrica y su trazabilidad.

### 17.2.1 Método de Síntesis de Parejas

Agregarlo mediante el mismo contrato común. Debe recibir el Documento Maestro, cruzar conceptos de distintas lecciones, crear dos alternativas defendibles y conservar en privado la respuesta correcta, su justificación y las referencias utilizadas.

El método no debe conocer los TXT originales ni modificar el selector, el runner o el núcleo de SMA.

### 17.3 Runtime y rutas

El flujo de `Preparar examen` debe:

1. Cargar la unidad.
2. Obtener o crear el Documento Maestro vigente.
3. Seleccionar el método.
4. Generar el paquete.
5. Guardarlo.
6. Devolver el examen listo para abrir el chat.

La consulta del estado no debe generar IA.

### 17.4 Base de datos

Crear una migración nueva para la tabla del Documento Maestro y agregar al paquete la referencia a su versión.

Las tablas del sistema de aprendizaje no se deben modificar.

### 17.5 Interfaz

Actualizar únicamente el modo `Tutor Spark.E · Examen SMA` para reflejar el estado de preparación, sin cambiar Tutor normal.

---

## 18. Fases de implementación

La implementación se dividirá en fases pequeñas:

### Fase 1: modelo y persistencia

- Definir los tipos del maestro.
- Crear la migración.
- Crear el repositorio.
- Probar versiones, estados y huellas.

### Fase 2: generación y validación

- Crear el analizador maestro.
- Crear el esquema estructurado.
- Validar cobertura, referencias y lecciones.
- Comprobar que no se guarde un maestro incompleto.

### Fase 3: integración con métodos

- Cambiar el contrato del método.
- Hacer que el Caso Integrado use el maestro.
- Evitar el envío repetido de los TXT completos.
- Mantener el registro y selector genéricos.

### Fase 4: preparación e invalidación

- Conectar el botón `Preparar examen`.
- Reutilizar maestros vigentes.
- Regenerar solo cuando cambie la unidad.
- Mantener versiones históricas.

### Fase 5: interfaz y experiencia

- Mostrar preparación en un solo flujo.
- Abrir directamente el chat al terminar.
- Mantener el identificador visible de modo examen.
- Mantener en PC la misma interfaz visual de Tutor Spark.E, cambiando solo los textos y controles indispensables del examen.

### Fase 6: pruebas reales

- Usar Storytelling con sus tres lecciones.
- Comprobar que se crea un solo maestro.
- Preparar el primer método.
- Agregar un método de prueba.
- Confirmar que el segundo método reutiliza el maestro y no vuelve a analizar los TXT completos.
- Modificar una lección.
- Confirmar que se genera una nueva versión solo al pulsar `Preparar examen`.

---

## 19. Criterios para aprobar el cambio

El sistema no se considerará terminado hasta demostrar que:

1. Los tres TXT se analizan para crear el Documento Maestro.
2. El Documento Maestro queda guardado en SMA.
3. El contenido incluye las tres lecciones.
4. Cada dato importante tiene referencias originales.
5. Un segundo método puede reutilizar el maestro.
6. El segundo método no vuelve a enviar todos los TXT mientras la unidad no cambie.
7. Una modificación de la unidad invalida el maestro.
8. La nueva versión se genera solo al pulsar `Preparar examen`.
9. Las preguntas siguen siendo integradoras, claras y sin pistas.
10. El paquete conserva la versión exacta del maestro y del método.
11. El sistema de aprendizaje no cambia.
12. Tutor Spark normal no cambia.
13. La consulta del estado no consume IA.
14. El flujo visible requiere el mínimo de clics.
15. Las respuestas y evaluaciones siguen guardándose correctamente.

---

## 20. Decisiones de implementación confirmadas

- Tabla del maestro: `sma_unit_knowledge_masters`.
- Un Documento Maestro vigente por versión del contenido de la unidad.
- Generación estructurada mediante IA, con validación estricta y reparación limitada antes de guardar.
- El maestro conserva conceptos jerarquizados, relaciones cruzadas, antipatrones, rúbricas, contextos de transferencia y referencias a los fragmentos originales.
- Los métodos reciben únicamente el Documento Maestro; no reciben nuevamente los TXT completos.
- Primeros métodos registrados: Método del Caso Integrado y Síntesis de Parejas.
- Selector determinista y configurable, sin usar IA para elegir el método.
- Cada paquete conserva la versión exacta del maestro, del método, del generador y del evaluador.

La prueba real confirmó que ambos métodos reutilizan el mismo Documento Maestro sin repetir el análisis de los tres TXT mientras la unidad no cambia.

---

## Conclusión

El cambio principal consiste en separar tres niveles:

```text
Fuente original
    = TXT y fragmentos reales

Conocimiento maestro SMA
    = comprensión estructurada y reutilizable de la unidad

Método de examen
    = forma de convertir ese conocimiento en preguntas
```

Así SMA podrá crecer con nuevos métodos sin volver a gastar IA analizando toda la unidad cada vez. El documento maestro se generará por versión, se guardará de forma independiente y conservará la trazabilidad hasta los documentos originales.
