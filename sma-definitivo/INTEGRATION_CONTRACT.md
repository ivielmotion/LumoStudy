# Contrato de integración del SMA Definitivo

Este documento deja preparada la conexión futura con LumoStudy. No modifica la
aplicación y no reemplaza todavía el SMA antiguo.

## Entrada que necesita el SMA

- Identificador y nombre del curso.
- Unidad que se está evaluando.
- Lecciones originales y sus identificadores.
- Conceptos que deben demostrarse.
- Conexiones importantes entre conceptos.
- Historial de preguntas y situaciones ya utilizadas.
- Cobertura demostrada y pendiente del examen anterior.

## Salida del SMA

El SMA entrega objetos con `contractVersion: 1.0.0` y dos tipos principales:

- `sma_exam_start`: examen preparado, número de examen, objetivos y preguntas
  con curso y lecciones visibles.
- `sma_exam_report`: respuestas evaluadas, cobertura demostrada, cobertura
  pendiente y preguntas/situaciones utilizadas.

La aplicación debe mostrar las preguntas en el orden recibido. No debe pedirle
al SMA una pregunta nueva después de cada respuesta. La adaptación ocurre al
cerrar el examen.

## Reglas de la integración

1. El SMA recibe contenido real; no se le debe enviar un resumen inventado para
   sustituir las lecciones.
2. La aplicación conserva la sesión actual y envía el informe al cerrar.
3. El siguiente examen se prepara con los conceptos y conexiones pendientes.
4. La aplicación debe conservar el historial para impedir repeticiones.
5. Si el evaluador API falla, se muestra un error claro; no se cambia
   silenciosamente a OpenRouter ni a otro proveedor de pago.
6. El SMA nuevo se prueba primero con una bandera o ruta separada antes de
   retirar el SMA antiguo.

## Mapeo futuro de responsabilidades

| LumoStudy | SMA Definitivo |
|---|---|
| Curso, unidad y lecciones | Entrada del planificador |
| Vista de examen | `sma_exam_start.questions` |
| Respuesta del estudiante | `submitCurrentAnswer` |
| Cierre del examen | `sma_exam_report` |
| Progreso persistido | Historial y cobertura del SMA |
| Siguiente examen | `planNextExam` |

La persistencia propia del laboratorio ya está preparada en ASR, con tablas
separadas para sesiones, preguntas y respuestas. El adaptador que leerá los TXT
desde LumoStudy, la interfaz dentro de LumoStudy y el reemplazo del SMA antiguo
quedan fuera de este laboratorio y requieren una integración aprobada por
separado.
