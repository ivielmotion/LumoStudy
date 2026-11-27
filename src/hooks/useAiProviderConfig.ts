import { useEffect, useState } from "react";
import { fetchActiveModel, setActiveModel } from "../services/api";
import {
  AI_MODEL_OPTIONS,
  findAiModelOption,
  getAiModelOptionKey,
  isAiProvider
} from "../config/aiProviderConfig";

interface AiConfigError {
  error: unknown;
  fallback: string;
}

export function useAiProviderConfig() {
  const defaultOption = AI_MODEL_OPTIONS[2];
  const [activeModelSelection, setActiveModelSelection] = useState(
    getAiModelOptionKey(defaultOption.provider, defaultOption.model)
  );
  const [error, setError] = useState<AiConfigError | null>(null);

  useEffect(() => {
    fetchActiveModel()
      .then(data => {
        if (isAiProvider(data.provider) && findAiModelOption(getAiModelOptionKey(data.provider, data.activeModel))) {
          setActiveModelSelection(getAiModelOptionKey(data.provider, data.activeModel));
        }
      })
      .catch(error => setError({ error, fallback: "No se pudo cargar el modelo de IA seleccionado." }));
  }, []);

  const handleModelChange = async (selection: string) => {
    const option = findAiModelOption(selection);
    if (!option) {
      setError({ error: new Error("Modelo de IA no reconocido."), fallback: "No se pudo seleccionar el modelo de IA." });
      return;
    }
    try {
      await setActiveModel(option.model, option.provider);
      setActiveModelSelection(selection);
    } catch (error) {
      setError({ error, fallback: "No se pudo guardar el modelo de IA seleccionado." });
    }
  };

  return { activeModelSelection, handleModelChange, error };
}
