# Guía reutilizable de conexiones, credenciales y publicación

Este documento define cómo preparar un proyecto nuevo para trabajar localmente,
conectarlo a Supabase, usar proveedores de IA, publicar el código en GitHub y
dejar que Vercel despliegue desde GitHub sin mezclar cuentas ni secretos.

## Veredicto operativo

La forma correcta es separar cuatro cosas:

1. El código del proyecto.
2. Las variables secretas locales en `.env.local`.
3. La cuenta y el repositorio de GitHub.
4. El proyecto de Supabase y el proyecto de Vercel.

El archivo `.env.local` sirve para que el proyecto local lea secretos. No debe
subirse a GitHub, no debe estar dentro de `src/`, `public/` ni del navegador,
y no debe pegarse completo en una conversación.

Para publicar código en GitHub se puede usar un token personal de GitHub desde
un script local de publicación. Ese token es distinto de las claves de
Supabase, OpenRouter y Vercel.

## Regla principal de seguridad

- `.env.local`, `.env`, `.env.audit` y cualquier archivo con valores reales son
  privados y deben estar ignorados por Git.
- `.env.example` sí se puede subir: solo contiene nombres de variables y
  espacios vacíos.
- Nunca escribir tokens reales en Markdown, código fuente, capturas, logs,
  commits, mensajes de chat o variables del navegador.
- Las claves que permiten escribir o administrar datos solo se usan en el
  backend o en comandos administrativos controlados.
- Si una clave apareció en una captura, un chat, un commit o un log, hay que
  revocarla y crear otra.

## Qué credencial pertenece a cada servicio

| Servicio | Variable o acceso | Para qué sirve | Dónde se usa |
|---|---|---|---|
| GitHub | `GITHUB_TOKEN` | Leer o escribir en un repositorio | Script local de publicación |
| GitHub | `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH` | Identificar destino | Script local y configuración |
| Supabase | `SUPABASE_URL` | Dirección del proyecto | Backend |
| Supabase | `SUPABASE_SERVICE_ROLE_KEY` | Operaciones del backend con privilegios | Solo backend |
| Supabase CLI | `SUPABASE_ACCESS_TOKEN` | Ejecutar acciones administrativas del CLI | Solo terminal autorizada |
| Supabase CLI/DB | `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD` | Vincular o administrar la base de datos | Solo tareas administrativas |
| OpenRouter | `OPENROUTER_API_KEY` | Llamar al modelo configurado | Solo backend |
| NVIDIA | `NVIDIA_API_KEY` | Llamar al proveedor NVIDIA, si se habilita | Solo backend |
| Gemini | `GEMINI_API_KEY` | Llamar a Gemini, si se habilita | Solo backend |
| ASR/SMA | `ASR_SMA_SUPABASE_URL`, `ASR_SMA_SUPABASE_SECRET_KEY` | Conexión separada del sistema ASR/SMA | Backend ASR/SMA |
| Vercel | Integración con GitHub | Desplegar después de un push | Configuración de Vercel, no `.env.local` |

`SUPABASE_ACCESS_TOKEN` no es un token de GitHub. `SUPABASE_DB_PASSWORD` no es
una clave normal de la aplicación. No se deben intercambiar ni copiar como si
fueran la misma credencial.

## Estructura recomendada de un proyecto nuevo

```text
proyecto/
├─ .env.example          # nombres de variables, sin secretos
├─ .env.local            # valores reales, ignorado por Git
├─ .gitignore             # bloquea archivos privados
├─ docs/
│  └─ GUIA_CONEXIONES_Y_PUBLICACION.md
├─ scripts/
│  └─ publish-github.ps1  # publicación directa sin panel interactivo
├─ src/                   # frontend; nunca recibe claves privadas
├─ server/                # backend; lee las variables privadas
├─ supabase/
│  └─ migrations/         # cambios versionados de la base de datos
└─ package.json
```

El nombre de la guía puede cambiar, pero la separación de responsabilidades
debe mantenerse.

## `.gitignore` mínimo

```gitignore
node_modules/
dist/
build/
coverage/
*.log
.env
.env.*
!.env.example
```

Antes de trabajar con secretos, comprobar:

```powershell
git check-ignore -v .env.local
git ls-files --error-unmatch .env.local
```

La primera comprobación debe indicar que `.env.local` está ignorado. La segunda
debe fallar indicando que el archivo no está versionado. Si la segunda funciona,
el archivo ya está siendo seguido por Git y hay que retirarlo del seguimiento
sin borrar el archivo local:

```powershell
git rm --cached .env.local
```

Después hay que revisar el historial: ignorar el archivo ahora no elimina una
clave que ya se haya publicado. Esa clave debe revocarse.

## Plantilla segura de `.env.example`

Crear este archivo con nombres y valores vacíos. No poner aquí claves reales:

```dotenv
# GitHub: publicación directa del código desde la máquina local
GITHUB_USERNAME=
GITHUB_OWNER=
GITHUB_REPO=
GITHUB_BRANCH=main
GITHUB_REMOTE_URL=https://github.com/OWNER/REPO.git
GITHUB_API_URL=https://api.github.com
GITHUB_TOKEN=

# Aplicación y persistencia
APP_URL=http://localhost:3000
PORT=3000
LUMOSTUDY_PERSISTENCE_MODE=supabase
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Solo para tareas administrativas del CLI de Supabase, si son necesarias
SUPABASE_ACCESS_TOKEN=
SUPABASE_PROJECT_ID=
SUPABASE_DB_PASSWORD=

# Proveedor principal y proveedores opcionales
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
NVIDIA_API_KEY=
GEMINI_API_KEY=

# Conexión separada usada por ASR/SMA, si el proyecto la necesita
ASR_SMA_SUPABASE_URL=
ASR_SMA_SUPABASE_SECRET_KEY=
```

El proyecto debe validar que las variables necesarias existen, pero nunca debe
imprimir su valor.

## GitHub: crear el token correctamente

Para publicar en un repositorio personal con un token de acceso personal de
tipo fine-grained:

1. Abrir GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens.
2. Elegir la cuenta correcta en `Resource owner`.
3. En `Repository access`, elegir `Only select repositories`.
4. Seleccionar el repositorio exacto.
5. En `Repository permissions`, añadir `Contents` con `Read and write`.
6. Mantener `Metadata` en `Read-only`, porque es obligatorio.
7. Elegir una fecha de expiración razonable y generar el token.
8. Copiarlo una sola vez en `.env.local` como `GITHUB_TOKEN=`.

El token no debe pegarse en el chat ni en un documento. Si aparecen varios
repositorios o varias cuentas, comprobar que `GITHUB_OWNER` y `GITHUB_REPO`
coinciden exactamente con el destino. Un error `403 Permission denied` suele
significar que el token pertenece a otra cuenta, que el repositorio no está
seleccionado o que `Contents` no tiene `Read and write`.

### Varias cuentas de GitHub

Cada proyecto debe declarar explícitamente su propietario y repositorio. No
confiar en la cuenta que Git tenga guardada globalmente en el equipo.

El publicador recomendado debe:

- leer el token del archivo local;
- verificar que el remoto corresponde al propietario y repositorio esperados;
- usar autenticación temporal para ese comando;
- no guardar el token en el remoto, en la URL, en logs ni en el historial;
- hacer `push` directo y terminar limpiando la autenticación temporal.

Si el proyecto usa una interfaz CMS de GitHub, esa autenticación es otra cosa:
sirve para editar contenido desde el CMS. No sustituye necesariamente la
autenticación del `push` local del código.

## Publicación directa desde la máquina local

El repositorio local debe tener un remoto HTTPS correcto:

```powershell
git remote -v
git remote get-url origin
```

La URL esperada tiene esta forma:

```text
https://github.com/OWNER/REPOSITORY.git
```

El flujo correcto es:

1. Confirmar la carpeta exacta del proyecto.
2. Confirmar que el remoto no apunta a otro repositorio.
3. Confirmar el estado y revisar los cambios.
4. Ejecutar validaciones locales.
5. Crear el commit si corresponde.
6. Verificar que la rama y el remoto son los correctos.
7. Ejecutar el script de publicación directa.
8. Confirmar en GitHub que el commit llegó.

No se debe hacer un `push --force`, borrar ramas, cambiar de cuenta ni usar un
remoto desconocido para resolver un error de permisos.

## Vercel y GitHub

En el flujo normal no hay que poner claves de Vercel en el proyecto. Si Vercel
está conectado al repositorio de GitHub, Vercel detecta los nuevos commits y
crea el despliegue según la configuración del proyecto.

La cadena normal es:

```text
Cambios locales → commit → push a GitHub → Vercel detecta el commit → despliegue
```

Las variables que necesite la aplicación en producción se configuran en
Vercel, en sus variables de entorno. No se copian las claves privadas del
servidor al frontend. Solo hace falta un token de Vercel si se va a controlar
Vercel por CLI o API de forma explícita; no es requisito del `push` a GitHub.

## Supabase: conexión de la aplicación

La aplicación debe usar el proyecto de Supabase indicado por `SUPABASE_URL` y
la clave privada del backend indicada por `SUPABASE_SERVICE_ROLE_KEY` cuando
esa es la arquitectura que el código ya implementa.

En un proyecto nuevo:

1. Crear o elegir el proyecto correcto en Supabase.
2. Copiar la URL desde la sección de API del proyecto.
3. Copiar la clave privada del servidor desde esa misma sección.
4. Guardarlas solo en `.env.local` para el desarrollo local.
5. Configurar los mismos secretos en el proveedor de producción, nunca en
   `src/` ni en archivos públicos.
6. Confirmar que el modo de persistencia del proyecto es `supabase`.

La clave `service_role` tiene privilegios elevados. No debe exponerse al
navegador. Si el frontend necesita hablar directamente con Supabase, debe
usarse una clave pública apropiada y reglas RLS (reglas que limitan qué filas
puede leer o modificar cada usuario), siguiendo una migración de arquitectura
separada. No se debe cambiar el nombre de la variable a mitad de un proyecto
sin adaptar y validar todo el código que la lee.

### Supabase CLI y base de datos

Estas variables son administrativas y no siempre son necesarias para ejecutar
la aplicación:

- `SUPABASE_ACCESS_TOKEN`: autentica el CLI de Supabase.
- `SUPABASE_PROJECT_ID`: identifica el proyecto para vincularlo.
- `SUPABASE_DB_PASSWORD`: contraseña administrativa de la base de datos.

Usarlas solo para tareas concretas como vincular el proyecto, consultar su
estado o aplicar migraciones revisadas. No ejecutar `db reset` contra datos
reales ni aplicar una migración no revisada.

La fuente de verdad del esquema debe ser `supabase/migrations/`. Cada cambio
de base de datos debe tener una migración versionada, revisarse y comprobarse
en un entorno seguro antes de aplicarse en producción. Las políticas RLS,
funciones RPC y permisos forman parte de la migración; no deben quedar solo
como cambios manuales en el panel.

## Proveedores de IA y OpenRouter

El proveedor activo debe estar definido por configuración, mientras que la
clave se mantiene únicamente en el backend:

```dotenv
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=pegar_el_valor_localmente
OPENROUTER_MODEL=google/gemini-3.6-flash
```

Para OpenRouter, crear una clave desde la cuenta correcta de OpenRouter y
copiarla solo en `.env.local`. El código debe leerla mediante
`process.env.OPENROUTER_API_KEY` y no enviarla al navegador.

Si se habilitan otros proveedores, sus claves son independientes:

```dotenv
NVIDIA_API_KEY=
GEMINI_API_KEY=
```

No configurar un fallback automático que cambie a un proveedor de pago sin
autorización. Si el proveedor activo no está disponible, informar el error y
dejar claro si se trata de indisponibilidad del proveedor o de un rechazo del
contenido de la aplicación.

La elección de proveedor y modelo no es la misma cosa que la clave. La clave
autoriza el acceso; el modelo define qué servicio se solicita.

## Conexión separada de ASR/SMA

Si el proyecto contiene un sistema ASR/SMA con una base separada, mantener sus
variables separadas:

```dotenv
ASR_SMA_SUPABASE_URL=
ASR_SMA_SUPABASE_SECRET_KEY=
```

No sustituirlas automáticamente por `SUPABASE_URL` y
`SUPABASE_SERVICE_ROLE_KEY`. Primero hay que confirmar si ambos sistemas usan
la misma base. Mezclar las dos conexiones puede escribir datos en el proyecto
equivocado.

## Procedimiento completo para iniciar un proyecto nuevo

### 1. Preparar la carpeta

- Confirmar la carpeta real del proyecto.
- Leer las instrucciones del proyecto, especialmente `AGENTS.md` si existe.
- Revisar si ya hay cambios locales y no sobrescribirlos.
- Confirmar que el proyecto tiene backend, frontend y migraciones separados.

### 2. Preparar archivos seguros

- Crear `.gitignore` con las reglas anteriores.
- Crear `.env.example` con nombres vacíos.
- Crear `.env.local` copiando la estructura, no los valores, de
  `.env.example`.
- Pegar los secretos solo en la máquina local.
- Confirmar que `.env.local` no aparece en `git status`.

### 3. Conectar GitHub

- Crear o elegir el repositorio correcto.
- Crear el token fine-grained para esa cuenta y ese repositorio.
- Dar solo `Contents: Read and write` y `Metadata: Read-only`.
- Escribir el token en `GITHUB_TOKEN`.
- Configurar propietario, repositorio, rama y remoto.
- Probar primero la identidad y el remoto sin imprimir el token.

### 4. Conectar Supabase

- Copiar `SUPABASE_URL` y la clave privada del backend desde el proyecto
  correcto.
- Configurar el modo `supabase`.
- Confirmar que las migraciones apuntan al proyecto esperado.
- Aplicar solo migraciones revisadas.
- Comprobar salud y persistencia sin borrar cursos ni datos.

### 5. Conectar IA

- Elegir el proveedor y el modelo.
- Crear y pegar la clave del proveedor elegido.
- Comprobar solo la presencia de la variable, sin mostrarla.
- No consumir IA real durante una auditoría si no existe autorización.
- No activar fallbacks de pago sin autorización explícita.

### 6. Validar antes de publicar

```powershell
git status --short
git diff --check
npm.cmd run lint
npm.cmd run build
```

Después, con el servidor local levantado, comprobar el endpoint de salud que
defina el proyecto, por ejemplo `/api/health`. Confirmar que la aplicación
responde, que la base correcta está conectada y que no se han creado datos de
prueba en producción.

### 7. Publicar y desplegar

- Revisar los archivos que entrarán en el commit.
- Crear un commit con un mensaje claro.
- Ejecutar el publicador directo de GitHub.
- Confirmar que el commit existe en el repositorio correcto.
- Esperar el despliegue de Vercel y revisar su resultado.
- Probar la URL de producción y revisar los logs sin exponer secretos.

## Comprobaciones mínimas antes de declarar terminado

### Secretos

- `.env.local` está ignorado.
- No hay claves en archivos rastreados por Git.
- No hay claves en `src/`, `public/`, Markdown, capturas ni logs.
- Las claves privadas solo son leídas por el backend o por tareas administrativas.

### GitHub

- `origin` apunta al repositorio esperado.
- El propietario y el repositorio coinciden con el token.
- El token tiene acceso al repositorio seleccionado.
- `Contents` tiene `Read and write`.
- La rama de publicación es la correcta.

### Supabase

- `SUPABASE_URL` pertenece al proyecto esperado.
- La clave usada por el backend es la correcta y no está en el frontend.
- El modo de persistencia es `supabase`.
- Las migraciones están versionadas y aplicadas en orden.
- RLS y RPC están revisadas.

### Aplicación

- Lint y build pasan.
- El endpoint de salud responde.
- Se conservan los datos y cursos existentes.
- No se hizo reset ni se borraron datos para “probar”.

## Diagnóstico rápido de errores

| Error | Causa más probable | Qué comprobar |
|---|---|---|
| `403 Permission denied` al hacer push | Token, cuenta, repositorio o permiso incorrecto | Cuenta del token, repositorio seleccionado y `Contents: Read and write` |
| Aparece un panel de inicio de sesión | El proceso usa Git Credential Manager o un flujo interactivo | Usar el publicador directo con autenticación temporal |
| `SUPABASE_URL` ausente | `.env.local` no se cargó o falta la variable | Carpeta de ejecución, nombre exacto y carga de dotenv |
| Error de clave Supabase | Clave del proyecto equivocado o clave pública donde se requiere privada | URL, proyecto y variable leída por el backend |
| Error de IA por clave ausente | El proveedor activo no tiene su variable | `AI_PROVIDER` y la clave correspondiente |
| Vercel no despliega | Integración, rama o variables de producción incorrectas | Repositorio conectado, rama de producción y logs de Vercel |
| Se conectó la cuenta equivocada | Credenciales globales o variables de otro proyecto | Remoto explícito y variables específicas del proyecto |

Un error de permisos no se arregla compartiendo el token en el chat. Se corrige
en GitHub, revocando y regenerando el token si es necesario, y comprobando el
remoto del proyecto.

## Qué se comprobó en LumoStudy-Final

La revisión fue de configuración y arquitectura, sin mostrar valores secretos
ni modificar código, datos o credenciales.

Estado observado actualmente:

- `server.ts` carga `.env.local` al iniciar.
- La persistencia activa exige el modo `supabase`; no hay fallback local.
- El backend usa `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
- OpenRouter usa `OPENROUTER_API_KEY`; también existen rutas separadas para
  NVIDIA y Gemini.
- La configuración actual registrada activa OpenRouter con el modelo
  `google/gemini-3.6-flash`.
- ASR/SMA tiene variables de conexión Supabase separadas.
- `.env.local` está ignorado y `.env.example` es el archivo seguro para
  compartir nombres de variables.
- El `.env.local` actual contiene variables de Supabase, IA y ASR/SMA, pero no
  contiene variables `GITHUB_*`; GitHub no forma parte del runtime principal
  de LumoStudy.
- El repositorio local revisado no tiene `origin` configurado y tiene muchos
  cambios locales preexistentes. Eso debe resolverse con cuidado antes de
  configurar una publicación; no se debe sobrescribir el trabajo existente.

Por tanto, no se debe copiar entero el `.env.local` de LumoStudy a otro
proyecto. Hay que copiar únicamente la estructura de `.env.example` y rellenar
los valores del nuevo proyecto y de la nueva cuenta.

## Instrucción estándar para una nueva conversación de trabajo

Se puede pegar este texto al iniciar un proyecto nuevo:

> Trabaja únicamente en la carpeta de este proyecto. Lee primero `AGENTS.md`
> y las instrucciones del proyecto. Usa `.env.example` como contrato de
> variables y `.env.local` solo como fuente local de secretos: puedes comprobar
> nombres y presencia, pero nunca muestres valores. Separa GitHub, Supabase,
> OpenRouter, otros proveedores de IA, ASR/SMA y Vercel. Confirma el remoto y la
> rama antes de publicar. Para GitHub usa el token fine-grained del proyecto
> mediante el publicador directo, sin abrir panel interactivo. No hagas
> `push --force`, `db reset`, borrados, cambios de cuenta ni migraciones
> destructivas. No copies secretos al frontend, logs, Markdown o commits.
> Antes de publicar ejecuta las validaciones del proyecto, revisa el diff y
> confirma exactamente qué repositorio recibirá el commit.

## Fuentes oficiales

- [GitHub: personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [GitHub: permisos de fine-grained tokens](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)
- [GitHub: guardar credenciales de Git](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git)
- [GitHub: varias cuentas](https://docs.github.com/en/enterprise-cloud@latest/account-and-profile/how-tos/account-management/managing-multiple-accounts)
- [Supabase: claves de API](https://supabase.com/docs/guides/getting-started/api-keys)
- [OpenRouter: claves de API](https://openrouter.ai/docs/api/api-reference/api-keys/create-keys)
- [Vercel: integración con GitHub](https://vercel.com/docs/git/vercel-for-github)
- [Vercel: despliegues](https://vercel.com/docs/deployments/overview)

## Regla final

El proyecto local trabaja con `.env.local`; GitHub recibe únicamente código y
archivos seguros; Supabase recibe migraciones y operaciones del backend; Vercel
despliega desde GitHub; y cada proveedor de IA usa su propia clave privada.
Separar esas funciones evita que una cuenta, token o entorno contamine a otro.
