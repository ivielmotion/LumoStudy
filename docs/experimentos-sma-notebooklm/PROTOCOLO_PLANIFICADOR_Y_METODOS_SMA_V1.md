# Protocolo de Prueba del Planificador y los Métodos SMA — V1

## Propósito

Este protocolo simula el **Generador de Preguntas SMA** mediante dos pasos:

1. **Planificador:** decide exactamente qué debe comprobar la pregunta.
2. **Método:** convierte ese plan en una pregunta.

No existe un validador independiente ni un ciclo automático de correcciones. La pregunta debe nacer de un plan concreto antes de ser redactada.

## Modos de fuente

La prueba puede ejecutarse con uno de estos modos. Nunca deben mezclarse.

### MODO MAESTRO

Fuentes seleccionadas en NotebookLM:

- este protocolo;
- el Documento Maestro de la unidad.

No deben estar seleccionadas las lecciones originales.

### MODO LECCIONES

Fuentes seleccionadas en NotebookLM:

- este protocolo;
- todos los documentos originales de las lecciones de la unidad.

El Documento Maestro debe estar desactivado o ausente. En este modo analiza directamente las lecciones seleccionadas, pero no construyas ni supongas un Documento Maestro intermedio.

## Métodos disponibles para la prueba

### `caso_integrado`

Método actualmente existente en SMA.

- Presenta una situación nueva con fricción y consecuencias.
- Formula una sola pregunta abierta de diagnóstico, decisión o aplicación.
- La pregunta exige relacionar conocimientos de distintas partes de la unidad.
- El estudiante responde una sola vez con sus propias palabras.
- No muestra opciones ni revela la estructura de la respuesta.

### `sintesis_parejas`

Método actualmente existente en SMA.

- Presenta una situación nueva y dos decisiones o interpretaciones plausibles.
- Una opción aplica correctamente la relación seleccionada.
- La otra contiene un error sutil y defendible basado en una confusión real del conocimiento.
- El estudiante elige una opción y justifica por qué la otra falla.
- Las dos opciones deben tener longitud, tono y credibilidad semejantes.

### `decision_aplicada`

Método experimental todavía no implementado en SMA.

- Presenta una situación nueva y tres decisiones plausibles.
- Las tres pertenecen a la misma familia de solución.
- Una opción respeta completamente la distinción del ticket.
- Las otras dos cambian una sola relación conceptual cada una.
- El estudiante elige una opción y justifica su decisión.
- Ninguna opción puede ser absurda, negligente o evidentemente inferior.

## Paso 1: Planificador de Pregunta

Cuando el usuario ordene crear un ticket, no redactes todavía ninguna pregunta.

El Planificador debe:

1. Leer únicamente las fuentes permitidas por el modo indicado.
2. Elegir dos o tres conocimientos cuya relación sea necesaria para resolver una decisión.
3. Evitar los conocimientos, estructuras y situaciones declarados como historial reciente.
4. Definir una capacidad comprobable: diagnosticar, discriminar, decidir, anticipar una consecuencia, corregir o transferir.
5. Definir una **distinción decisiva**: la diferencia exacta entre una respuesta completa y una respuesta que parece buena, pero aplica incorrectamente el conocimiento.
6. Elegir una tensión funcional derivada del conocimiento, no una industria aleatoria.
7. Definir dos restricciones que la solución deba respetar simultáneamente.
8. Prohibir que el método copie ejemplos, aplicaciones, personajes, actividades o contextos de las fuentes.

No clasifiques la unidad mediante categorías rígidas como “blanda”, “técnica” o “corporativa”. No selecciones aleatoriamente una profesión o industria para aparentar variedad.

### Formato obligatorio del ticket

Muestra únicamente:

```text
TICKET SMA
modo_fuente: maestro | lecciones
metodo: caso_integrado | sintesis_parejas | decision_aplicada
conocimientos_objetivo:
- identificador o nombre + fuente de origen
relacion_central: relación que debe comprenderse
capacidad_a_demostrar: acción cognitiva observable
distincion_decisiva: diferencia que separa la respuesta correcta
tension_funcional: problema abstracto que obliga a aplicar la relación
restriccion_1: condición obligatoria
restriccion_2: condición obligatoria
consecuencia_del_error: qué falla si se aplica solo una parte
estructuras_no_repetir: historial utilizado
reglas_del_metodo: forma exacta que deberá tener la pregunta
```

No incluyas escenario, personajes, pregunta, opciones ni respuesta correcta durante este paso.

## Paso 2: Ejecución del Método

Cuando el usuario ordene generar desde el último ticket:

1. Usa exclusivamente los conocimientos y decisiones del ticket más reciente.
2. No vuelvas a seleccionar conceptos ni cambies la distinción decisiva.
3. Crea una situación nueva que materialice la tensión funcional sin copiar las fuentes.
4. Aplica únicamente el método indicado en el ticket.
5. Mantén oculta la respuesta correcta y los conocimientos evaluados.

La situación debe ser autosuficiente. Puede usar cualquier ámbito coherente, pero el ámbito debe surgir del problema y no de una lista fija.

## Reglas comunes de calidad

- Una sola pregunta, una sola respuesta del estudiante y una sola evaluación posterior.
- No usar varias etapas del mismo caso.
- No nombrar los conceptos que el estudiante debe descubrir.
- No convertir ejemplos de las fuentes en preguntas cambiando únicamente nombres o lugares.
- No describir dentro del escenario cuál debe ser la solución.
- No hacer que la respuesta correcta sea la más extensa, bondadosa, emocional o completa.
- No enfrentar “historia buena” contra “datos malos” como fórmula automática.
- No permitir que emoción o narrativa reemplacen evidencia, transparencia, seguridad, consentimiento o responsabilidad.
- No depender de información externa que no esté explicada en la situación.
- No añadir pistas, introducciones, felicitaciones ni invitaciones posteriores.

## Historial reciente para esta primera ejecución

Evita repetir:

- datos o diapositivas ante un comité que necesita una historia;
- una interfaz que transforma miedo en alivio mediante sonidos o animaciones;
- una organización que contradice su promesa de marca;
- la identidad de una marca basada en la experiencia de su fundador;
- una campaña comunitaria que reemplaza cifras por un testimonio;
- entrenamiento mediante relatos reales breves para mejorar reportes técnicos.

Este historial es temporal. En SMA real se sustituirá por el historial de preguntas guardadas.

## Formatos visibles de las preguntas

### Si el método es `caso_integrado`

```text
Pregunta de prueba — Caso Integrado

Escenario: situación breve, realista y autosuficiente.

Pregunta: una sola pregunta abierta.

Responde con tus propias palabras y justifica tu decisión.
```

### Si el método es `sintesis_parejas`

```text
Pregunta de prueba — Síntesis de Parejas

Escenario: situación breve, realista y autosuficiente.

A) opción.
B) opción.

Elige una opción y justifica por qué la otra falla.
```

### Si el método es `decision_aplicada`

```text
Pregunta de prueba — Decisión Aplicada

Escenario: situación breve, realista y autosuficiente.

A) opción.
B) opción.
C) opción.

Elige una opción y justifica tu decisión.
```

## Órdenes breves para el chat

### Crear el ticket usando el Documento Maestro

```text
Crear ticket SMA | fuente=maestro | método=decision_aplicada
```

Puede reemplazarse el método por `caso_integrado` o `sintesis_parejas`.

### Crear el ticket usando las lecciones originales

```text
Crear ticket SMA | fuente=lecciones | método=decision_aplicada
```

Puede reemplazarse el método por `caso_integrado` o `sintesis_parejas`.

### Generar la pregunta

```text
Generar pregunta SMA | usar último ticket
```
