# Propuesta de análisis: conceptos esenciales y lenguaje claro en LumoStudy

**Tipo de documento:** propuesta de análisis y viabilidad  
**Estado:** pendiente de análisis técnico; no autoriza cambios todavía  
**Objetivo:** mejorar la extracción, selección y redacción del contenido sin romper la aplicación actual.

## 1. Contexto

La aplicación actualmente recibe un documento, extrae conocimientos y después organiza esos conocimientos como:

- conceptos esenciales;
- componentes de otros conceptos;
- ejemplos o material de apoyo.

En pruebas con el mismo tema se observaron resultados como estos:

- alrededor de 13 conceptos extraídos;
- entre 5 y 7 conceptos considerados esenciales;
- 15 actividades generadas;
- varios conceptos conservados como componentes, pero sin actividad independiente.

Esto indica que el problema principal no parece estar en la pantalla ni en la cantidad fija de actividades. El punto que debe analizarse es la decisión interna que reduce y agrupa los conceptos antes de generar las actividades.

También se observó que algunas explicaciones y preguntas utilizan un lenguaje correcto, pero demasiado técnico para una persona que está aprendiendo el tema por primera vez.

## 2. Objetivo de la propuesta

Analizar cómo conseguir que LumoStudy:

1. Extraiga todos los conceptos independientes realmente presentes en el documento.
2. No fusione ideas diferentes solo porque estén relacionadas.
3. Distinga correctamente entre conceptos esenciales, componentes y apoyo.
4. Mantenga como esenciales las ideas que representen objetivos de aprendizaje independientes.
5. Use los conceptos esenciales en las actividades sin perder contenido importante.
6. Redacte las explicaciones, preguntas y respuestas con lenguaje claro, natural y fácil de entender.
7. Mantenga la precisión del documento original y las referencias de origen.

## 3. Decisiones ya tomadas

Esta propuesta no contempla:

- crear un slider;
- crear un selector manual de cantidad de conceptos;
- añadir otra capa de configuración visible;
- cambiar manualmente entre varios modos para controlar los conceptos;
- reemplazar la estructura actual de la aplicación;
- cambiar de modelo como solución principal.

La selección de conceptos debe seguir siendo automática, pero debe estar mejor fundamentada en el contenido real de la lección.

## 4. Hipótesis que Codex debe comprobar

### A. Extracción inicial

Analizar si la primera fase realmente conserva todos los conocimientos independientes o si la consolidación, los límites del análisis o la forma de resumir ya eliminan información.

Debe comprobarse especialmente si se están fusionando indebidamente:

- memoria y emoción;
- definición y propósito;
- principio general y aplicación en marcas;
- datos, contexto y narrativas;
- ejemplos, casos y conceptos teóricos.

### B. Selección de conceptos esenciales

Analizar si la regla de elegir el conjunto esencial más pequeño está reduciendo demasiado la lección.

La evaluación debe determinar si esa regla:

- conserva todos los objetivos de aprendizaje independientes;
- convierte conceptos importantes en simples componentes;
- prioriza la brevedad por encima de la cobertura;
- usa adecuadamente la importancia, el tipo y las relaciones entre conceptos.

### C. Generación de actividades

Analizar si el generador de actividades recibe suficiente información para utilizar los componentes y apoyos sin convertirlos en conceptos independientes.

También debe comprobarse si cada concepto esencial recibe una práctica suficiente y variada, sin depender únicamente de que aparezca mencionado dentro de otra pregunta.

### D. Lenguaje y claridad

Analizar las reglas que actualmente piden un lenguaje profesional, términos técnicos y explicaciones muy breves.

La propuesta es estudiar si pueden ajustarse para que el resultado use:

- palabras comunes;
- frases cortas;
- una sola idea principal por explicación;
- definición sencilla del término técnico cuando sea necesario;
- ejemplos cotidianos;
- preguntas naturales, no mecánicas;
- precisión sin lenguaje innecesariamente académico.

El objetivo no es cambiar el contenido ni volverlo superficial. Es expresar la misma idea de una forma más comprensible.

## 5. Zonas del código que deberían revisarse

Codex debe localizar y revisar, como mínimo:

- la fase de análisis y extracción de la lección;
- la consolidación y auditoría de conocimientos;
- la fase que clasifica conceptos como esenciales, componentes o apoyo;
- la generación del paquete de estudio;
- las reglas de cobertura de actividades;
- las instrucciones de redacción de flashcards, quiz y Arcade;
- el contexto que recibe el Tutor;
- los adaptadores que muestran el resultado en la interfaz.

El análisis debe distinguir qué parte depende de la aplicación y qué parte depende de la respuesta variable del modelo.

## 6. Camino recomendado para evaluar la solución

Se propone seguir este orden:

1. Confirmar con el código el recorrido completo desde el documento hasta las actividades.
2. Registrar qué conceptos se extraen, cuáles se consideran esenciales y cuáles quedan como apoyo.
3. Comparar una misma lección antes y después de cualquier ajuste.
4. Determinar si el problema se resuelve con cambios mínimos en las instrucciones internas.
5. Evaluar si hace falta una validación adicional para detectar conceptos importantes fusionados o ausentes.
6. Proponer el parche mínimo y sus riesgos antes de implementarlo.
7. Verificar que cursos ya guardados, persistencia, sesiones y pantallas no se rompan.

## 7. Criterios para considerar viable una mejora

La propuesta será viable si permite demostrar que:

- no se pierden conceptos independientes del documento;
- no se generan duplicados artificiales;
- las ideas esenciales no se reducen solo para cumplir una cantidad de actividades;
- los componentes y ejemplos siguen sirviendo como apoyo;
- las actividades mantienen su estructura actual;
- el lenguaje resulta claramente más entendible;
- no se crean nuevas interfaces ni controles manuales;
- los cursos existentes continúan funcionando;
- la persistencia y las sesiones siguen siendo compatibles;
- el cambio puede probarse con datos reales y no solo con pruebas simuladas.

## 8. Resultado que se espera del análisis de Codex

Codex debe entregar primero un informe que indique:

1. Dónde está exactamente el problema.
2. Qué reglas actuales provocan la reducción o el lenguaje técnico.
3. Qué archivos y funciones se verían afectados.
4. Si basta con modificar instrucciones internas o si hace falta una protección adicional.
5. Qué riesgos existen para cursos ya guardados.
6. Qué pruebas deben ejecutarse.
7. Cuál sería el cambio mínimo recomendado.

Este documento es una propuesta para analizar la mejor solución. No es una orden para modificar el código inmediatamente.
