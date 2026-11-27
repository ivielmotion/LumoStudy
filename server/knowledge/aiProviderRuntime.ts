import { AllowedModel, AllowedProvider, getActiveModel, getActiveProvider } from "./modelConfig";

export interface StructuredGenerationOptions {
  prompt: string;
  systemInstruction?: string;
  schema?: any;
  temperature?: number;
  maxTokens?: number;
  provider?: AllowedProvider;
  model?: AllowedModel | string;
  signal?: AbortSignal;
}

function mapSchemaType(type: unknown, target: "google" | "standard"): unknown {
  if (typeof type !== "string") return type;
  const googleTypes: Record<string, string> = {
    object: "OBJECT", string: "STRING", array: "ARRAY", integer: "INTEGER", boolean: "BOOLEAN", number: "NUMBER"
  };
  const standardTypes: Record<string, string> = Object.fromEntries(
    Object.entries(googleTypes).map(([key, value]) => [value, key])
  );
  return target === "google"
    ? googleTypes[type.toLowerCase()] || type
    : standardTypes[type.toUpperCase()] || type;
}

function convertSchema(schema: any, target: "google" | "standard"): any {
  if (!schema || typeof schema !== "object") return schema;
  if (Array.isArray(schema)) return schema.map(item => convertSchema(item, target));
  const converted: Record<string, any> = {};
  for (const [key, value] of Object.entries(schema)) {
    converted[key] = key === "type" ? mapSchemaType(value, target) : convertSchema(value, target);
  }
  return converted;
}

export class AIProviderRequestError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "AIProviderRequestError";
  }
}

function safeOpenRouterError(errorText: string): string {
  try {
    const parsed = JSON.parse(errorText);
    const raw = parsed?.error?.metadata?.raw;
    if (typeof raw === "string") {
      try {
        const nested = JSON.parse(raw);
        const nestedMessage = String(nested?.error?.message || "").trim();
        if (nestedMessage) return nestedMessage;
      } catch {
        // El proveedor puede enviar texto libre. No se expone en la interfaz.
      }
    }
    const message = String(parsed?.error?.message || "").trim();
    return message || "solicitud rechazada por el proveedor";
  } catch {
    return "solicitud rechazada por el proveedor";
  }
}

async function generateWithOpenRouter(options: StructuredGenerationOptions, model: string): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY || "";
  if (!apiKey) throw new Error("OPENROUTER_API_KEY no configurada. Edita .env.local.");
  const body: Record<string, any> = {
    model,
    messages: [
      ...(options.systemInstruction ? [{ role: "system", content: options.systemInstruction }] : []),
      { role: "user", content: options.prompt }
    ],
    temperature: options.temperature ?? 0.1,
    // El inventario completo de una unidad puede superar el límite corto de
    // una respuesta normal. Este es solo un máximo; OpenRouter factura los
    // tokens realmente generados, no toda la reserva.
    max_tokens: options.maxTokens ?? (model.includes("gemini-2.5") ? 32768 : (model.includes("3.6") || model.includes("3.7") ? 16384 : 4096)),
    stream: false,
    // OpenRouter puede enrutar el mismo modelo a distintos proveedores. Esta
    // condición evita una ruta que acepte la petición pero ignore el esquema.
    provider: { require_parameters: true, allow_fallbacks: true }
  };
  if (model.includes("gemini-2.5")) {
    // Un presupuesto explícito evita que Gemini 2.5 consuma toda la salida en
    // pensamiento y termine con message.content vacío en respuestas largas.
    body.reasoning = { max_tokens: 1024, exclude: true };
  } else if (model.includes("3.6") || model.includes("3.7")) {
    body.reasoning = { effort: "low", exclude: true };
  }
  if (options.schema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "lumostudy_response", strict: false, schema: convertSchema(options.schema, "standard") }
    };
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://lumostudy.ai",
      "X-Title": "LumoStudy AI"
    },
    body: JSON.stringify(body),
    signal: options.signal
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new AIProviderRequestError(`OpenRouter no pudo completar la solicitud (${response.status}): ${safeOpenRouterError(errorText)}`, response.status);
  }
  const data = await response.json() as any;
  const finishReason = data.choices?.[0]?.finish_reason;
  if (finishReason === "length") {
    throw new Error("OpenRouter interrumpió la respuesta porque alcanzó el límite de salida antes de cerrar el JSON.");
  }
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    const completionTokens = Number(data.usage?.completion_tokens || 0);
    throw new Error(`La respuesta de OpenRouter quedó vacía (final: ${finishReason || "desconocido"}; tokens de salida: ${completionTokens}).`);
  }
  return content;
}

async function generateWithNvidia(options: StructuredGenerationOptions, model: string): Promise<string> {
  const apiKey = process.env.NVIDIA_API_KEY || "";
  if (!apiKey) throw new Error("NVIDIA_API_KEY no configurada. Edita .env.local.");

  const body: Record<string, any> = {
    model,
    messages: [
      ...(options.systemInstruction ? [{ role: "system", content: options.systemInstruction }] : []),
      { role: "user", content: options.prompt }
    ],
    temperature: options.temperature ?? 0.1,
    max_tokens: options.maxTokens ?? 8192,
    stream: false
  };
  if (options.schema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "lumostudy_response", strict: false, schema: convertSchema(options.schema, "standard") }
    };
  }
  if (model.startsWith("deepseek-ai/deepseek-v4-")) {
    // DeepSeek V4 puede consumir toda la salida en razonamiento interno si
    // solo recibe chat_template_kwargs. La copia del laboratorio desactiva
    // ambos canales para que llegue el JSON final que necesita el SMA.
    body.reasoning_effort = "none";
    body.chat_template_kwargs = { thinking: false };
  }

  const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(body),
    signal: options.signal
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new AIProviderRequestError(`Error de API de NVIDIA NIM: ${response.status} - ${errorText}`, response.status);
  }
  const data = await response.json() as any;
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("La respuesta de NVIDIA NIM no contiene contenido.");
  }
  return content;
}

async function generateWithGemini(options: StructuredGenerationOptions, model: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY || "";
  if (!apiKey) throw new Error("GEMINI_API_KEY no configurada. Edita .env.local.");

  const generationConfig: Record<string, any> = {
    // El Documento Maestro puede ser bastante mayor que una pregunta. Gemini
    // 3.5 Flash admite hasta 65k tokens de salida; reservar 32k evita cortar el
    // JSON sin obligar al modelo a utilizarlos todos.
    maxOutputTokens: options.maxTokens ?? 32768,
    // Para extracción estructurada no hace falta el razonamiento medio que el
    // modelo activa por defecto. Un nivel mínimo deja el presupuesto para el
    // JSON final y reproduce el comportamiento directo usado en el laboratorio.
    thinkingConfig: { thinkingLevel: "minimal" },
    responseMimeType: "application/json"
  };
  if (options.schema) generationConfig.responseSchema = convertSchema(options.schema, "google");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        ...(options.systemInstruction
          ? { systemInstruction: { parts: [{ text: options.systemInstruction }] } }
          : {}),
        contents: [{ role: "user", parts: [{ text: options.prompt }] }],
        generationConfig
      }),
      signal: options.signal
    }
  );
  if (!response.ok) {
    let detail = "";
    try {
      const payload = await response.json() as any;
      detail = typeof payload?.error?.message === "string" ? ` - ${payload.error.message}` : "";
    } catch {
      detail = "";
    }
    throw new AIProviderRequestError(`Error de API de Google Gemini: ${response.status}${detail}`, response.status);
  }
  const data = await response.json() as any;
  const candidate = data.candidates?.[0];
  const finishReason = typeof candidate?.finishReason === "string" ? candidate.finishReason : "";
  const content = candidate?.content?.parts
    // Las partes de pensamiento no forman parte del JSON que consume LumoStudy.
    ?.filter((part: any) => part?.thought !== true)
    .map((part: any) => typeof part?.text === "string" ? part.text : "")
    .join("");
  if (typeof content !== "string" || !content.trim()) {
    const reason = finishReason ? ` Motivo: ${finishReason}.` : "";
    throw new Error(`La respuesta de Google Gemini no contiene contenido.${reason}`);
  }
  if (finishReason && finishReason !== "STOP" && finishReason !== "FINISH_REASON_UNSPECIFIED") {
    throw new Error(`Google Gemini interrumpió la respuesta antes de terminar el JSON. Motivo: ${finishReason}.`);
  }
  return content;
}

export function generateStructuredJson(options: StructuredGenerationOptions): Promise<string> {
  const provider = options.provider || getActiveProvider();
  const model = options.model || getActiveModel();
  if (provider === "nvidia") return generateWithNvidia(options, model);
  if (provider === "gemini") return generateWithGemini(options, model);
  return generateWithOpenRouter(options, model);
}
