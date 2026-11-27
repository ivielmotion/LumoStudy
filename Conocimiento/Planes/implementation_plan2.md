# Plan de Implementación: Evidencia Estable del Conocimiento (sourceRef)

Este plan describe la arquitectura y modificaciones necesarias para que cada elemento de conocimiento (`KnowledgeItem`) se rastree directamente hasta un fragmento numerado y estable de la lección (`SourceFragment`), eliminando la redundancia de copiar texto extenso en el campo `sourceQuote`.

---

## 1. Modelo de Datos que Cambiaría

Proponemos introducir la entidad **`SourceFragment`** e incorporar la referencia en **`KnowledgeItem`**.

### A. Nuevas Interfaces y Modificaciones ([`src/types.ts`](file:///d:/Proyectos%20Impulso/LumoStudy-Final/src/types.ts))

```typescript
// 1. Nueva interfaz para los fragmentos estables
export interface SourceFragment {
  id: string;         // ID estable: `${materialId}-f${hash(texto)}`
  materialId: string; // Relación con el material original
  lessonId: string;   // Relación con la lección
  text: string;       // El bloque de texto íntegro de este fragmento
  order: number;      // Posición correlativa
}

// 2. Modificación de KnowledgeItem
export interface KnowledgeItem {
  id: string;
  type: 'concept' | 'subconcept' | 'definition' | 'principle' | 'rule' | 'method' | 'process' | 'technical_term' | 'example' | 'case_study';
  title: string;
  explanation: string;
  importance: 'critical' | 'high' | 'medium' | 'low';
  sourceQuote?: string; // Opcional para asegurar retrocompatibilidad con registros existentes
  sourceRef?: string;   // NUEVO: Apunta al id de un SourceFragment
}
```

---

## 2. Archivos a Modificar/Crear

### A. Base de Datos Local
* **[`server/data/courseStore.ts`](file:///d:/Proyectos%20Impulso/LumoStudy-Final/server/data/courseStore.ts)**:
  - Añadir la colección `fragments` al tipo `DBStructure`.
  - Crear funciones helper:
    - `saveFragments(fragments: SourceFragment[])`
    - `getFragmentsForLesson(lessonId: string): SourceFragment[]`
    - `getFragmentText(fragmentId: string): string | null`
  - Modificar `deleteCourse` para limpiar los fragmentos dependientes.

### B. Lógica de Segmentación y Análisis
* **[`server/knowledge/lessonAnalyzer.ts`](file:///d:/Proyectos%20Impulso/LumoStudy-Final/server/knowledge/lessonAnalyzer.ts)**:
  - **Función de Segmentación**: Crear un divididor estable en el backend que tome el `textContent` de un material y lo fragmente usando saltos de línea dobles (`\n\n`) u otros límites estructurales. Cada fragmento calcula su ID de forma determinista usando un hash corto de su propio contenido:
    ```typescript
    const hash = createHash("md5").update(fragmentText).digest("hex").substring(0, 8);
    const id = `${materialId}-f${hash}`;
    ```
  - **Prompt de Entrada**: Formatear el prompt inyectando etiquetas claras con los IDs:
    ```text
    [FRAGMENT_ID: material-123-f8a72e9]
    Texto del fragmento aquí...
    [END_FRAGMENT]
    ```
  - **Esquema de Validación**: Modificar el esquema para solicitar `sourceRef: { type: Type.STRING }` en lugar de/o junto a `sourceQuote`.
  - **Instrucciones del Sistema**: Actualizar el prompt pedagógico para indicarle al LLM que para cada item debe retornar el `FRAGMENT_ID` exacto en el campo `sourceRef`.

### C. Rutas y Controladores
* **[`server/routes/courseRoutes.ts`](file:///d:/Proyectos%20Impulso/LumoStudy-Final/server/routes/courseRoutes.ts)**:
  - Modificar `POST /api/lessons/:lessonId/materials` para que:
    1. Segmente el material en `SourceFragment`s estables antes del análisis.
    2. Guarde los fragmentos generados en `courseStore`.
    3. Formatee el texto con los IDs de fragmento para enviar al LLM.
  - Crear un nuevo endpoint:
    - `GET /api/fragments/:fragmentId` para devolver el fragmento y su texto original de forma ágil para la UI.

---

## 3. Compatibilidad con Datos Actuales

* **Esquema Tolerante**: Al marcar `sourceQuote?: string` y `sourceRef?: string` como opcionales en el código TypeScript, las lecciones existentes analizadas previamente con citas textuales (`sourceQuote`) seguirán renderizándose perfectamente en la aplicación.
* **Carga Segura**: La función `loadDB` en `courseStore.ts` se inicializará con `fragments: []` si el archivo `courses.json` no posee esa llave, evitando excepciones de formato o caídas del servidor.

---

## 4. Flujo de Datos Completo

```mermaid
sequenceDiagram
    autonumber
    actor Usuario
    participant UI as Cliente (App)
    participant Route as courseRoutes.ts
    participant Store as courseStore.ts
    participant Analyzer as LessonAnalyzer V2

    Usuario->>UI: Sube 1 Los fundamentos de la publicidad.txt a Lección 1
    UI->>Route: POST /api/lessons/:lessonId/materials
    Route->>Route: Segmenta material en bloques estables (SourceFragments)
    Route->>Store: Guarda material + lista de SourceFragments con IDs hash
    Route->>Route: Construye prompt de lección anotado con [FRAGMENT_ID: xxx]
    Route->>Analyzer: Ejecuta análisis con texto anotado + esquema modificado
    Analyzer-->>Route: Retorna LessonAnalysisResult (con sourceRef apuntando a los IDs)
    Route->>Store: Actualiza lección con knowledgeItems (cada uno tiene su sourceRef)
    Route->>UI: Retorna confirmación de éxito y la lección actualizada
    
    Note over UI, Store: Cuando el usuario solicita ver la evidencia de un concepto:
    Usuario->>UI: Clic en concepto "Publicidad Nativa"
    UI->>Route: GET /api/fragments/:fragmentId
    Route->>Store: Busca fragmento por ID en base de datos
    Store-->>Route: Retorna texto del fragmento
    Route-->>UI: Devuelve fragmento de origen estable
    UI-->>Usuario: Muestra modal con el texto de origen resaltado
```

---

Este plan está listo para tu aprobación. No se realizará ninguna acción de desarrollo ni cambios en el código del repositorio hasta recibir tu validación.
