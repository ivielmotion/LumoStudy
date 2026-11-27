import { getActiveModel } from "./modelConfig";
import { generateStructuredJson } from "./aiProviderRuntime";
import type { AIProvider } from "./lessonAnalyzer";

/** Adaptador de Google Gemini directo para el contrato común de generación estructurada. */
export class GeminiAIProvider implements AIProvider {
  constructor(private readonly modelOverride?: string) {}

  async analyze(textContent: string, systemInstruction: string, schema: any, signal?: AbortSignal, requestOptions?: { maxTokens?: number; temperature?: number; responseFormat?: boolean }): Promise<string> {
    return generateStructuredJson({
      provider: "gemini",
      model: this.modelOverride || getActiveModel(),
      prompt: textContent,
      systemInstruction,
      schema: requestOptions?.responseFormat === false ? undefined : schema,
      signal,
      maxTokens: requestOptions?.maxTokens,
      temperature: requestOptions?.temperature
    });
  }
}
