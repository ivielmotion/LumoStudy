# Instrucción para Antigravity — Crear mapa técnico completo de LumoStudy

Quiero que analices **todo el código fuente actual de LumoStudy** y generes un único archivo llamado:

`LUMOSTUDY_MAPA_TECNICO.md`

Este archivo será utilizado como **documento de conocimiento para un GPT personalizado** que posteriormente tendrá acceso tanto a este `.md` como al ZIP completo del proyecto.

El objetivo del documento NO es hacer una auditoría ni proponer cambios.

El objetivo es crear un **mapa preciso del funcionamiento real de LumoStudy** para que otra IA pueda localizar rápidamente dónde está cada función, cómo se conectan las distintas partes y qué archivos debe revisar cuando el usuario pregunte por un error.

---

# REGLA PRINCIPAL

Trabaja directamente sobre el código actual del proyecto.

No deduzcas el funcionamiento por nombres de archivos.

No inventes funciones.

No documentes funcionalidades que no puedas comprobar en el código.

Debes comprobar:

- imports;
- llamadas;
- rutas;
- servicios;
- componentes;
- funciones;
- hooks;
- estado;
- persistencia;
- APIs;
- backend;
- frontend;
- Supabase;
- almacenamiento local;
- relaciones entre archivos.

Una función existente pero que no está conectada debe aparecer claramente como:

**Existe, pero no se encontró evidencia de que esté actualmente conectada al flujo principal.**

---

# IMPORTANTE

Esta tarea debe ser prácticamente **READ-ONLY**.

Puedes crear únicamente:

`LUMOSTUDY_MAPA_TECNICO.md`

NO debes:

- modificar código;
- corregir errores;
- refactorizar;
- eliminar archivos;
- cambiar configuraciones;
- modificar base de datos;
- ejecutar migraciones;
- cambiar dependencias.

Solo analizar y documentar.

---

# 1. RESUMEN GENERAL DE LUMOSTUDY

Explica brevemente qué es LumoStudy y cómo está organizada actualmente.

Debe ser una explicación corta y entendible.

Por ejemplo:

`Usuario → Curso → Unidad → Lección → Conceptos → Actividades → Sesión de estudio → Resultados → Dominio/SRS`

Pero utiliza únicamente la estructura que realmente exista en el código.

---

# 2. MAPA GENERAL DEL PROYECTO

Crear un árbol simplificado con las carpetas y archivos importantes.

NO quiero miles de archivos irrelevantes.

Quiero solamente aquellos que tengan importancia funcional.

Ejemplo:

```text
LumoStudy/
│
├── frontend/
│   ├── ...
│
├── backend/
│   ├── ...
│
├── services/
│   ├── ...
│
├── supabase/
│   ├── ...
│
└── ...
```

Al lado de cada archivo importante añade una explicación de una línea diciendo para qué sirve.

---

# 3. ARQUITECTURA GENERAL

Explica cómo se conectan las grandes partes de LumoStudy.

Por ejemplo:

```text
Interfaz
↓
Estado / Hooks
↓
Servicios
↓
API Backend
↓
Persistencia
↓
Supabase / almacenamiento
```

Pero debes construir el flujo basándote en el código real.

---

# 4. FRONTEND

Identifica los principales componentes/páginas relacionados con:

- Home;
- cursos;
- unidades;
- lecciones;
- conceptos;
- sesiones de estudio;
- flashcards;
- quiz;
- juegos;
- resultados;
- progreso;
- dominio;
- configuración;
- importación/análisis de contenido.

Por cada función importante indica:

**Función:**  
**Archivo:**  
**Componente principal:**  
**Qué hace:**  
**De dónde obtiene los datos:**  
**A dónde envía los datos:**  

---

# 5. BACKEND

Documenta las rutas y servicios principales.

Por cada sistema importante indica:

**Ruta/API:**  
**Archivo:**  
**Función:**  
**Recibe:**  
**Procesa:**  
**Devuelve:**  
**Qué frontend la utiliza:**  

No copies código completo.

Solo documenta el funcionamiento.

---

# 6. CURSOS, UNIDADES Y LECCIONES

Esta sección es especialmente importante.

Debes determinar exactamente cómo están relacionadas:

```text
Curso
↓
Unidad
↓
Lección
↓
Conceptos
↓
Actividades
```

Indica:

- identificadores utilizados;
- dónde se guarda cada relación;
- cómo se carga una unidad;
- cómo se carga una lección;
- cómo se obtienen los conceptos;
- si los conceptos pertenecen a lecciones, unidades o ambas;
- cómo se contabiliza el número de conceptos;
- cómo sabe la interfaz qué unidad está abierta;
- cómo sabe qué lección está abierta.

Incluye los archivos y funciones responsables.

---

# 7. SISTEMA DE CONCEPTOS

Explica exactamente:

- qué representa un concepto;
- cómo se crea;
- dónde se guarda;
- cómo se relaciona con una lección;
- cómo se relaciona con una unidad;
- cómo se consulta;
- cómo se cuentan los conceptos;
- cómo llegan los conceptos hasta la interfaz.

Crear un flujo como:

```text
Origen
↓
Generación
↓
Persistencia
↓
Consulta
↓
Frontend
```

---

# 8. ANALIZADOR DE CONTENIDO

Documenta completamente el recorrido utilizado cuando el usuario introduce contenido para estudiar.

Identifica:

- entrada del texto;
- análisis;
- extracción de conceptos;
- clasificación;
- transformación;
- generación de teoría;
- generación de actividades;
- creación de lecciones;
- creación de unidades;
- persistencia final.

Presta especial atención a archivos relacionados con:

- `syntexEngine`
- `aiLearningEngine`
- `sintexTransformer`
- `studyGuideService`

si siguen existiendo en el proyecto actual.

No asumas que siguen activos: comprueba sus conexiones.

---

# 9. BANCO DE ACTIVIDADES

Explica:

- qué es el banco;
- cuándo se genera;
- si existe un banco por curso, unidad o lección;
- qué contiene;
- dónde se guarda;
- cómo se recupera;
- qué actividades pueden existir.

Separar claramente:

**Banco completo**

de

**actividades seleccionadas para una sesión.**

---

# 10. SESIONES DE ESTUDIO

Documenta exactamente cómo funciona una sesión.

Determina:

- dónde se crea;
- cómo se seleccionan actividades;
- cuántas actividades se seleccionan;
- cómo funciona la rotación;
- qué ocurre si no existen suficientes actividades;
- qué archivo controla la selección;
- cómo se relaciona una sesión con una lección;
- cómo se registran sus resultados.

Presta atención a:

`studySessionSelector`

si sigue formando parte del sistema.

---

# 11. FLASHCARDS

Indicar:

- archivo principal;
- origen de los datos;
- sistema de selección;
- interacción del usuario;
- puntuación;
- resultados;
- persistencia;
- influencia sobre dominio/SRS.

---

# 12. QUIZ

Indicar:

- archivo principal;
- generación de preguntas;
- selección;
- dificultad;
- respuestas;
- puntuación;
- resultados;
- persistencia;
- influencia sobre dominio/SRS.

---

# 13. JUEGOS

Identifica todos los juegos que realmente están activos actualmente.

Por cada uno:

**Nombre:**  
**Archivo principal:**  
**Cómo recibe actividades:**  
**Cómo calcula resultado:**  
**Qué guarda:**  
**Si afecta dominio:**  
**Si afecta SRS:**  

Diferencia claramente entre juegos existentes en archivos y juegos realmente utilizados.

---

# 14. RESULTADOS

Esta sección debe ser muy precisa.

Identifica:

- dónde se generan resultados;
- qué información contienen;
- qué actividades generan puntuación;
- qué juegos generan puntuación;
- cómo se guarda;
- dónde se consulta;
- qué interfaz lo muestra;
- si esos resultados alimentan otros sistemas.

Crear un flujo:

```text
Actividad
↓
Respuesta
↓
Resultado
↓
Persistencia
↓
Dominio/SRS
↓
Interfaz
```

si ese flujo realmente existe.

---

# 15. SISTEMA DE DOMINIO

Analiza todo lo relacionado con dominio/mastery.

Determina:

- qué significa dominio dentro del código;
- dónde se calcula;
- qué variables intervienen;
- a qué nivel existe:
  - concepto;
  - lección;
  - unidad;
  - curso;
- dónde se almacena;
- qué eventos lo actualizan;
- qué actividades pueden modificarlo.

Si parte del sistema está incompleta, indicarlo explícitamente.

---

# 16. SRS

Esta sección es crítica.

Determina qué partes del proyecto utilizan realmente lógica de repetición espaciada.

Identifica:

- algoritmo;
- archivos;
- funciones;
- fechas de repaso;
- dificultad;
- intervalos;
- historial;
- dominio;
- selección futura de actividades.

Después clasifica el sistema actual como:

**SRS completo**

**SRS parcial**

o

**No existe un SRS funcional completo**

y explica brevemente por qué.

NO consideres que existe SRS simplemente porque aparezcan variables o nombres relacionados con SRS.

Debe existir un flujo conectado.

---

# 17. PERSISTENCIA

Crear un mapa de todos los lugares donde LumoStudy guarda información.

Separar:

### Supabase

Qué información se guarda.

### Backend

Qué procesa y qué persiste.

### LocalStorage

Qué información utiliza.

### IndexedDB

Si existe.

### Memoria/estado temporal

Qué información desaparece al recargar.

### Otros sistemas

Si existen.

Indicar si actualmente existen datos duplicados entre sistemas.

---

# 18. SUPABASE

Documentar:

- cliente de Supabase;
- servicios;
- tablas utilizadas;
- RPC utilizadas;
- funciones relacionadas;
- lectura;
- escritura.

Crear un mapa simplificado:

```text
Frontend
↓
Backend / servicio
↓
Supabase
↓
tabla o RPC
```

cuando corresponda.

No incluir claves, tokens, contraseñas ni secretos.

---

# 19. DATOS LOCALES VS DATOS REALES

Esta sección es especialmente importante.

Identifica cualquier parte de LumoStudy que siga utilizando:

- datos hardcodeados;
- mocks;
- fixtures;
- JSON local;
- arrays locales;
- datos temporales;
- LocalStorage;
- fallbacks.

Para cada caso importante indicar:

**Archivo:**  
**Dato local:**  
**Para qué se utiliza:**  
**Si sigue activo:**  
**Qué sistema debería sustituirlo, si puede comprobarse.**

---

# 20. FLUJOS PRINCIPALES

Crear mapas simples de los principales recorridos.

### Crear/importar contenido

```text
Usuario
↓
...
↓
Curso creado
```

### Abrir una unidad

```text
Usuario
↓
...
↓
Unidad
```

### Abrir una lección

```text
Usuario
↓
...
↓
Lección
```

### Iniciar sesión de estudio

```text
Usuario
↓
...
↓
Actividades
```

### Completar actividad

```text
Respuesta
↓
...
↓
Resultado guardado
```

### Actualización de dominio/SRS

```text
Resultado
↓
...
↓
Próxima selección
```

Solo incluye pasos que puedas verificar.

---

# 21. ARCHIVOS CLAVE

Crear una tabla final:

| Sistema | Archivo principal | Archivos relacionados | Función |
|---|---|---|---|
| Cursos | ... | ... | ... |
| Unidades | ... | ... | ... |
| Lecciones | ... | ... | ... |
| Conceptos | ... | ... | ... |
| Analizador | ... | ... | ... |
| Banco | ... | ... | ... |
| Sesiones | ... | ... | ... |
| Flashcards | ... | ... | ... |
| Quiz | ... | ... | ... |
| Juegos | ... | ... | ... |
| Resultados | ... | ... | ... |
| Dominio | ... | ... | ... |
| SRS | ... | ... | ... |
| Persistencia | ... | ... | ... |
| Supabase | ... | ... | ... |

---

# 22. ÍNDICE DE BÚSQUEDA PARA OTRA IA

Al final crea una sección llamada:

# ¿Dónde buscar cuando ocurre un problema?

Debe funcionar como guía rápida.

Ejemplo:

### Si falla una lección
Revisar primero:
1. `archivo`
2. `archivo`
3. `archivo`

### Si falla una unidad
Revisar primero:
1. ...
2. ...

### Si el número de conceptos es incorrecto
Revisar:
1. ...
2. ...
3. ...

### Si falla una sesión de estudio
Revisar:
...

### Si una actividad no aparece
Revisar:
...

### Si no se guarda un resultado
Revisar:
...

### Si el dominio no cambia
Revisar:
...

### Si el SRS selecciona algo incorrectamente
Revisar:
...

### Si Supabase no refleja un cambio
Revisar:
...

### Si aparecen datos antiguos/locales
Revisar:
...

Esta sección debe utilizar archivos REALES encontrados durante el análisis.

---

# 23. DEPENDENCIAS ENTRE SISTEMAS

Crear finalmente un mapa como:

```text
CURSO
├── UNIDADES
│   ├── LECCIONES
│   │   ├── CONCEPTOS
│   │   ├── BANCO
│   │   └── SESIONES
│   │       ├── FLASHCARDS
│   │       ├── QUIZ
│   │       └── JUEGOS
│   │
│   └── RESULTADOS
│
├── DOMINIO
└── SRS
```

Pero NO copies este ejemplo literalmente.

Construye el mapa según la arquitectura REAL encontrada en LumoStudy.

---

# 24. ESTADO DE CADA SISTEMA

Al final añade una tabla:

| Sistema | Existe | Está conectado | Persistencia | Estado |
|---|---|---|---|---|
| Cursos | Sí/No | Sí/No/Parcial | ... | ... |
| Unidades | ... | ... | ... | ... |
| Lecciones | ... | ... | ... | ... |
| Conceptos | ... | ... | ... | ... |
| Banco | ... | ... | ... | ... |
| Sesiones | ... | ... | ... | ... |
| Flashcards | ... | ... | ... | ... |
| Quiz | ... | ... | ... | ... |
| Juegos | ... | ... | ... | ... |
| Resultados | ... | ... | ... | ... |
| Dominio | ... | ... | ... | ... |
| SRS | ... | ... | ... | ... |
| Supabase | ... | ... | ... | ... |

Los estados permitidos pueden ser:

- `ACTIVO`
- `PARCIAL`
- `EXISTE PERO NO CONECTADO`
- `LEGACY`
- `NO ENCONTRADO`

---

# 25. REGLAS PARA EL DOCUMENTO

El documento debe ser útil para otra IA.

Por eso:

- utiliza nombres exactos de archivos;
- utiliza nombres exactos de funciones;
- utiliza nombres exactos de componentes;
- utiliza rutas relativas del proyecto;
- evita explicaciones innecesariamente largas;
- evita copiar grandes bloques de código;
- prioriza mapas, tablas y relaciones;
- evita repetir la misma información;
- diferencia siempre entre existencia y uso real;
- no inventes números de línea;
- si utilizas números de línea, comprueba que corresponden al archivo actual;
- no incluyas secretos ni variables privadas;
- no incluyas `node_modules`;
- no documentes archivos generados irrelevantes;
- no documentes dependencias externas una por una.

---

# RESULTADO

Genera solamente un nuevo archivo:

`LUMOSTUDY_MAPA_TECNICO.md`

en la raíz del proyecto.

Al terminar, NO modifiques ningún otro archivo.

Después informa únicamente:

1. que el archivo fue creado;
2. su ubicación;
3. cuántos archivos del proyecto fueron inspeccionados;
4. cuáles consideras los 10 archivos más importantes de LumoStudy;
5. si encontraste alguna parte importante cuya conexión no pudiste determinar.

No corrijas esos problemas todavía.

Esta tarea es únicamente para construir un **mapa técnico actualizado y verificable de LumoStudy** que posteriormente será utilizado como conocimiento permanente por otro modelo de IA.