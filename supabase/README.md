# LumoStudy - Persistencia Relacional y Seguridad en Supabase

Este directorio contiene las migraciones SQL locales corregidas para aprovisionar el esquema de base de datos relacional y las políticas de seguridad a nivel de fila (RLS) en Supabase/PostgreSQL.

---

## 1. Estructura de Migraciones locales

Las migraciones se ejecutan de manera secuencial:

1. **`20260814160500_create_lumostudy_schema.sql`**: Define el esquema físico de tablas relacionales (`courses`, `course_members`, `units`, `lessons`, `source_materials`, `source_fragments`, etc.), llaves primarias, foráneas compuestas de validación pedagógica, checks de dominio e índices de rendimiento.
2. **`20260814160501_enable_lumostudy_rls.sql`**: Habilita Row Level Security (RLS) en todas las tablas de base de datos y en el bucket privado de Supabase Storage (`course-materials`). Configura funciones de membresía seguras (`private.is_course_member`) de tipo `SECURITY DEFINER` para evitar recursión infinita en políticas RLS.

---

## 2. Aplicación de Migraciones en Entornos de Desarrollo / Staging

Para probar y aplicar estas migraciones localmente mediante la CLI de Supabase:

1. **Inicializar Supabase CLI**:
   ```bash
   supabase init
   ```
2. **Iniciar contenedores de Supabase locales**:
   ```bash
   supabase start
   ```
3. **Aplicar las migraciones locales en la base de datos de Docker**:
   ```bash
   supabase db reset
   ```
4. **Verificar estado de las migraciones**:
   ```bash
   supabase migration list
   ```

En el entorno actual del repositorio no están disponibles `psql`, Docker ni
`supabase/config.toml`; por tanto, la validación SQL local debe ejecutarse en
un entorno Supabase local autorizado antes de cualquier despliegue remoto.

---

## 3. Arquitectura de Almacenamiento Híbrido

- **Supabase Storage**: Los archivos PDF y TXT originales subidos por el estudiante se guardan en el bucket privado `course-materials`, estructurados bajo la ruta lógica:
  `{course_id}/{lesson_id}/{material_id}/{safe_file_name}`
- **PostgreSQL**: Almacena de forma indexada los metadatos de los materiales, las relaciones, el grafo curricular consolidado, los outcomes e históricos de sesión.

---

## 4. Auditoría de Seguridad (RLS) antes del Despliegue en Producción

Antes de promover el esquema a producción:
1. Comprobar que no existen accesos anónimos habilitados (`TO public` sin validar).
2. Validar que la service key (`service_role`) se utiliza exclusivamente a nivel del backend del servidor Express, y nunca se inyecta en el cliente web.
3. Correr la suite de pruebas locales de RLS en el entorno local antes de hacer `supabase db push`.

---

## 5. Estrategia de CourseKnowledge.updatedAt

Para cumplir con el contrato estable de `updatedAt` de `CourseKnowledge`:
- La tabla `course_knowledge_items` incluye una columna física `updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()`.
- Al realizar la lectura del conocimiento agregado del curso, el repositorio calcula `updatedAt` determinando el valor `MAX(updated_at)` de todos los conceptos pertenecientes a ese curso.
- Triggers privados actualizan `updated_at` al modificar conceptos o sus evidencias, evitando que la fecha agregada quede congelada en la creación inicial.
- RLS protege de forma automática el acceso por curso. Esto garantiza que la fecha sea 100% estable y persista a nivel relacional de forma correcta.

---

## 6. Procedimientos Almacenados Atómicos (RPC)

Para garantizar consistencia y mitigar condiciones de carrera concurrentes, se han definido funciones RPC transaccionales y con privilegios restringidos (`SECURITY DEFINER` y `search_path` seguro):

1. **`commit_lesson_and_course_knowledge_rpc`**:
   - *Firma*: `(p_course_id VARCHAR, p_lesson_id VARCHAR, p_summary TEXT, p_lesson_knowledge JSONB, p_course_knowledge JSONB, p_relations JSONB, p_material_id VARCHAR, p_material_status VARCHAR)`
   - *Acción*: Actualiza atómicamente el resumen de la lección, borra y reinserta conceptos locales, borra y reinserta conceptos agregados y evidencias, reemplaza relaciones y actualiza el estado del material fuente en una sola transacción SQL.
   - *Permisos*: `REVOKE PUBLIC`, `GRANT EXECUTE TO service_role`.
2. **`replace_course_knowledge_rpc`**:
   - *Firma*: `(p_course_id VARCHAR, p_course_knowledge JSONB, p_relations JSONB)`
   - *Acción*: Reemplaza de forma transaccional el grafo de conceptos y relaciones consolidados del curso.
   - *Permisos*: `REVOKE PUBLIC`, `GRANT EXECUTE TO service_role`.
3. **`update_lesson_rpc`**:
   - *Firma*: `(p_course_id VARCHAR, p_lesson_id VARCHAR, p_summary TEXT, p_knowledge_items JSONB)`
   - *Acción*: Modifica el resumen y reconstruye los conceptos asociados a la lección de manera atómica.
   - *Permisos*: `REVOKE PUBLIC`, `GRANT EXECUTE TO service_role`.
4. **`save_study_package_rpc`**:
   - *Firma*: `(p_course_id VARCHAR, p_lesson_id VARCHAR, p_package_id VARCHAR, p_generator_version VARCHAR, p_provider VARCHAR, p_model VARCHAR, p_source_knowledge_fingerprint VARCHAR, p_status VARCHAR, p_guide_entries JSONB, p_activities JSONB, p_coverage JSONB, p_error_message TEXT, p_generated_at VARCHAR)`
   - *Acción*: Calcula la versión correlativa correcta mediante `MAX(version) + 1` bloqueando la lectura, marca paquetes anteriores como `is_current = false` e inserta el nuevo paquete junto con su fecha de generación y timestamp actual.
   - *Permisos*: `REVOKE PUBLIC`, `GRANT EXECUTE TO service_role`.
   - *Concurrencia*: usa `pg_advisory_xact_lock` estable por curso/lección antes de calcular la versión; la desactivación e inserción ocurren en la misma transacción.
5. **`import_course_snapshot_rpc`**:
    - *Firma*: `(snapshot JSONB)`
    - *Acción*: Importa transaccionalmente un curso completo con todas sus entidades curriculares e históricas desde un snapshot JSONB relacional válido, validando que no existan colisiones de ID del curso.
    - *Permisos*: `REVOKE PUBLIC`, `GRANT EXECUTE TO service_role`.
