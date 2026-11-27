import { Router } from "express";
import {
  ALLOWED_MODELS,
  ALLOWED_PROVIDERS,
  getProviderForModel,
  getActiveModel,
  getActiveProvider,
  isAiModelSelection,
  setActiveSelection
} from "../knowledge/modelConfig";

const router = Router();

router.get("/active-model", (_req, res) => {
  try {
    res.json({
      success: true,
      activeModel: getActiveModel(),
      provider: getActiveProvider()
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/active-model", (req, res) => {
  try {
    const { model, provider } = req.body;
    const requestedProvider = provider ?? getProviderForModel(model);
    if (!ALLOWED_MODELS.includes(model)) {
      return res.status(400).json({ error: `Modelo no permitido. Debe ser uno de: ${ALLOWED_MODELS.join(", ")}` });
    }
    if (provider !== undefined && !ALLOWED_PROVIDERS.includes(provider)) {
      return res.status(400).json({ error: `Proveedor no permitido. Debe ser uno de: ${ALLOWED_PROVIDERS.join(", ")}` });
    }
    if (!requestedProvider || !isAiModelSelection(requestedProvider, model)) {
      return res.status(400).json({ error: "El proveedor y el modelo seleccionados no corresponden." });
    }
    setActiveSelection(requestedProvider, model);
    res.json({ success: true, activeModel: getActiveModel(), provider: getActiveProvider() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
