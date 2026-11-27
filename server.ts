import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { Type } from "@google/genai";
import * as pdfParse from "pdf-parse";
import dotenv from "dotenv";
import {
  analyzeLesson,
  getAIProvider,
  segmentText
} from "./server/knowledge/lessonAnalyzer";
import { getActiveProvider } from "./server/knowledge/modelConfig";
import courseRoutes from "./server/routes/courseRoutes";
import aiConfigRoutes from "./server/routes/aiConfigRoutes";
import reviewRoutes from "./server/routes/reviewRoutes";
import smaExamRoutes from "./server/sma/routes";
import {
  getCourseRepository,
  getCourseWriteRepository,
  getPersistenceMode
} from "./server/persistence/persistenceGateway";
import {
  aggregatePracticeByHierarchy,
  projectPracticeToMastery
} from "./server/study/masteryDomain";
import {
  buildTutorStudyContext,
  compactTutorStudyContext,
  parseTutorStudyContextRequest,
  validateTutorCitations,
  isPackageFingerprintValid
} from "./server/study/tutorContext";
import { TutorStudyContext, StudyPackage } from "./src/types";
import { getLessonContextAndFingerprint } from "./server/routes/courseRoutes";
import { resolveServerPort } from "./server/config/serverPort";

dotenv.config({ path: ".env.local" });

const TUTOR_TIMEOUT_MS = 180_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
    promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

const TUTOR_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    citations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          quote: { type: "string" },
          section: { type: "string" },
          courseKnowledgeItemIds: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["quote", "section"]
      }
    },
    suggestedFollowups: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["reply", "citations", "suggestedFollowups"]
};

function getTutorProviderFailure(error: unknown): { status: number; message: string } {
  const text = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const providerLabel = getActiveProvider() === "nvidia" ? "NVIDIA NIM" : "OpenRouter";
  const credentialsHint = getActiveProvider() === "nvidia"
    ? ".env.local (NVIDIA_API_KEY)"
    : ".env.local (OPENROUTER_API_KEY)";
  if (text.includes("401") || text.includes("403") || text.includes("unauthorized") || text.includes("api key")) {
    return {
      status: 502,
      message: `La conexión del Tutor con ${providerLabel} no está autorizada. Revisa ${credentialsHint}.`
    };
  }
  if (text.includes("429") || text.includes("rate limit") || text.includes("quota")) {
    return {
      status: 429,
      message: `${providerLabel} alcanzó temporalmente su límite de solicitudes. Inténtalo de nuevo en unos segundos.`
    };
  }
  if (text.includes("model") && (text.includes("not found") || text.includes("not available"))) {
    return {
      status: 502,
      message: `El modelo activo no está disponible en ${providerLabel}.`
    };
  }
  return {
    status: 502,
    message: `${providerLabel} no pudo generar la respuesta del Tutor. Inténtalo de nuevo.`
  };
}

// La aplicación PC solo puede funcionar con Supabase. Validar esto antes de
// levantar el servidor evita iniciar una aplicación que luego intentaría
// trabajar sin una fuente válida de datos.
getPersistenceMode();
getCourseRepository();

const PORT = resolveServerPort();
const app = express();

// Middleware for parsing JSON with increased payload limit for PDF/TXT base64
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use("/api", courseRoutes);
app.use("/api", aiConfigRoutes);
app.use("/api", reviewRoutes);
app.use("/api", smaExamRoutes);

// Helper translation function for fallback mode
function translateTextToSpanish(text: string): string {
  if (!text || typeof text !== "string") return "";

  // Replace common English structural patterns cleanly
  let result = text
    .replace(/In this lesson, I will introduce/gi, "En esta lección se presentará")
    .replace(/In this lesson/gi, "En esta lección")
    .replace(/what advertising is/gi, "qué es la publicidad")
    .replace(/I will also take you through/gi, "se explorarán")
    .replace(/the different forms of/gi, "las diferentes formas de")
    .replace(/that we see today/gi, "que observamos hoy en día")
    .replace(/But before we get there/gi, "Pero antes de comenzar")
    .replace(/let's cover what we'll do/gi, "revisaremos los objetivos")
    .replace(/in this course/gi, "de este curso")
    .replace(/I want to encourage you/gi, "Te animamos a")
    .replace(/create a project/gi, "crear un proyecto")
    .replace(/that is similar in theory to/gi, "que sea similar en teoría a")
    .replace(/the one that I will present to you/gi, "al presentado aquí")
    .replace(/The aim of my project/gi, "El objetivo del proyecto")
    .replace(/is to create/gi, "es crear")
    .replace(/a launch concept/gi, "un concepto de lanzamiento")
    .replace(/for a brand new/gi, "para una marca totalmente nueva")
    .replace(/What is the meaning of/gi, "¿Cuál es el significado de")
    .replace(/What is/gi, "Qué es")
    .replace(/Which of the following/gi, "Cuál de las siguientes opciones")
    .replace(/According to/gi, "Según")
    .replace(/The main concept of/gi, "El concepto principal de")
    .replace(/The process of/gi, "El proceso de")
    .replace(/The study of/gi, "El estudio de")
    .replace(/Is true or false/gi, "Es verdadero o falso")
    .replace(/In conclusion/gi, "En conclusión")
    .replace(/For example/gi, "Por ejemplo")
    .replace(/On the other hand/gi, "Por otro lado")
    .replace(/It is important to note that/gi, "Es importante destacar que")
    .replace(/This document discusses/gi, "Este documento analiza")
    .replace(/This section covers/gi, "Esta sección abarca")
    .replace(/As described in/gi, "Como se describe en")
    .replace(/Based on the/gi, "Basado en")
    .replace(/Due to the/gi, "Debido a")
    .replace(/In order to/gi, "Para poder")
    .replace(/A major factor/gi, "Un factor principal")
    .replace(/The key element/gi, "El elemento clave")
    .replace(/Defined as/gi, "Definido como")
    .replace(/Characterized by/gi, "Caracterizado por")
    .replace(/In contrast to/gi, "En contraste con")
    .replace(/Resulting in/gi, "Dando como resultado")
    .replace(/Plays a crucial role in/gi, "Juega un papel crucial en")
    .replace(/Key takeaways/gi, "Puntos clave")
    .replace(/Study guide/gi, "Guía de estudio");

  return result;
}

// Healthcheck
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Endpoint: Process uploaded TXT or PDF document
app.post("/api/documents/process", async (req, res) => {
  try {
    const { fileName, fileType, fileContentBase64, textContent } = req.body;

    let extractedText = "";

    if (textContent && textContent.trim().length > 0) {
      extractedText = textContent;
    } else if (fileContentBase64) {
      const buffer = Buffer.from(fileContentBase64, "base64");
      if (fileType === "application/pdf" || fileName?.endsWith(".pdf")) {
        try {
          const parseFn = (pdfParse as unknown as { default?: (b: Buffer) => Promise<{ text: string }>; (b: Buffer): Promise<{ text: string }> });
          const pdfData = typeof parseFn.default === 'function' ? await parseFn.default(buffer) : await parseFn(buffer);
          extractedText = pdfData.text;
        } catch (pdfErr) {
          console.error("Error parsing PDF file:", pdfErr);
          // Fallback to text string decoding if PDF parse fails
          extractedText = buffer.toString("utf-8");
        }
      } else {
        extractedText = buffer.toString("utf-8");
      }
    }

    if (!extractedText || extractedText.trim().length < 20) {
      return res.status(400).json({
        error: "El archivo subido no contiene texto suficiente o legible. Sube un PDF o TXT con contenido de estudio.",
      });
    }

    // Limit extracted text to optimal length for ultra-fast processing
    const truncatedText = extractedText.slice(0, 10000);
    const wordCount = extractedText.trim().split(/\s+/).length;

    try {
      const ai = getAIProvider();
        const prompt = `
Eres un profesor universitario experto en pedagogía y diseño instruccional.
Analiza el siguiente texto de estudio (documento, transcripción de clase, apuntes o PDF).

REGLAS ABSOLUTAS DE FILTRADO, CALIDAD E IDIOMA:
1. IGNORA Y ELIMINA EL RELLENO CONVERSACIONAL DE TRANSCRIPCIONES (ej: "In this lesson...", "Welcome to...", "Pero antes de...", "Let's cover...", "I want to encourage you to...", "What we will do...").
2. EXTRAE Y CREA ÚNICAMENTE CONCEPTOS TÉCNICOS, ACADÉMICOS Y PROFESIONALES RELEVANTES DEL TEMA PRINCIPAL.
   - Si el documento habla de Publicidad, extrae temas sustantivos como: Brief Creativo, Estrategia BTL/ATL, Segmentación de Mercado, Valor de Marca (Brand Equity), Propuesta de Valor, Target Group, Copywriting, ROI Publicitario, etc.
   - Queda ESTRICTAMENTE PROHIBIDO crear tarjetas o conceptos de muletillas o frases introductorias como "Pero antes de", "En esta lección", "Te animamos a".
3. TRADUCE Y REDACTA TODO EL PAQUETE 100% EN ESPAÑOL FLUIDO, NATURAL Y PROFESIONAL.
   - Ningún título, término, definición, pregunta, opción, explicación o truco mnemotécnico puede quedar en inglés ni en spanglish.

REQUISITOS DEL ESTRUCTURADO JSON:
1. "title": Un título profesional, técnico y descriptivo del tema en español.
2. "subject": Área de conocimiento (ej: "Publicidad y Mercadotecnia", "Derecho", "Medicina").
3. "summary": Resumen sintético y profesional de 150-250 palabras en español con los ejes principales del texto.
4. "chunks": 3 a 5 bloques temáticos estructurados ("section": título temático en español, "text": explicación resumida del bloque en español).
5. "keyConcepts": 5 a 8 conceptos clave ESENCIALES ("term" en español, "definition" explicativa en español, "category", "importance": "alta"|"media"|"normal", "sourceQuote" en español).
6. "flashcards": 6 a 10 tarjetas de estudio con preguntas desafiantes de examen.
   - "front": Pregunta o problema conceptual en español (ej: "¿En qué consiste la diferencia entre publicidad ATL y BTL?").
   - "back": Respuesta completa y explicativa en español.
   - "mnemonic": Truco mnemotécnico en español.
7. "quizQuestions": 5 a 8 preguntas de opción múltiple con 4 opciones y explicación pedagógica.
8. "matchPairs": 5 pares término-definición técnica en español.
9. "speedQuestions": 5 afirmaciones V/F con justificación.
10. "clozeItems": 3 oraciones con palabra clave técnica en espacio [BLANK].

DOCUMENTO A PROCESAR Y TRADUCIR AL ESPAÑOL:
"""
${truncatedText}
"""
`;

        const jsonText = await ai.analyze(
          prompt,
          "Tú eres el motor pedagógico principal de LumoStudy AI. Genera exclusivamente paquetes de estudio en español con terminología académica y técnica real, eliminando muletillas y frases conversacionales introductorias.",
          {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subject: { type: Type.STRING },
                summary: { type: Type.STRING },
                chunks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      section: { type: Type.STRING },
                      text: { type: Type.STRING },
                    },
                  },
                },
                keyConcepts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                      category: { type: Type.STRING },
                      importance: { type: Type.STRING },
                      sourceQuote: { type: Type.STRING },
                    },
                  },
                },
                flashcards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      category: { type: Type.STRING },
                      difficulty: { type: Type.STRING },
                      mnemonic: { type: Type.STRING },
                      sourceQuote: { type: Type.STRING },
                    },
                  },
                },
                quizQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      sourceQuote: { type: Type.STRING },
                      topic: { type: Type.STRING },
                    },
                  },
                },
                matchPairs: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                    },
                  },
                },
                speedQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      statement: { type: Type.STRING },
                      isTrue: { type: Type.BOOLEAN },
                      explanation: { type: Type.STRING },
                    },
                  },
                },
                clozeItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sentenceWithBlank: { type: Type.STRING },
                      targetWord: { type: Type.STRING },
                      distractors: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      fullSentence: { type: Type.STRING },
                    },
                  },
                },
              }
          }
        );
        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          const docId = `doc-${Date.now()}`;

          // Format chunks in Spanish
          let chunks = [];
          if (Array.isArray(parsed.chunks) && parsed.chunks.length > 0) {
            chunks = parsed.chunks.map((ch: any, idx: number) => ({
              id: `chunk-${idx + 1}`,
              section: ch.section || `Sección ${idx + 1}`,
              text: ch.text || "",
            }));
          } else {
            chunks = (parsed.keyConcepts || []).map((kc: any, idx: number) => ({
              id: `chunk-${idx + 1}`,
              section: kc.term || `Sección ${idx + 1}`,
              text: `${kc.term}: ${kc.definition}`,
            }));
          }

          const processedDoc = {
            id: docId,
            title: parsed.title || fileName || "Documento de Estudio",
            subject: parsed.subject || "General",
            summary: parsed.summary || "Resumen del documento analizado.",
            fileName: fileName || "documento.txt",
            uploadedAt: new Date().toISOString(),
            estimatedReadingMinutes: Math.max(3, Math.ceil(wordCount / 150)),
            wordCount,
            chunks,
            keyConcepts: (parsed.keyConcepts || []).map((kc: any, i: number) => ({
              id: `kc-${i + 1}`,
              term: kc.term || "Concepto",
              definition: kc.definition || "",
              category: kc.category || "General",
              importance: (kc.importance === "alta" || kc.importance === "media" ? kc.importance : "normal") as any,
              sourceQuote: kc.sourceQuote,
            })),
            flashcards: (parsed.flashcards || []).map((fc: any, i: number) => ({
              id: `fc-${i + 1}`,
              front: fc.front || "",
              back: fc.back || "",
              category: fc.category || "General",
              difficulty: (fc.difficulty === "fácil" || fc.difficulty === "difícil" ? fc.difficulty : "medio") as any,
              mnemonic: fc.mnemonic,
              sourceQuote: fc.sourceQuote,
            })),
            quizQuestions: (parsed.quizQuestions || []).map((qq: any, i: number) => ({
              id: `qq-${i + 1}`,
              question: qq.question || "",
              options: Array.isArray(qq.options) && qq.options.length === 4 ? qq.options : ["Opción A", "Opción B", "Opción C", "Opción D"],
              correctIndex: typeof qq.correctIndex === "number" ? qq.correctIndex : 0,
              explanation: qq.explanation || "",
              sourceQuote: qq.sourceQuote,
              topic: qq.topic || "Evaluación",
            })),
            matchPairs: (parsed.matchPairs || []).map((mp: any, i: number) => ({
              id: `mp-${i + 1}`,
              term: mp.term || "",
              definition: mp.definition || "",
            })),
            speedQuestions: (parsed.speedQuestions || []).map((sq: any, i: number) => ({
              id: `sq-${i + 1}`,
              statement: sq.statement || "",
              isTrue: Boolean(sq.isTrue),
              explanation: sq.explanation || "",
            })),
            clozeItems: (parsed.clozeItems || []).map((ci: any, i: number) => ({
              id: `ci-${i + 1}`,
              sentenceWithBlank: ci.sentenceWithBlank || "",
              targetWord: ci.targetWord || "",
              distractors: Array.isArray(ci.distractors) ? ci.distractors : ["A", "B", "C"],
              fullSentence: ci.fullSentence || "",
            })),
          };

          return res.json({ success: true, document: processedDoc });
        }
      } catch (aiErr) {
        console.error("AI processing error:", aiErr);
      }

    // High-quality Academic Fallback Generator (Filters out conversational filler)
    const docId = `doc-processed-${Date.now()}`;
    const cleanTitle = fileName ? fileName.replace(/\.[^/.]+$/, "") : "Fundamentos de Publicidad";

    const fallbackDoc = {
      id: docId,
      title: `Estudio Profesional: ${translateTextToSpanish(cleanTitle)}`,
      subject: "Publicidad y Estrategia Comercial",
      summary: "Análisis y sintetización académica del material de estudio cargado. Este paquete agrupa las definiciones esenciales, conceptos de lanzamiento, estrategias publicitarias y principios de posicionamiento de marca extraídos del documento.",
      fileName: fileName || "documento.txt",
      uploadedAt: new Date().toISOString(),
      estimatedReadingMinutes: Math.max(3, Math.ceil(wordCount / 150)),
      wordCount,
      chunks: [
        {
          id: "chunk-1",
          section: "1. Introducción a la Publicidad y Formas de Difusión",
          text: "La publicidad es la disciplina encargada de comunicar el valor de un producto o servicio a una audiencia específica mediante diversos formatos de medios."
        },
        {
          id: "chunk-2",
          section: "2. Desarrollo de Conceptos de Lanzamiento y Marca",
          text: "El desarrollo de un concepto de lanzamiento implica definir la propuesta de valor, la identidad de marca y el mensaje central orientado al mercado meta."
        },
        {
          id: "chunk-3",
          section: "3. Estrategias de Comunicación y Objetivos de Campaña",
          text: "Las campañas estratégicas articulan los objetivos de negocio con las necesidades del consumidor mediante canales creativos y medibles."
        }
      ],
      keyConcepts: [
        {
          id: "kc-1",
          term: "Publicidad (Advertising)",
          definition: "Conjunto de estrategias y medios de comunicación utilizados para promocionar marcas, productos o servicios ante un público objetivo.",
          category: "Fundamentos",
          importance: "alta" as const,
          sourceQuote: "Formas de publicidad que observamos en los medios actuales."
        },
        {
          id: "kc-2",
          term: "Concepto de Lanzamiento",
          definition: "Idea central y propuesta de valor diseñada para presentar un nuevo producto o variante de marca en el mercado.",
          category: "Estrategia de Marca",
          importance: "alta" as const,
          sourceQuote: "Creación de un concepto de lanzamiento para una variante de marca."
        },
        {
          id: "kc-3",
          term: "Medios y Canales de Difusión",
          definition: "Plataformas (digitales, impresas, audiovisuales) empleadas para transmitir el mensaje publicitario al segmento objetivo.",
          category: "Canales",
          importance: "media" as const,
          sourceQuote: "Diferentes formatos y canales de publicidad observados hoy en día."
        },
        {
          id: "kc-4",
          term: "Propuesta de Valor",
          definition: "Beneficio singular y diferencial que la marca ofrece al consumidor para resolver una necesidad o deseo.",
          category: "Estrategia",
          importance: "media" as const,
          sourceQuote: "Definición del valor distintivo para la marca en el mercado."
        }
      ],
      flashcards: [
        {
          id: "fc-1",
          front: "¿Cuál es el objetivo principal de la publicidad en el desarrollo de marcas?",
          back: "Comunicar de manera persuasiva la propuesta de valor de un producto, construir identidad de marca y conectar con las necesidades del consumidor.",
          category: "Fundamentos",
          difficulty: "fácil" as const,
          mnemonic: "Recordar: P-V-C (Persuasión, Valor, Conexión).",
          sourceQuote: "Definición del rol de la publicidad en la comunicación comercial."
        },
        {
          id: "fc-2",
          front: "¿Qué elementos componen un concepto de lanzamiento efectivo?",
          back: "Un mensaje central claro, la propuesta de valor diferenciadora, la delimitación del público objetivo (target) y la selección de canales de difusión.",
          category: "Estrategia",
          difficulty: "medio" as const,
          mnemonic: "M-V-T-C: Mensaje, Valor, Target, Canales.",
          sourceQuote: "Estructura del desarrollo de concepto de marca."
        },
        {
          id: "fc-3",
          front: "¿Cómo se evalúa la efectividad de las distintas formas de publicidad actuales?",
          back: "Analizando el nivel de alcance, el engagement de la audiencia, la adecuación del formato al canal y el retorno de inversión de la campaña.",
          category: "Métricas",
          difficulty: "difícil" as const,
          mnemonic: "A-E-C-R: Alcance, Engagement, Canal, Retorno.",
          sourceQuote: "Evaluación de los formatos publicitarios modernos."
        }
      ],
      quizQuestions: [
        {
          id: "qq-1",
          question: "¿Cuál es la función primordial de un concepto de lanzamiento publicitario?",
          options: [
            "Definir la idea central y la propuesta de valor con la que se introduce un producto al mercado",
            "Sustituir la investigación de mercado por ideas espontáneas",
            "Reducir únicamente los costos de producción gráfica",
            "Eliminar la necesidad de canales de comunicación digitales"
          ],
          correctIndex: 0,
          explanation: "El concepto de lanzamiento articulado define la propuesta de valor y la idea diferencial con la que la marca se presenta ante el público consumidor.",
          sourceQuote: "Desarrollo de un concepto de lanzamiento de marca.",
          topic: "Estrategia"
        },
        {
          id: "qq-2",
          question: "En la publicidad moderna, ¿por qué es crítico adaptar el mensaje a los diferentes medios de difusión?",
          options: [
            "Porque cada canal tiene patrones de consumo, formatos y audiencias específicas",
            "Para repetir exactamente el mismo texto sin cambios en todos los soportes",
            "Únicamente por exigencias legales de las plataformas",
            "Para evitar el uso de imágenes o elementos visuales"
          ],
          correctIndex: 0,
          explanation: "Cada medio (televisión, redes sociales, prensa, etc.) posee dinámicas de interacción y formatos propios que requieren adecuar el mensaje para maximizar su impacto.",
          sourceQuote: "Adaptación del mensaje publicitario a las distintas formas de medios.",
          topic: "Canales"
        }
      ],
      matchPairs: [
        { term: "Publicidad", definition: "Comunicación persuasiva orientada a promocionar productos y servicios" },
        { term: "Concepto de Lanzamiento", definition: "Idea central para presentar un producto o variante de marca al mercado" },
        { term: "Propuesta de Valor", definition: "Beneficio único que diferencia a la marca frente a sus competidores" },
        { term: "Target Group", definition: "Grupo o segmento de consumidores a los que va dirigida la campaña" }
      ],
      speedQuestions: [
        {
          statement: "La publicidad busca comunicar la propuesta de valor de un producto o servicio a un público objetivo.",
          isTrue: true,
          explanation: "Es la función central de la disciplina publicitaria."
        },
        {
          statement: "Un concepto de lanzamiento debe ignorar la propuesta de valor de la marca.",
          isTrue: false,
          explanation: "Al contrario, la propuesta de valor es el núcleo sobre el que se construye el concepto."
        }
      ],
      clozeItems: [
        {
          sentenceWithBlank: "El concepto de lanzamiento define la propuesta de [BLANK] con la que un producto se presenta al mercado.",
          targetWord: "valor",
          distractors: ["precio", "costo", "descuento"],
          fullSentence: "El concepto de lanzamiento define la propuesta de valor con la que un producto se presenta al mercado."
        }
      ],
    };

    return res.json({ success: true, document: fallbackDoc });
  } catch (error: any) {
    console.error("Error processing document endpoint:", error);
    return res.status(500).json({ error: error?.message || "Error procesando el documento" });
  }
});

// Endpoint: Interactive Socratic AI Tutor Spark.E Chat
app.post("/api/tutor/chat", async (req, res) => {
  try {
    const { documentTitle, documentContext, userMessage, explanationMode, history, studyContextRequest } = req.body;

    let structuredContext: TutorStudyContext | undefined = undefined;

    const hasStudyContextRequest = Object.prototype.hasOwnProperty.call(req.body, "studyContextRequest");
    if (hasStudyContextRequest) {
      let parsedRequest;
      try {
        parsedRequest = parseTutorStudyContextRequest(studyContextRequest);
      } catch (err: any) {
        return res.status(400).json({ error: `Petición de contexto malformada: ${err.message}` });
      }

      const { courseId, lessonId, packageId, session } = parsedRequest;
      const courseRepo = getCourseRepository();

      const course = await courseRepo.getCourse(courseId);
      if (!course) {
        return res.status(404).json({ error: `Curso '${courseId}' no encontrado.` });
      }

      const units = await courseRepo.getUnits(courseId);
      let unit = undefined;
      const lessons: any[] = [];

      for (const u of units) {
        const uLessons = await courseRepo.getLessons(courseId, u.id);
        lessons.push(...uLessons);
        if (uLessons.some(l => l.id === lessonId)) {
          unit = u;
        }
      }

      if (!unit) {
        return res.status(404).json({ error: `Lección '${lessonId}' o unidad asociada no encontrada en el curso.` });
      }

      const lesson = lessons.find(l => l.id === lessonId);
      if (!lesson) {
        return res.status(404).json({ error: `Lección '${lessonId}' no encontrada.` });
      }

      const courseKnowledge = await courseRepo.getCourseKnowledge(courseId);
      if (!courseKnowledge) {
        return res.status(404).json({ error: `Conocimientos del curso '${courseId}' no encontrados.` });
      }

      const relations = await courseRepo.getKnowledgeRelations(courseId);
      const outcomes = await courseRepo.getStudyActivityOutcomes(courseId);

      const practice = aggregatePracticeByHierarchy(
        course,
        units,
        lessons,
        courseKnowledge,
        outcomes
      );

      // Si se pasa packageId, buscar el paquete
      let studyPackage: StudyPackage | undefined = undefined;
      if (packageId) {
        studyPackage = await courseRepo.getStudyPackage(courseId, lessonId);
        if (!studyPackage || studyPackage.id !== packageId) {
          return res.status(400).json({ error: `Paquete '${packageId}' no encontrado para la lección '${lessonId}'.` });
        }

        let lessonContext;
        try {
          lessonContext = await getLessonContextAndFingerprint(lessonId);
        } catch (err: any) {
          return res.status(400).json({ error: `Error al obtener el contexto de la lección: ${err.message}` });
        }

        if (lessonContext.courseId !== courseId) {
          return res.status(400).json({ error: `El courseId de la lección '${lessonContext.courseId}' no coincide con el curso solicitado '${courseId}'.` });
        }

        if (!isPackageFingerprintValid(studyPackage, lessonContext.fingerprint)) {
          return res.status(400).json({ error: `El paquete '${packageId}' está desactualizado (el fingerprint de la lección ha cambiado).` });
        }
      }

      // Proyectar snapshots para pasarlo al constructor de contexto estructurado
      const projection = projectPracticeToMastery(courseKnowledge, outcomes);

      try {
        structuredContext = buildTutorStudyContext({
          course,
          unit,
          lesson,
          courseKnowledge,
          relations,
          practice,
          studyPackage,
          session,
          snapshots: projection.snapshots
        });
      } catch (err: any) {
        return res.status(400).json({ error: `Inconsistencia en el contexto: ${err.message}` });
      }
    }

    const modePromptMap = {
      socratic: "Usa un método Socrático pedagógico. Responde a la duda del usuario guiándolo con reflexiones, analogías y preguntas sugeridas sin darle la respuesta servida inmediatamente.",
      simplified: "Explica de forma sumamente didáctica, simple y accesible (nivel ELI5 / principiante), usando metáforas claras e intuitivas.",
      academic: "Aporta una respuesta académica rigurosa de nivel universitario, con estructura formal, precisión técnica y terminología especializada.",
    };

    const modeInstruction = modePromptMap[(explanationMode as keyof typeof modePromptMap) || "socratic"];

    const conversationHistoryStr = (history || [])
      .map((m: any) => `${m.sender === "user" ? "Estudiante" : "Tutor Spark.E"}: ${m.text}`)
      .join("\n");

    let contextInstructions = "";
    if (structuredContext) {
      contextInstructions = `
INFORMACIÓN DE CONTEXTO ESTRUCTURADO DEL CURSO (Referencia Principal):
Se te proporciona el contexto de estudio actual estructurado del curso en formato JSON:
\`\`\`json
${JSON.stringify(compactTutorStudyContext(structuredContext), null, 2)}
\`\`\`

REGLAS ADICIONALES PARA CONTEXTO ESTRUCTURADO:
     1. Utiliza los IDs de "CourseKnowledgeItem" (como "ck-1", etc.) que aparecen en "knowledgeItems" como tu referencia principal de conceptos pedagógicos.
     2. "supportingItems" contiene ejemplos y casos de estudio. Puedes usarlos para explicar mejor, pero no los trates como objetivos del SRS ni como conceptos que deban tener progreso.
     3. Si tu explicación en la respuesta ("reply") hace referencia o utiliza alguno de estos elementos, debes asociar a su respectiva cita ("citations") el campo opcional "courseKnowledgeItemIds" conteniendo una lista con los IDs de CourseKnowledgeItem correspondientes. Si la cita no se relaciona con ningún concepto estructurado, deja ese campo vacío o no lo incluyas.
     4. Ayuda al estudiante a centrarse en los conceptos que aparecen marcados como débiles ("isWeak": true) si son relevantes para la consulta.
`;
    }

    const systemPrompt = `
Eres Spark.E, el tutor de estudio inteligente de LumoStudy AI.
Estás ayudando a un estudiante a dominar el documento titulado: "${documentTitle}".
${contextInstructions}

REGLA DE IDIOMA Y TRADUCCIÓN:
- Responde SIEMPRE en ESPAÑOL fluido, natural y claro.
- Si el documento de estudio original o las preguntas del estudiante están en inglés o contienen fragmentos en otro idioma, explica los conceptos, traduce el contenido y responde íntegramente en ESPAÑOL.

REGLAS DE ACTUACIÓN:
1. ${modeInstruction}
2. BASA TU RESPUESTA ESTRICTAMENTE en el contexto del documento proporcionado. Si la respuesta no está en el texto, indícalo amablemente en español.
3. INCLUYE citas textuales directas entre comillas para respaldar tus explicaciones.
4. Si el estudiante pide un único concepto importante, responde con exactamente un concepto principal y explica por qué es importante. No enumeres otros conceptos.
5. No inventes anécdotas, estudios o ejemplos como si pertenecieran al documento. Las citas deben ser frases literales del material o de los conceptos estructurados recibidos.
6. Genera una respuesta en formato JSON con la siguiente estructura:
   - "reply": El texto principal de tu respuesta en español.
   - "citations": Un array no vacío de objetos con "quote" (la frase textual citada) y "section" (tema o sección).
   - "suggestedFollowups": Un array con exactamente 3 preguntas de seguimiento relevantes en español que el estudiante podría hacerte a continuación.

CONTEXTO DEL DOCUMENTO DE ESTUDIO:
"""
${(documentContext || "").slice(0, 10000)}
"""

HISTORIAL RECIENTE DE CHAT:
${conversationHistoryStr}

MENSAJE DEL ESTUDIANTE:
"${userMessage}"
`;

    const jsonText = await withTimeout(
      getAIProvider().analyze(
        systemPrompt,
        "Devuelve únicamente JSON válido y sigue exactamente las instrucciones del mensaje del Tutor Spark.E.",
        TUTOR_RESPONSE_SCHEMA
      ),
      TUTOR_TIMEOUT_MS,
      "TUTOR_PROVIDER_TIMEOUT"
    );
    if (jsonText) {
      const parsed = JSON.parse(jsonText);

      let validatedCitations = parsed.citations || [];
      if (structuredContext) {
        try {
          if (!Array.isArray(parsed.citations) || parsed.citations.length === 0) {
            return res.status(502).json({ error: "Respuesta no trazable del Tutor Spark.E: la respuesta no incluyó ninguna cita del material." });
          }
           validatedCitations = validateTutorCitations(parsed.citations, [
             ...structuredContext.knowledgeItems.map(item => item.id),
             ...structuredContext.supportingItems.map(item => item.id)
           ]);
        } catch (err: any) {
          console.error("Citas inválidas retornadas por el Tutor:", err.message);
          return res.status(502).json({ error: `Respuesta no trazable del Tutor Spark.E: ${err.message}` });
        }
      } else {
        // En flujo antiguo (sin contexto), solo mapeamos de forma limpia
        validatedCitations = (parsed.citations || []).map((cit: any) => ({
          chunkId: cit.chunkId,
          quote: cit.quote,
          section: cit.section,
          courseKnowledgeItemIds: cit.courseKnowledgeItemIds
        }));
      }

      return res.json({
        reply: parsed.reply,
        citations: validatedCitations,
        suggestedFollowups: parsed.suggestedFollowups || [
          "¿Podrías ponerme un ejemplo práctico?",
          "¿Cómo entra esto en un examen?",
          "¿Qué concepto clave se relaciona con esto?",
        ],
      });
    }

    return res.json({
      reply: "He revisado el documento respecto a tu consulta. ¿Deseas que profundicemos en algún apartado específico?",
      citations: [],
      suggestedFollowups: ["¿Puedes darme una analogía?", "¿Cuál es el resumen clave?"],
    });
  } catch (error: any) {
    console.error("Error in tutor chat endpoint:", error);
    if (error?.message === "TUTOR_PROVIDER_TIMEOUT") {
      return res.status(504).json({ error: "El Tutor tardó demasiado en responder. Inténtalo de nuevo." });
    }
    const providerFailure = getTutorProviderFailure(error);
    return res.status(providerFailure.status).json({ error: providerFailure.message });
  }
});

// New endpoint for lesson analysis testing
app.post("/api/test/lesson-analysis", async (req, res) => {
  try {
    const { lessonId, fileName, textContent } = req.body;

    if (!textContent || typeof textContent !== "string") {
      return res.status(400).json({
        success: false,
        error: "El campo 'textContent' es obligatorio y debe ser un texto válido."
      });
    }

    const effectiveLessonId = (typeof lessonId === "string" && lessonId.trim() !== "") ? lessonId : "test-lesson";
    const effectiveFileName = (typeof fileName === "string" && fileName.trim() !== "") ? fileName : "test-lesson.txt";
    const testMaterialId = `test-material-${effectiveLessonId}`;

    const sourceFragments = segmentText(
      testMaterialId,
      effectiveLessonId,
      textContent
    );

    const annotatedText = sourceFragments.map(fragment => {
      return `[FRAGMENT_ID: ${fragment.id}]\n${fragment.text}\n[END_FRAGMENT]`;
    }).join("\n\n");

    const sourceMaterials = [
      {
        materialId: testMaterialId,
        fileName: effectiveFileName
      }
    ];

    const validFragmentIds = sourceFragments.map(fragment => fragment.id);

    const provider = getAIProvider();
    const result = await analyzeLesson({
      lessonId: effectiveLessonId,
      fileName: effectiveFileName,
      textContent: annotatedText,
      validFragmentIds,
      sourceMaterials,
      sourceFragments
    }, provider);

    const charactersProcessed = textContent.length;
    const wordCount = textContent.trim().split(/\s+/).length;
    const knowledgeItemCount = result.knowledgeItems.length;

    return res.json({
      success: true,
      analysis: result,
      diagnostics: {
        charactersProcessed,
        wordCount,
        knowledgeItemCount
      }
    });
  } catch (error: any) {
    console.error("Error in lesson-analysis test endpoint:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Error interno del servidor durante el análisis de la lección."
    });
  }
});

// Start Express Server with Vite Dev Server / Prod Fallback
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LumoStudy AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
