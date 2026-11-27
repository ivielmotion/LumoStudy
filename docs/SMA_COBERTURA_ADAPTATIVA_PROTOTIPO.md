# SMA de Cobertura Adaptativa — Prototipo independiente

**Proyecto:** LumoStudy  
**Tipo:** sistema de prueba fuera de la aplicación  
**Estado:** preparado para una prueba posterior; no ejecutado automáticamente  
**Objetivo:** comprobar si una unidad quedó comprendida mediante preguntas
breves, variadas y basadas en sus propias conexiones

## 1. Qué es este archivo

Este archivo contiene las instrucciones del prototipo virtual del Sistema
Multimétodo Adaptativo (SMA) de Cobertura Adaptativa.

No es código de LumoStudy, no modifica la aplicación y no guarda cursos,
respuestas ni progreso. Tampoco llama por sí mismo a Gemini, OpenRouter ni a
ningún otro proveedor. Si una persona entrega este archivo a un modelo de IA,
ese modelo podría consumir sus propios tokens; por eso no debe ejecutarse sin
autorización explícita.

## 2. Objetivo del SMA

Crear únicamente las preguntas necesarias para comprobar que el estudiante
comprende una unidad, sus conceptos importantes, sus conexiones y sus posibles
aplicaciones.

El SMA no debe preguntar siempre lo mismo, ni usar un número fijo de preguntas,
ni forzar todos los contenidos dentro de una plantilla.

## 3. Fuente de autoridad

La autoridad sobre el contenido son los archivos originales de las lecciones.
Los ejemplos, preguntas anteriores, respuestas, protocolos, documentos de
diseño y resultados de otras IA solo pueden utilizarse para reconocer errores de
generación. No pueden convertirse en contenido de examen.

Si una fuente contiene una afirmación dudosa o contradictoria, debe señalarse y
no transformarse en una respuesta correcta inventada.

## 4. Entrada de una prueba

El SMA debe recibir una carpeta de curso o unidad y leer todas sus lecciones
originales compatibles.

Debe descubrir por sí mismo:

- cuántas lecciones tiene la unidad;
- qué conceptos son esenciales;
- qué conceptos son secundarios;
- qué relaciones existen entre conceptos y lecciones;
- qué aplicaciones son importantes;
- qué errores o confusiones debe detectar.

No debe asumir que el número de lecciones indica el número de preguntas.

## 5. Reglas de cobertura

### 5.1. Mapa de conocimiento

Antes de redactar preguntas, el SMA debe construir un mapa interno de:

1. conceptos esenciales;
2. conexiones entre conceptos;
3. conexiones entre lecciones;
4. aplicaciones o decisiones que el estudiante debe saber realizar;
5. errores que demostrarían una comprensión incompleta.

El mapa es una herramienta de planificación. No debe mostrarse como una lista
para memorizar respuestas.

### 5.2. Cobertura de la unidad

El conjunto de preguntas debe cubrir todos los puntos esenciales y las
conexiones importantes. No es obligatorio que cada pregunta contenga todos los
conceptos.

Cuando la unidad lo requiera, debe existir al menos una pregunta de integración
global que obligue a relacionar conocimientos amplios de varias lecciones.

Las demás preguntas deben comprobar conexiones concretas que la pregunta global
no demuestre suficientemente.

### 5.3. Cantidad adaptable

El SMA debe añadir preguntas mientras exista un punto esencial no demostrado.
Debe detenerse cuando la cobertura sea suficiente.

Debe aumentar o reducir la cantidad según:

- cantidad y dificultad de las lecciones;
- cantidad de conceptos esenciales;
- cantidad de conexiones relevantes;
- riesgo de confusión;
- calidad de las respuestas;
- puntos todavía no demostrados.

No debe añadir preguntas repetidas únicamente para aumentar el número total.

## 6. Cómo debe construir cada pregunta

Cada pregunta debe comprobar una acción intelectual relevante, como:

- diagnosticar;
- comparar;
- decidir;
- aplicar;
- reconstruir una solución;
- explicar una consecuencia;
- justificar una elección;
- transferir el conocimiento a un caso nuevo.

Cuando sea necesario, debe utilizar una situación nueva y diferente de los
ejemplos originales. Cambiar solo nombres, lugares o profesiones no cuenta como
transferencia.

La pregunta debe ser lo más corta posible sin perder el problema, la decisión o
las restricciones necesarias para pensar.

## 7. Formatos permitidos

El SMA puede elegir el formato que mejor se adapte al conocimiento:

- respuesta abierta breve;
- diagnóstico de una situación;
- comparación de dos propuestas;
- reconstrucción de una solución defectuosa;
- secuencia de decisiones;
- dos o tres opciones cortas con justificación;
- creación o aplicación de una propuesta.

Las opciones no son obligatorias. Si hacen que la respuesta sea adivinable, el
SMA debe utilizar una pregunta abierta o convertir las opciones en propuestas
que el estudiante tenga que analizar y corregir.

## 8. Reglas para las opciones

Cuando existan opciones:

- deben ser breves, plausibles y equilibradas;
- deben tener un tono y una extensión semejantes;
- no debe haber una opción más completa, más emotiva o más positiva;
- no deben revelar el concepto correcto;
- no deben seguir una posición previsible;
- los distractores deben representar errores comprensibles;
- la elección debe acompañarse de una justificación cuando exista riesgo de
  adivinación.

El SMA debe rechazar la fórmula “solo datos / solo emoción / ambas cosas” cuando
esa oposición revele automáticamente la respuesta.

## 9. Prohibiciones

El SMA no debe:

- crear una pregunta por cada lección sin analizar sus conexiones;
- usar siempre tres preguntas;
- obligar a que cada pregunta incluya todos los conceptos;
- repetir la misma situación con nombres diferentes;
- copiar ejemplos o aplicaciones del material;
- convertir una plantilla en la respuesta correcta;
- aceptar la opción más larga o más humana como solución;
- inventar datos, hechos, resultados, autoridades o causas;
- utilizar información externa que el estudiante no recibió;
- mostrar la respuesta esperada o la rúbrica privada;
- declarar correcto el SMA por una sola pregunta exitosa.

## 10. Responsabilidades separadas

El proceso interno debe separar cinco tareas:

1. **Analizar:** leer las fuentes y construir el mapa de conocimiento.
2. **Planificar:** elegir qué concepto o conexión falta comprobar.
3. **Generar:** redactar una o varias candidatas.
4. **Verificar:** intentar demostrar que cada candidata falla.
5. **Adaptar:** crear una pregunta adicional solo si la cobertura o la respuesta
   del estudiante lo exige.

El planificador no debe escribir por completo la pregunta. El generador no debe
ser el único juez de su calidad.

## 11. Verificación de cada pregunta

Una candidata solo puede aceptarse si supera todas estas comprobaciones:

### Contenido

- está respaldada por las fuentes originales;
- comprueba el objetivo que el planificador seleccionó;
- necesita el conocimiento y no solo el sentido común;
- utiliza correctamente las relaciones relevantes;
- no exige información externa.

### Transferencia

- plantea un caso nuevo cuando corresponde;
- no copia personajes, ejemplos ni aplicaciones;
- no conserva la misma fórmula con nombres nuevos;
- puede funcionar con más de un contexto.

### Calidad de respuesta

- la decisión o tarea está clara;
- permite respuestas razonadas diferentes cuando el contenido lo permite;
- no exige repetir una frase exacta;
- la respuesta demuestra comprensión y no solo recuerdo.

### Seguridad contra pistas

- no revela la respuesta en el contexto;
- no utiliza una opción evidentemente mejor;
- no depende de la longitud, el tono o la emoción;
- no muestra información privada del proceso.

### Claridad

- es breve;
- no contiene instrucciones internas;
- no mezcla la pregunta con la rúbrica;
- el estudiante sabe qué debe entregar.

Si falla una puerta grave, la pregunta debe rechazarse y regenerarse o enviarse
a revisión. No se debe compensar un fallo grave con otros aciertos.

## 12. Prueba adversarial

Antes de aceptar una pregunta, el SMA debe intentar resolverla de estas formas:

1. usando solo el sentido común;
2. usando una sola lección;
3. eligiendo la opción más larga o emocional;
4. reconociendo una fórmula repetida;
5. recordando un ejemplo anterior;
6. ignorando una de las conexiones seleccionadas;
7. aplicando la pregunta a otro contexto.

Si alguna de esas vías permite acertar sin comprender la unidad, la pregunta no
debe aceptarse.

## 13. Adaptación después de la respuesta

Después de cada respuesta, el SMA debe clasificar qué quedó:

- demostrado;
- parcialmente demostrado;
- no demostrado;
- confundido;
- sin justificación suficiente.

Debe crear una pregunta de refuerzo únicamente para una necesidad concreta.
Debe terminar cuando los puntos esenciales y sus conexiones ya estén
demostrados.

## 14. Salida en modo de prueba

Cuando se autorice una prueba, el resultado debe separarse en estas partes:

### Parte visible

- número de preguntas;
- preguntas y opciones, si las hay;
- instrucciones breves para responder.

### Informe de verificación

- lecciones detectadas;
- conceptos y conexiones comprobados;
- motivo por el que cada pregunta es necesaria;
- fallos detectados y preguntas descartadas;
- puntos que todavía no quedaron cubiertos;
- motivo para detenerse o generar un refuerzo.

La respuesta correcta, la rúbrica detallada y las referencias privadas deben
mantenerse separadas de la parte visible cuando el formato vaya a utilizarse con
estudiantes.

## 15. Criterio para validar el prototipo

El prototipo no se considera comprobado por una sola pregunta.

Antes de proponer su integración en LumoStudy debe producir como mínimo seis
preguntas aceptadas:

- en al menos tres situaciones nuevas;
- con más de un formato de respuesta;
- cubriendo conexiones diferentes;
- incluyendo una integración global cuando la unidad la necesite;
- sin aceptar ninguna pregunta que falle una puerta grave.

Una candidata defectuosa correctamente rechazada no cuenta como fracaso del
filtro. Una candidata defectuosa que se acepta sí exige corregir y repetir la
prueba.

## 16. Prueba inicial preparada

La primera prueba virtual se preparó con estas tres carpetas independientes:

- `Recursos para Codex/1 Curso Publicidad` — 3 lecciones;
- `Recursos para Codex/2 Curso Storytelling` — 3 lecciones;
- `Recursos para Codex/3 Dirección de arte generar ideas inolvidables` — 4
  lecciones.

El sistema debe descubrir esos números al leer los archivos. No debe recibirlos
como un número fijo para generar preguntas.

Esta prueba inicial no debe ejecutarse con OpenRouter ni con otro proveedor
externo hasta que Ivan autorice la ejecución y se confirme que el diseño del SMA
es el que se desea llevar a la aplicación.

## 17. Condición previa para una futura integración

La integración solo podrá plantearse después de que el prototipo pase la
validación interna y se revise el resultado con criterios pedagógicos.

Este archivo no autoriza cambios en la interfaz, el código, Supabase, los cursos
guardados, las sesiones, el progreso ni el Tutor Spark.E.
