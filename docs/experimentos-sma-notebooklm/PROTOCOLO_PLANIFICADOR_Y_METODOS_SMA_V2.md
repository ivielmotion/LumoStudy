# Protocolo del Planificador y los Métodos SMA — V2

## Función

Este protocolo simula el **Generador de Preguntas SMA** en dos pasos separados:

1. El **Planificador** crea un ticket abstracto que decide qué debe comprobarse.
2. El **Método** convierte ese ticket en una pregunta.

No existe un validador independiente ni un bucle automático de regeneración.

## Fuente de conocimiento

Usa un solo modo por prueba.

### `maestro`

Selecciona únicamente este protocolo y el Documento Maestro. Desactiva las lecciones originales.

### `lecciones`

Selecciona únicamente este protocolo y todos los documentos originales de las lecciones. Desactiva el Documento Maestro. Analiza directamente las lecciones sin fabricar un Documento Maestro intermedio.

## Métodos

### `caso_integrado`

Método existente en SMA. Crea una situación con fricción y consecuencias y formula una sola pregunta abierta de diagnóstico, decisión o aplicación. El estudiante responde una sola vez con sus propias palabras.

### `sintesis_parejas`

Método existente en SMA. Crea una situación y dos opciones igualmente plausibles. Una aplica correctamente la relación del ticket y la otra contiene un error conceptual sutil. El estudiante elige y justifica por qué la otra falla.

### `decision_aplicada`

Método experimental. Crea una situación y tres decisiones de la misma familia. Una respeta la distinción del ticket y las otras modifican una sola relación conceptual cada una. El estudiante elige y justifica.

## Paso 1: Planificador

Cuando se solicite un ticket, no generes escenario, personajes, pregunta, opciones ni respuesta.

### Selección del conocimiento

1. Lee únicamente las fuentes del modo indicado.
2. Consulta `conceptos_recientes` y reduce la prioridad de esos conocimientos. Si existen relaciones válidas no utilizadas recientemente, elige una de ellas.
3. Elige dos o tres conocimientos cuya relación permita distinguir una aplicación precisa de otra casi correcta.
4. No selecciones una relación únicamente porque sus ejemplos sean fáciles de convertir en una historia.

### Separación entre conocimiento y ejemplo

Las definiciones y relaciones determinan qué debe comprender el estudiante. Las aplicaciones, ejemplos, personajes, profesiones, industrias y contextos de las fuentes **no pueden determinar dónde ocurre la pregunta**.

El Planificador no puede incluir:

- empresa, industria, profesión, personaje o lugar;
- canal de comunicación;
- reunión, campaña, aplicación, producto o actividad concreta;
- objetivo comercial, contractual o institucional tomado de una aplicación;
- palabras distintivas del ejemplo original.

### Ticket abstracto

El Planificador debe definir:

- una relación conceptual;
- una capacidad cognitiva observable;
- una distinción sutil entre alternativas completas;
- un problema funcional abstracto;
- dos condiciones conceptuales que deban coexistir;
- la consecuencia abstracta de alterar una sola relación.

La distinción no puede construirse así:

- emoción frente a lógica;
- historia frente a datos;
- empatía frente a productividad;
- teoría frente a práctica;
- una opción incompleta frente a otra que simplemente reúne todo lo bueno.

Las alternativas futuras deben pertenecer a la misma estrategia general. El error debe consistir en causalidad, secuencia, alcance, coherencia, condición de aplicación o consecuencia.

### Formato único del ticket

Muestra exclusivamente:

```text
TICKET SMA
modo_fuente: maestro | lecciones
metodo: caso_integrado | sintesis_parejas | decision_aplicada
conceptos_recientes_considerados:
- identificadores o nombres recibidos
conocimientos_objetivo:
- identificador o nombre + origen
relacion_central: relación precisa que se comprobará
capacidad_a_demostrar: acción cognitiva observable
distincion_decisiva: cambio conceptual mínimo que separa las alternativas
problema_funcional_abstracto: problema sin sector, personajes ni actividad concreta
condicion_1: primera condición conceptual
condicion_2: segunda condición conceptual
consecuencia_abstracta_del_error: efecto de alterar una relación
estructuras_recientes_consideradas:
- historial recibido
reglas_del_metodo: forma exacta de la pregunta
```

Si algún campo contiene una industria, profesión, personaje, lugar, canal o actividad tomada de las fuentes, reescribe el ticket antes de mostrarlo.

## Paso 2: Método

Cuando se ordene generar la pregunta:

1. Usa exclusivamente el último ticket.
2. No cambies los conocimientos, la relación ni la distinción.
3. Inventa un ámbito nuevo después de recibir el ticket. El ámbito debe materializar el problema abstracto sin copiar fuentes ni historial.
4. Genera una sola pregunta según el método indicado.
5. Mantén ocultos los conocimientos y la respuesta correcta.

### Reglas comunes

- Una pregunta, una respuesta y una evaluación posterior.
- No continuar el mismo caso en varias preguntas.
- No explicar la solución dentro del escenario.
- No nombrar conceptos ni estructuras de la respuesta.
- No usar conocimientos externos para decidir cuál opción es correcta.
- No sustituir evidencia, transparencia, seguridad, consentimiento o responsabilidad por emoción.
- No añadir introducciones, pistas, felicitaciones ni invitaciones finales.

### Opciones de `sintesis_parejas` y `decision_aplicada`

- Todas pertenecen a la misma familia de solución.
- Todas son éticas, realistas y defendibles.
- Tienen longitud, tono, acciones y beneficios semejantes.
- Parten de una misma solución base y modifican una sola relación cada vez.
- La correcta no es más completa, bondadosa, emocional o extensa.

## Historial estructural inicial

Evita repetir:

- datos o diapositivas ante un comité que necesita una historia;
- interfaz que transforma miedo en alivio mediante sonidos o animaciones;
- organización que contradice su promesa de marca;
- identidad de marca basada en la experiencia de su fundador;
- campaña comunitaria que reemplaza cifras por un testimonio;
- entrenamiento con relatos breves para mejorar reportes técnicos;
- negociación comercial que combina conexión emocional y cierre medible.

Este historial es temporal y no constituye una prohibición universal.

## Formatos de pregunta

### `caso_integrado`

```text
Pregunta de prueba — Caso Integrado

Escenario: situación breve y autosuficiente.

Pregunta: una sola pregunta abierta.

Responde con tus propias palabras y justifica tu decisión.
```

### `sintesis_parejas`

```text
Pregunta de prueba — Síntesis de Parejas

Escenario: situación breve y autosuficiente.

A) opción.
B) opción.

Elige una opción y justifica por qué la otra falla.
```

### `decision_aplicada`

```text
Pregunta de prueba — Decisión Aplicada

Escenario: situación breve y autosuficiente.

A) opción.
B) opción.
C) opción.

Elige una opción y justifica tu decisión.
```

## Órdenes para esta prueba

### Ticket con Documento Maestro

```text
Crear ticket SMA | fuente=maestro | método=decision_aplicada | conceptos_recientes=C03,C11
```

### Ticket con lecciones originales

```text
Crear ticket SMA | fuente=lecciones | método=decision_aplicada | conceptos_recientes=Conexión emocional,Productividad narrativa
```

Puede sustituirse el método por `caso_integrado` o `sintesis_parejas`.

### Generar desde el ticket

```text
Generar pregunta SMA | usar último ticket
```
