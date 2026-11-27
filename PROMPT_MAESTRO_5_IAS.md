# PROMPT MAESTRO DE AUDITORÍA (LISTO PARA COPIAR Y PEGAR EN LAS 5 IAs)
> **Instrucción para el Usuario**: Sube el archivo `AUDITORIA_LUMOSTUDY_COMPLETA.zip` a cada una de las 5 IAs (Claude 3.7/Sonnet, Antigravity, Kimi, MiniMax, etc.) y envíales el siguiente prompt completo.

---

```markdown
Eres un Arquitecto de Software Principal y Auditor de Sistemas especializado en aplicaciones TypeScript Full-Stack (React 19 + Node.js/Express + Supabase/PostgreSQL).

Tienes adjunto el código fuente completo del proyecto "LumoStudy", una aplicación de aprendizaje acelerado con Repetición Espaciada (SRS), Paquetes de Estudio Adaptativo, Repasos de Unidad, Analítica de Progreso y Persistencia Híbrida.

### PROBLEMA ACTUAL:
La aplicación no funciona como debería: presenta pérdida de datos, estados que no persisten al recargar, el algoritmo de repetición espaciada (SRS) no avanza correctamente los intervalos ni las fechas de próximo repaso, las estadísticas y analíticas de retención/cobertura muestran ceros o datos desincronizados, y varias funciones parecen estar incompletas o desconectadas entre el frontend y el backend.

### OBJETIVO DE LA AUDITORÍA:
Analizar a fondo el ciclo de vida completo de los datos y entregar un diagnóstico implacable, técnico y con soluciones exactas.

Revisa especialmente:
1. `MAPA_FLUJO_DATOS_Y_AUDITORIA.md` (Mapa maestro de arquitectura)
2. `src/App.tsx`, `src/types.ts`, `src/studyPackageAdapter.ts`, `src/reviewPackageAdapter.ts`
3. `server.ts`, `server/routes/*`, `server/study/*`, `server/review/*`
4. `server/persistence/*` (Gateway, Repositorios Supabase vs JSON local)
5. `supabase/migrations/*` (Esquemas SQL, tablas, RPCs y triggers)

---

### ESTRUCTURA REQUERIDA PARA TU REPORTE DE AUDITORÍA:

#### 1. Diagnóstico del Flujo de Datos (Carga -> Aprender -> SRS -> Repaso Unidad -> Persistencia)
- Identifica exactamente en qué línea o función los datos de estudio/repaso se pierden o fallan al guardarse.
- Explica qué ocurre cuando el usuario califica una flashcard y por qué no impacta el estado persistente.
- Explica qué ocurre al completar un "Repaso de Unidad" y por qué no se actualiza el progreso global del curso.

#### 2. Auditoría del Algoritmo SRS y Estadísticas (Analytics)
- Evalúa `server/study/srsDomain.ts`, `server/study/masteryDomain.ts` y `src/components/AnalyticsView.tsx`.
- ¿Por qué las estadísticas (retención %, dominio por unidad, XP, rachas) no reflejan el progreso real?
- ¿Qué inconsistencias matemáticas o lógicas existen en el cálculo de intervalos y factores de facilidad?

#### 3. Auditoría de la Capa de Persistencia (Supabase vs JSON Local)
- Evalúa `server/persistence/persistenceGateway.ts` y los repositorios de escritura.
- ¿Existen conflictos de concurrencia, sobreescrituras destructivas de cursos completos o fallos silenciosos en RPCs de Supabase?
- ¿El frontend (`App.tsx`) maneja un estado en memoria desincronizado con la base de datos?

#### 4. Inventario de Funcionalidades Incompletas o Desconectadas
- Enumera qué botones, vistas o llamadas API existen en la interfaz pero carecen de implementación completa en el backend o en la base de datos.

#### 5. Plan de Solución Quirúrgico (Paso a Paso con Código)
- Proporciona las correcciones exactas (archivos a modificar, funciones a reemplazar y código TypeScript/SQL necesario) para dejar el flujo 100% operativo y robusto.
```
