import fs from "fs";
import path from "path";
import {
  AI_MODEL_OPTIONS,
  ALLOWED_MODELS,
  ALLOWED_PROVIDERS,
  getProviderForModel,
  isAiModel,
  isAiModelSelection,
  isAiProvider,
  type AiModel,
  type AiProvider
} from "../../src/config/aiProviderConfig";

export { AI_MODEL_OPTIONS, ALLOWED_MODELS, ALLOWED_PROVIDERS, getProviderForModel, isAiModelSelection };
export type AllowedModel = AiModel;
export type AllowedProvider = AiProvider;

// Keep the persisted config beside the other server data in dev and bundled CJS builds.
const CONFIG_PATH = path.join(process.cwd(), "server", "data", "model_config.json");
const DEFAULT_MODEL: AllowedModel = "google/gemini-3.7-flash";
const DEFAULT_PROVIDER: AllowedProvider = "openrouter";

let activeModel: AllowedModel = DEFAULT_MODEL;
let activeProvider: AllowedProvider = DEFAULT_PROVIDER;

// Load persisted configuration if exists
try {
  const dir = path.dirname(CONFIG_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (fs.existsSync(CONFIG_PATH)) {
    const data = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
    if (data && isAiModel(data.activeModel)) {
      activeModel = data.activeModel;
    }
    if (data && isAiProvider(data.activeProvider)) {
      activeProvider = data.activeProvider;
    }
    if (!isAiModelSelection(activeProvider, activeModel)) {
      activeProvider = DEFAULT_PROVIDER;
      activeModel = DEFAULT_MODEL;
    }
  }
} catch (error) {
  console.error("Error loading model config:", error);
}

export function getActiveModel(): AllowedModel {
  return activeModel;
}

export function getActiveProvider(): AllowedProvider {
  return activeProvider;
}

function persistConfig(): void {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify({ activeProvider, activeModel }, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving AI config:", error);
  }
}

export function setActiveModel(model: AllowedModel): void {
  if (!isAiModelSelection(activeProvider, model)) {
    throw new Error(`Modelo no permitido: ${model}`);
  }
  activeModel = model;
  persistConfig();
}

export function setActiveSelection(provider: AllowedProvider, model: AllowedModel): void {
  if (!isAiModelSelection(provider, model)) {
    throw new Error(`Combinación de proveedor y modelo no permitida: ${provider} / ${model}`);
  }
  activeProvider = provider;
  activeModel = model;
  persistConfig();
}
