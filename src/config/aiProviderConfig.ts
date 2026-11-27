export type AiProvider = "openrouter" | "nvidia" | "gemini";

export interface AiModelOption {
  readonly provider: AiProvider;
  readonly model: string;
  readonly label: string;
}

// Lista única para que la interfaz y el servidor acepten exactamente las mismas opciones.
export const AI_MODEL_OPTIONS = [
  { provider: "openrouter", model: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { provider: "openrouter", model: "google/gemini-3.6-flash", label: "Gemini 3.6 Flash" },
  { provider: "openrouter", model: "google/gemini-3.7-flash", label: "Gemini 3.7 Flash" },
  { provider: "nvidia", model: "deepseek-ai/deepseek-v4-pro-0813", label: "DeepSeek V4 Pro" },
  { provider: "nvidia", model: "deepseek-ai/deepseek-v4-flash-0731", label: "DeepSeek V4 Flash" },
  { provider: "nvidia", model: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "Nemotron 3.5 Lightning 30B" },
  { provider: "gemini", model: "gemini-3.5-flash", label: "Gemini 3.5 Flash (gratuito)" }
] as const satisfies readonly AiModelOption[];

export const ALLOWED_PROVIDERS = ["openrouter", "nvidia", "gemini"] as const satisfies readonly AiProvider[];
export const ALLOWED_MODELS = AI_MODEL_OPTIONS.map(option => option.model) as readonly string[];

export type AiModel = typeof AI_MODEL_OPTIONS[number]["model"];

export function isAiProvider(value: unknown): value is AiProvider {
  return typeof value === "string" && (ALLOWED_PROVIDERS as readonly string[]).includes(value);
}

export function isAiModel(value: unknown): value is AiModel {
  return typeof value === "string" && (ALLOWED_MODELS as readonly string[]).includes(value);
}

export function isAiModelSelection(provider: unknown, model: unknown): provider is AiProvider {
  return isAiProvider(provider) && isAiModel(model)
    && AI_MODEL_OPTIONS.some(option => option.provider === provider && option.model === model);
}

export function getProviderForModel(model: unknown): AiProvider | undefined {
  if (!isAiModel(model)) return undefined;
  return AI_MODEL_OPTIONS.find(option => option.model === model)?.provider;
}

export function getAiModelOptionKey(provider: AiProvider, model: string): string {
  return `${provider}::${model}`;
}

export function findAiModelOption(key: string): AiModelOption | undefined {
  return AI_MODEL_OPTIONS.find(option => getAiModelOptionKey(option.provider, option.model) === key);
}
