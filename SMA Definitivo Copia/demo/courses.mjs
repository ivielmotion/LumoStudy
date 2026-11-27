import { direccionQuestions, publicidadQuestions, storytellingQuestions } from "./questions.mjs";
import { direccionFollowUpQuestions, publicidadFollowUpQuestions, storytellingFollowUpQuestions } from "./follow-up-questions.mjs";

export const demoCourses = [
  {
    id: "publicidad",
    title: "Publicidad",
    folder: "1 Curso Publicidad",
    lessons: [
      { id: "pub-l1", title: "Los fundamentos de la publicidad", fileName: "1 Los fundamentos de la publicidad.txt" },
      { id: "pub-l2", title: "Reglas y brief 1", fileName: "2 Reglas y brief 1.txt" },
      { id: "pub-l3", title: "Reglas y brief 2", fileName: "3 Reglas y brief 2.txt" }
    ],
    coverageItems: [
      { id: "pub-forma-medio-idea", label: "Forma, medio e idea central", sourceLessonIds: ["pub-l1"], required: true },
      { id: "pub-brief-publico-mensaje", label: "Brief, público y mensaje único", sourceLessonIds: ["pub-l1", "pub-l2"], required: true },
      { id: "pub-responsabilidad", label: "Reglas de publicidad responsable", sourceLessonIds: ["pub-l2"], required: true },
      { id: "pub-cultura-investigacion", label: "Investigación cultural", sourceLessonIds: ["pub-l3"], required: true },
      { id: "pub-tono", label: "Tono de voz", sourceLessonIds: ["pub-l3"], required: true }
    ],
    bridges: [
      { id: "pub-brief-a-mensaje", label: "Del brief a un mensaje único", sourceLessonIds: ["pub-l1", "pub-l2"], required: true },
      { id: "pub-cultura-a-tono", label: "De la cultura al tono de marca", sourceLessonIds: ["pub-l3"], required: true }
    ],
    questions: publicidadQuestions,
    followUpQuestions: publicidadFollowUpQuestions
  },
  {
    id: "storytelling",
    title: "Storytelling",
    folder: "2 Curso Storytelling",
    lessons: [
      { id: "story-l1", title: "Big Data vs Big Stories", fileName: "1.- Big Data vs Big Stories.txt" },
      { id: "story-l2", title: "De Aristóteles a Amazon", fileName: "2.- De Aristóteles a Amazon.txt" },
      { id: "story-l3", title: "Todos somos storytellers", fileName: "3.- Todos somos storytellers.txt" }
    ],
    coverageItems: [
      { id: "story-datos-relato", label: "Datos convertidos en relato", sourceLessonIds: ["story-l1"], required: true },
      { id: "story-estructura-transformacion", label: "Estructura y transformación", sourceLessonIds: ["story-l2"], required: true },
      { id: "story-promesa-experiencia", label: "Promesa y experiencia", sourceLessonIds: ["story-l2"], required: true },
      { id: "story-practica", label: "Práctica deliberada", sourceLessonIds: ["story-l3"], required: true },
      { id: "story-resultado-autenticidad", label: "Resultado y autenticidad", sourceLessonIds: ["story-l3"], required: true }
    ],
    bridges: [
      { id: "story-datos-a-historia", label: "De datos a historia", sourceLessonIds: ["story-l1"], required: true },
      { id: "story-promesa-a-experiencia", label: "De promesa a experiencia", sourceLessonIds: ["story-l2"], required: true },
      { id: "story-practica-a-resultado", label: "De práctica a resultado", sourceLessonIds: ["story-l3"], required: true }
    ],
    questions: storytellingQuestions,
    followUpQuestions: storytellingFollowUpQuestions
  },
  {
    id: "direccion-de-arte",
    title: "Dirección de arte",
    folder: "3 Dirección de arte generar ideas inolvidables",
    lessons: [
      { id: "art-l1", title: "¿Qué es un director de arte?", fileName: "3 ¿Qué es un director de arte.txt" },
      { id: "art-l2", title: "Estudios de caso", fileName: "4 Estudios de caso.txt" },
      { id: "art-l3", title: "Búsqueda de inspiración", fileName: "5 Búsqueda de inspiración.txt" },
      { id: "art-l4", title: "Creatividad de entrenamiento", fileName: "6 Creatividad de entrenamiento.txt" }
    ],
    coverageItems: [
      { id: "art-rol", label: "Rol, liderazgo y responsabilidad", sourceLessonIds: ["art-l1"], required: true },
      { id: "art-proceso", label: "Del brief a la propuesta visual", sourceLessonIds: ["art-l2"], required: true },
      { id: "art-investigacion-referencias", label: "Investigación y referencias", sourceLessonIds: ["art-l3"], required: true },
      { id: "art-entrenamiento-creativo", label: "Entrenamiento de la creatividad", sourceLessonIds: ["art-l4"], required: true },
      { id: "art-colaboracion-adaptacion", label: "Colaboración y adaptación", sourceLessonIds: ["art-l1"], required: true }
    ],
    bridges: [
      { id: "art-brief-a-visual", label: "Del brief a una solución visual", sourceLessonIds: ["art-l2"], required: true },
      { id: "art-referencias-a-conexiones", label: "De referencias a conexiones nuevas", sourceLessonIds: ["art-l3"], required: true },
      { id: "art-idea-a-ejecucion", label: "De idea a ejecución colaborativa", sourceLessonIds: ["art-l1", "art-l2"], required: true }
    ],
    questions: direccionQuestions,
    followUpQuestions: direccionFollowUpQuestions
  }
];
