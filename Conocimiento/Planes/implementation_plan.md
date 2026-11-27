# Análisis de Calidad Pedagógica: Golden Standard vs. Contenido Dinámico V2

Este documento compara el contenido de referencia de Google AI Studio ([`src/data/sampleDocuments.ts`](file:///d:/Proyectos%20Impulso/LumoStudy-Final/src/data/sampleDocuments.ts)) con la generación dinámica actual de `LessonAnalyzer V2`, diagnostica las causas técnicas de sus deficiencias y propone una arquitectura mínima de corrección.

---

## 1. Comparativa de Calidad Pedagógica

| Dimensión Pedagógica | Golden Standard (Google AI Studio) | Contenido Dinámico Actual (V2) |
| :--- | :--- | :--- |
| **Longitud de Preguntas/Respuestas** | Sintéticas, directas y fáciles de leer en tarjetas o pantallas móviles (1 o 2 líneas). | Excesivamente largas. Se vierten párrafos enteros del texto original en los campos de pregunta/respuesta. |
| **Nivel de Síntesis** | Muy alto. Condensa las ideas en su esencia teórica (ej: *"Forma = CÓMO, Medio = DÓNDE"*). | Muy bajo. Carece de capacidad de abstracción; actúa más como un recortador de texto que como un sintetizador. |
| **Claridad y Naturalidad** | Redacción fluida y profesional en español nativo, libre de vicios conversacionales. | Literal y en ocasiones rígida, con frases que parecen traducidas directamente de transcripciones. |
| **Calidad de Distractores** | Plausibles, relacionados con la materia pero claramente incorrectos (ej: *Nativa vs. Retail vs. Infomercial*). | Poco plausibles, repetitivos o absurdamente genéricos (*"Definición alternativa no relacionada"*). |
| **Calidad de Flashcards** | Enfocadas en el núcleo de la definición con reglas mnemotécnicas creativas y nemónicos cortos. | Definen conceptos usando preguntas que contienen la misma respuesta o explicaciones redundantes. |
| **Verdadero/Falso (Speed)** | Enunciados cortos y categóricos fáciles de validar bajo presión de tiempo. | Declaraciones largas y complejas que confunden al usuario no por dificultad teórica, sino por fatiga de lectura. |
| **Juegos (LumoArcade / Cloze)** | Términos de emparejamiento cortos y espacios en blanco naturales. | Oraciones mal cortadas con espacios [BLANK] difíciles de rellenar de forma coherente. |
| **Demostración de Comprensión** | **Sí**: Demuestra diseño instruccional. El modelo abstrae la teoría de la lección y la convierte en herramientas didácticas. | **No**: Muestra el documento procesado. Reutiliza definiciones largas del texto original y las pega ad-hoc en los esquemas. |

---

## 2. Causas Técnicas del Desbalance

1. **Unificación Excesiva de Responsabilidades en un Solo Prompt**: 
   `LessonAnalyzer V2` intenta extraer la ontología del conocimiento (conceptos, citas) y, al mismo tiempo, redactar las flashcards, quizzes y distractores en una sola llamada de inferencia. Esto sobrecarga la ventana de contexto del modelo y reduce notablemente su capacidad de síntesis creativa.
2. **Ausencia de un "Paso de Síntesis" en el Esquema**:
   El esquema de datos obliga al modelo a devolver explicaciones largas y citas textuales simultáneamente, lo que empuja al LLM a rellenar el campo `explanation` copiando o parafraseando de forma casi literal el campo `sourceQuote`.
3. **Generación Ad-hoc de Distractores en Código**:
   En lugar de solicitar al LLM distractores inteligentes y contextualizados para las preguntas de opción múltiple u oraciones con huecos, el código del frontend o backend actual genera opciones incorrectas de forma programática (tomando definiciones aleatorias de otros conceptos), produciendo combinaciones sin sentido o triviales.

---

## 3. Arquitectura Mínima Propuesta

Para alcanzar la calidad del Golden Standard, se propone separar el sistema en dos capas diferenciadas:

```mermaid
graph TD
    Source[Documentos de Lección TXT/PDF] -->|Fase 1: Extracción Canónica| Analyzer[LessonAnalyzer V2]
    Analyzer -->|Genera| KnowledgeGraph[Canonical Knowledge Graph de la Lección]
    
    subgraph Canonical Knowledge Graph (Persistente)
        direction TB
        KItem[KnowledgeItem]
        KItem -->|Campos| ID[id]
        KItem -->|Campos| Title[title]
        KItem -->|Campos| FullDef[fullExplanation]
        KItem -->|Campos| Ref[sourceRef: rango_lineas o fragmento_id]
        KItem -->|Campos| ShortDef[shortDefinition]
    end

    KnowledgeGraph -->|Fase 2: Síntesis Didáctica con IA| UIBuilder[UI Content Generator]
    
    subgraph UI Content Generator (Bajo demanda o post-proceso)
        direction TB
        FCGen[Generador de Flashcards]
        QuizGen[Generador de Quizzes]
        ArcadeGen[Generador de Juegos]
    end

    FCGen -->|Mazo Corto| FCView[Flashcards UI]
    QuizGen -->|Quizzes con Distractores Inteligentes| QuizView[Quiz UI]
    ArcadeGen -->|Términos Breves| ArcadeView[Arcade UI]
```

### A. Nuevos Campos en el Modelo de Datos (Types)
* **`sourceRef` en lugar de `sourceQuote`**:
  En lugar de almacenar strings de texto duplicados gigantescos en cada elemento de estudio, cada concepto o pregunta guardará un puntero referencial (`sourceRef`), que apunta a un índice de sección, bloque o ID de párrafo del documento original.
* **`shortDefinition` para UI**:
  Cada elemento del grafo de conocimiento tendrá una definición canónica larga (`explanation`) para el tutor conversacional y una versión sintetizada de un máximo de 120 caracteres (`shortDefinition`) exclusiva para renderizar en tarjetas y listados compactos.

### B. Separación de Flujos de Inferencia (Pipelines)
1. **Fase 1: Extracción del Grafo Canónico (LessonAnalyzer V2)**
   * El motor analiza el texto de entrada y extrae únicamente la estructura del conocimiento: Título, Resumen, y la lista de `KnowledgeItems` (con `shortDefinition` y `sourceRef`).
   * No genera preguntas, ni tarjetas de juego, ni opciones múltiples en esta fase.
2. **Fase 2: Síntesis de Herramientas de Estudio (UI Content Generator)**
   * Una vez estructurado el conocimiento de la lección, se realiza una segunda llamada específica utilizando prompts diseñados para redacción instruccional didáctica.
   * Este pipeline genera específicamente:
     * **Flashcards**: Preguntas y respuestas cortas, directas y nemónicos de una sola línea.
     * **Quizzes**: Genera opciones y distractores semánticamente plausibles basados en los conceptos hermanos de la lección.
     * **Juegos**: Selecciona los términos clave más cortos para asegurar que quepan y se jueguen fluidamente en LumoArcade.

---

Este plan de arquitectura está listo para tu revisión. No se ha implementado ningún cambio ni código en el proyecto a la espera de tus instrucciones.
