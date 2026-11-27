export const publicidadQuestions = [
  {
    id: "publicidad-q1",
    format: "open",
    newScenario: true,
    scenarioKey: "cuadernos-digitales",
    sourceLessonIds: ["pub-l1"],
    prompt: "Una marca de cuadernos digitales quiere llegar a adultos que nunca usan aplicaciones para organizarse. El equipo propone una valla, un vídeo y un artículo patrocinado. ¿Qué distinguirías entre forma, medio e idea central, y qué acción concreta pedirías al público?",
    criteria: [{ id: "forma-medio-idea", label: "Distingue forma, medio e idea central y define una acción.", coverageItemIds: ["pub-forma-medio-idea"] }]
  },
  {
    id: "publicidad-q2",
    format: "open",
    newScenario: true,
    scenarioKey: "brief-contradictorio",
    sourceLessonIds: ["pub-l1", "pub-l2"],
    prompt: "Un brief pide vender, ganar seguidores, hacerse viral y cambiar la imagen de la marca, pero no define público ni acción. ¿Qué preguntas harías antes de crear y cómo lo convertirías en un mensaje único?",
    criteria: [{ id: "brief-mensaje-unico", label: "Interroga el brief y lo convierte en una comunicación concreta.", coverageItemIds: ["pub-brief-publico-mensaje"], coverageBridgeIds: ["pub-brief-a-mensaje"] }]
  },
  {
    id: "publicidad-q3",
    format: "open",
    newScenario: true,
    scenarioKey: "bebida-responsable",
    sourceLessonIds: ["pub-l2"],
    prompt: "Una marca de bebida quiere atraer a adultos, pero el borrador muestra personajes de edad dudosa, beber y conducir, y promete que el producto solucionará una mala noche. ¿Qué eliminarías, qué estilo de vida mostrarías y qué condición obligatoria conservarías?",
    criteria: [{ id: "publicidad-responsable", label: "Corrige los riesgos y conserva las reglas responsables.", coverageItemIds: ["pub-responsabilidad"] }]
  },
  {
    id: "publicidad-q4",
    format: "open",
    newScenario: true,
    scenarioKey: "etiqueta-viral",
    sourceLessonIds: ["pub-l3"],
    prompt: "Una marca descubre una etiqueta viral relacionada con su público y quiere publicar de inmediato con un tono cómico, aunque todavía desconoce su contexto. ¿Qué investigarías antes y qué rasgos de su voz mantendrías?",
    criteria: [{ id: "cultura-y-tono", label: "Investiga el contexto y protege la voz de la marca.", coverageItemIds: ["pub-cultura-investigacion", "pub-tono"], coverageBridgeIds: ["pub-cultura-a-tono"] }]
  },
  {
    id: "publicidad-q5",
    role: "integration",
    format: "open",
    newScenario: true,
    scenarioKey: "ropa-deportiva",
    sourceLessonIds: ["pub-l1", "pub-l2", "pub-l3"],
    prompt: "Una marca de bebida para adultos tiene poco presupuesto; su brief mezcla cinco objetivos, propone aprovechar un tema viral y no define CTA ni tono. Además, el borrador muestra personajes de edad dudosa y beber y conducir. ¿Qué ordenarías primero y qué propuesta única presentarías, indicando público, mensaje, forma, medio, tono y cómo corregirías esas condiciones?",
    criteria: [{ id: "integracion-publicidad", label: "Integra brief, público, mensaje, medio, acción, cultura y tono.", coverageItemIds: ["pub-forma-medio-idea", "pub-brief-publico-mensaje", "pub-responsabilidad", "pub-cultura-investigacion", "pub-tono"], coverageBridgeIds: ["pub-brief-a-mensaje", "pub-cultura-a-tono"] }]
  }
];

export const storytellingQuestions = [
  {
    id: "storytelling-q1",
    format: "open",
    newScenario: true,
    scenarioKey: "talleres-musica-abandono",
    sourceLessonIds: ["story-l1"],
    prompt: "Un ayuntamiento informa que 8 de cada 10 jóvenes abandonan los talleres de música antes del segundo mes, pero el dato no conmueve a nadie. ¿Cómo lo convertirías en una historia centrada en una persona para que el público entienda el problema?",
    criteria: [{ id: "datos-a-relato", label: "Convierte un dato en un relato centrado en una persona y orientado a una acción.", coverageItemIds: ["story-datos-relato"], coverageBridgeIds: ["story-datos-a-historia"] }]
  },
  {
    id: "storytelling-q2",
    format: "open",
    newScenario: true,
    scenarioKey: "concurso-sin-transformacion",
    sourceLessonIds: ["story-l2"],
    prompt: "Un video muestra a una estudiante que quiere ganar un concurso, ensaya durante semanas y finalmente lo consigue, pero el público no percibe ningún cambio en ella. ¿Qué modificarías para que la historia muestre una transformación?",
    criteria: [{ id: "estructura-transformacion", label: "Usa la estructura narrativa para hacer visible la transformación del personaje.", coverageItemIds: ["story-estructura-transformacion"] }]
  },
  {
    id: "storytelling-q3",
    format: "open",
    newScenario: true,
    scenarioKey: "bicicletas-reparacion-promesa",
    sourceLessonIds: ["story-l2"],
    prompt: "Una empresa anuncia un servicio de reparación de bicicletas que promete devolver la libertad de moverse por la ciudad, pero su presentación solo enumera características técnicas. ¿Qué experiencia concreta mostrarías para que esa promesa resulte creíble?",
    criteria: [{ id: "promesa-experiencia", label: "Relaciona la promesa de una marca con una experiencia concreta para el público.", coverageItemIds: ["story-promesa-experiencia"], coverageBridgeIds: ["story-promesa-a-experiencia"] }]
  },
  {
    id: "storytelling-q4",
    format: "open",
    newScenario: true,
    scenarioKey: "proyecto-ambiental-presentacion",
    sourceLessonIds: ["story-l3"],
    prompt: "Un voluntario debe presentar un proyecto ambiental ante posibles colaboradores, pero dice que no sabe contar historias y solo lee sus diapositivas. ¿Qué experiencia propia le pedirías practicar durante una semana para lograr una respuesta concreta del público?",
    criteria: [{ id: "practica-resultado", label: "Convierte una experiencia propia en un relato, lo practica y lo orienta a un resultado concreto.", coverageItemIds: ["story-practica", "story-resultado-autenticidad"], coverageBridgeIds: ["story-practica-a-resultado"] }]
  },
  {
    id: "storytelling-q5",
    role: "integration",
    format: "open",
    newScenario: true,
    scenarioKey: "cine-comunitario-integracion",
    sourceLessonIds: ["story-l1", "story-l2", "story-l3"],
    prompt: "Una comunidad quiere recuperar un antiguo cine y promete convertirlo en un espacio cultural. Tiene cifras de asistencia, el recuerdo de una vecina y una visita guiada por el edificio, pero su portavoz solo expone datos. ¿Qué historia construirías para conectar con el público, mostrar una transformación, hacer tangible la promesa y motivarlo a apoyar el proyecto?",
    criteria: [{ id: "integracion-storytelling", label: "Integra datos, estructura, transformación, promesa, experiencia, autenticidad y resultado.", coverageItemIds: ["story-datos-relato", "story-estructura-transformacion", "story-promesa-experiencia", "story-practica", "story-resultado-autenticidad"], coverageBridgeIds: ["story-datos-a-historia", "story-promesa-a-experiencia", "story-practica-a-resultado"] }]
  }
];

export const direccionQuestions = [
  {
    id: "direccion-q1",
    format: "open",
    newScenario: true,
    scenarioKey: "cartel-sin-produccion",
    sourceLessonIds: ["art-l1"],
    prompt: "Un cliente rechaza el primer boceto de un cartel y aún no hay fotógrafo, vestuario ni escenografía. ¿Qué responsabilidad conserva la directora de arte y cómo orientaría al equipo hacia una nueva solución?",
    criteria: [{ id: "rol-y-adaptacion", label: "Explica el rol de dirección y responde con adaptación y liderazgo.", coverageItemIds: ["art-rol", "art-colaboracion-adaptacion"] }]
  },
  {
    id: "direccion-q2",
    format: "open",
    newScenario: true,
    scenarioKey: "concepto-abstracto-dos-dias",
    sourceLessonIds: ["art-l2"],
    prompt: "Recibes un brief para visualizar un concepto abstracto y tienes dos días. ¿Qué recorrido seguirías para investigar el tema, presentar tres rutas visuales y adaptar la elegida después de recibir comentarios?",
    criteria: [{ id: "brief-a-visual", label: "Conecta brief, investigación, iteración y adaptación visual.", coverageItemIds: ["art-proceso"], coverageBridgeIds: ["art-brief-a-visual"] }]
  },
  {
    id: "direccion-q3",
    format: "open",
    newScenario: true,
    scenarioKey: "referencias-repetidas",
    sourceLessonIds: ["art-l3"],
    prompt: "Una diseñadora trabaja para una campaña de alimentos y guarda referencias del mismo estilo, por lo que ya no encuentra conexiones nuevas. ¿Qué cambiarías en su forma de buscar, registrar, organizar y combinar referencias?",
    criteria: [{ id: "referencias-y-conexiones", label: "Amplía, cura y combina referencias para producir conexiones nuevas.", coverageItemIds: ["art-investigacion-referencias"], coverageBridgeIds: ["art-referencias-a-conexiones"] }]
  },
  {
    id: "direccion-q4",
    format: "open",
    newScenario: true,
    scenarioKey: "llave-y-nube",
    sourceLessonIds: ["art-l4"],
    prompt: "En cinco minutos debes generar ideas para una marca combinando una llave y una nube, pero tus primeras propuestas resultan demasiado parecidas. ¿Qué variaciones probarías y cómo registrarías lo aprendido para entrenar tu creatividad?",
    criteria: [{ id: "entrenamiento-creativo", label: "Aplica variaciones y registra el ejercicio como entrenamiento.", coverageItemIds: ["art-entrenamiento-creativo"] }]
  },
  {
    id: "direccion-q5",
    role: "integration",
    format: "open",
    newScenario: true,
    scenarioKey: "museo-tema-abstracto",
    sourceLessonIds: ["art-l1", "art-l2", "art-l3", "art-l4"],
    prompt: "Como director de arte, recibes un museo que quiere una imagen memorable para una exposición, pero el tema es abstracto y el equipo aún no existe. ¿Cómo pasarías del brief a una propuesta: qué investigarías, qué ejercicio breve usarías para generar variaciones, qué referencias combinarías, cuántas rutas probarías, cómo adaptarías la idea y cómo coordinarías su ejecución?",
    criteria: [{ id: "integracion-direccion", label: "Integra rol, brief, referencias, entrenamiento, iteración y ejecución.", coverageItemIds: ["art-rol", "art-proceso", "art-investigacion-referencias", "art-entrenamiento-creativo", "art-colaboracion-adaptacion"], coverageBridgeIds: ["art-brief-a-visual", "art-referencias-a-conexiones", "art-idea-a-ejecucion"] }]
  }
];
