export const publicidadFollowUpQuestions = [
  {
    id: "publicidad-followup-q1",
    format: "open",
    newScenario: true,
    scenarioKey: "organizacion-salud",
    sourceLessonIds: ["pub-l1", "pub-l2"],
    prompt: "Una organización de salud quiere informar a jóvenes, pero su brief solo dice: ‘ser visibles y conseguir apoyo’. ¿Qué dato pedirías para definir el público, qué mensaje único propondrías y qué acción concreta comprobarías?",
    criteria: [{ id: "brief-mensaje-unico-followup", label: "Aclara el brief y lo convierte en público, mensaje y acción.", coverageItemIds: ["pub-brief-publico-mensaje"], coverageBridgeIds: ["pub-brief-a-mensaje"] }]
  },
  {
    id: "publicidad-followup-integracion",
    role: "integration",
    format: "open",
    newScenario: true,
    scenarioKey: "bebida-musica-segura",
    sourceLessonIds: ["pub-l1", "pub-l2", "pub-l3"],
    prompt: "Una bebida para adultos patrocinará música local. El cliente quiere vender más, aprovechar una conversación viral y parecer cercano, pero no ha definido público, mensaje ni tono. ¿Qué propuesta única presentarías después de ordenar el brief, investigar el contexto y corregir cualquier representación o promesa irresponsable?",
    criteria: [{ id: "integracion-publicidad-followup", label: "Integra brief, público, mensaje, medio, acción, cultura, tono y responsabilidad.", coverageItemIds: ["pub-forma-medio-idea", "pub-brief-publico-mensaje", "pub-responsabilidad", "pub-cultura-investigacion", "pub-tono"], coverageBridgeIds: ["pub-brief-a-mensaje", "pub-cultura-a-tono"] }]
  }
];

export const storytellingFollowUpQuestions = [
  {
    id: "storytelling-followup-q1",
    format: "open",
    newScenario: true,
    scenarioKey: "estacion-tren-vacia",
    factSelectionMode: "provided",
    scenarioFacts: [
      "Solo 3 de cada 10 vecinos usan la estación después de las siete de la tarde.",
      "El 65% de los usuarios considera que el trayecto nocturno es poco seguro.",
      "Una estudiante dejó de asistir a clases vespertinas por no poder volver a casa."
    ],
    sourceLessonIds: ["story-l1"],
    prompt: "Una estación de tren de barrio presenta tres datos sobre el abandono de los viajes nocturnos y una estudiante que dejó de asistir a clases por no poder volver a casa. ¿Cómo convertirías esa información en un relato breve que haga visible el problema y motive una acción?",
    criteria: [{ id: "datos-a-relato-followup", label: "Convierte datos en un relato contextualizado, transformador y accionable.", coverageItemIds: ["story-datos-relato"], coverageBridgeIds: ["story-datos-a-historia"] }]
  },
  {
    id: "storytelling-followup-integracion",
    role: "integration",
    format: "open",
    newScenario: true,
    scenarioKey: "radio-barrial-integracion",
    sourceLessonIds: ["story-l1", "story-l2", "story-l3"],
    prompt: "Una radio comunitaria perdió oyentes y busca apoyo para renovar su estudio. Tiene cifras de audiencia, el testimonio de un vecino que encontró ayuda gracias a un programa y una transmisión en vivo para mostrar su trabajo. ¿Qué historia construirías para conectar, mostrar un cambio, cumplir una promesa, motivar apoyo y practicar la presentación?",
    criteria: [{ id: "integracion-storytelling-followup", label: "Integra datos, estructura, transformación, promesa, experiencia, práctica, autenticidad y resultado.", coverageItemIds: ["story-datos-relato", "story-estructura-transformacion", "story-promesa-experiencia", "story-practica", "story-resultado-autenticidad"], coverageBridgeIds: ["story-datos-a-historia", "story-promesa-a-experiencia", "story-practica-a-resultado"] }]
  }
];

export const direccionFollowUpQuestions = [
  {
    id: "direccion-followup-q1",
    format: "open",
    newScenario: true,
    scenarioKey: "archivo-fotografico",
    sourceLessonIds: ["art-l2", "art-l3"],
    prompt: "Un archivo fotográfico quiere atraer a personas que nunca lo visitan. Sus referencias son demasiado parecidas. ¿Cómo investigarías al público, ampliarías y registrarías referencias, y las combinarías para proponer conexiones visuales nuevas?",
    criteria: [{ id: "referencias-y-conexiones-followup", label: "Investiga, cura y combina referencias para producir conexiones nuevas.", coverageItemIds: ["art-investigacion-referencias"], coverageBridgeIds: ["art-referencias-a-conexiones"] }]
  },
  {
    id: "direccion-followup-integracion",
    role: "integration",
    format: "open",
    newScenario: true,
    scenarioKey: "festival-abstracto",
    sourceLessonIds: ["art-l1", "art-l2", "art-l3", "art-l4"],
    prompt: "Un festival quiere una identidad visual para un tema abstracto y solo quedan tres días. ¿Cómo pasarías del brief a una propuesta, combinando investigación, referencias, entrenamiento creativo, rutas visuales, adaptación y coordinación de la ejecución?",
    criteria: [{ id: "integracion-direccion-followup", label: "Integra rol, brief, referencias, entrenamiento creativo, iteración, adaptación y ejecución.", coverageItemIds: ["art-rol", "art-proceso", "art-investigacion-referencias", "art-entrenamiento-creativo", "art-colaboracion-adaptacion"], coverageBridgeIds: ["art-brief-a-visual", "art-referencias-a-conexiones", "art-idea-a-ejecucion"] }]
  }
];
