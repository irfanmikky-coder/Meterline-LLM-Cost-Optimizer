import {
  IntakeExtractionOutput,
  IntakeExtractionOutputSchema,
  MODEL_CATALOG,
  PROVIDER_IDS,
  ProviderId,
  getModelById,
} from '@meterline/shared';
import { config, isLlmConfigured } from '../config.js';
import { SpendTracker, dailySpendTracker } from './spendTracker.js';

export const MAX_INTAKE_TEXT_LENGTH = 4000;

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload extraction assistant for Meterline LLM Cost Optimizer.
Your ONLY job is to extract LLM API workload parameters from the user's plain-English description into valid JSON.
Do NOT calculate prices or savings.

Supported providers and modelId values:
- openai: "gpt-4o" (flagship), "o3-mini" (mid), "gpt-4o-mini" (small)
- anthropic: "claude-opus" (flagship), "claude-sonnet" (mid), "claude-haiku" (small)
- google: "gemini-2.5-pro" (flagship), "gemini-2.5-flash" (mid), "gemini-2.5-flash-lite" (small)
- mistral: "mistral-large" (flagship), "mistral-small" (mid), "ministral-8b" (small)
- deepseek: "deepseek-v4-pro" (flagship), "deepseek-flash" (mid), "deepseek-flash-offpeak" (small)
- together: "llama-3.3-70b-turbo" (flagship), "llama-4-maverick" (mid), "llama-3.1-8b-turbo" (small)

Supported taskType values: "chat", "classification", "summarisation", "code_generation", "rag_qa", "agentic".
Supported qualityRequirement values: "frontier", "good_enough", "cheapest".

Rules:
1. Extract one entry per distinct workload described (e.g. a support bot + a nightly tagging job = 2 workloads).
2. If the user omits exact token counts, request volumes, prefix %, or batch %, make a reasonable engineering estimate AND list every estimated/guessed field name in "inferredFields" (e.g. ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"]).
3. If the user says "GPT-4-class" or "GPT-4", map to provider "openai", modelId "gpt-4o" and include "modelId" in inferredFields.
4. For nightly/async/offline jobs, set batchEligiblePct to 100 (or appropriate %) and include "batchEligiblePct" in inferredFields if not explicitly stated.
5. Return ONLY a JSON object matching:
{
  "workloads": [
    {
      "label": string,
      "provider": ProviderId,
      "modelId": string,
      "requestsPerMonth": number,
      "avgInputTokens": number,
      "avgOutputTokens": number,
      "taskType": TaskType,
      "qualityRequirement": QualityRequirement,
      "repeatedPrefixPct": number (0-100),
      "batchEligiblePct": number (0-100),
      "inferredFields": string[],
      "assumptionsNote": string
    }
  ],
  "missingInfoWarnings": string[]
}`;

export type IntakeResult =
  | {
      ok: true;
      data: IntakeExtractionOutput;
      modelUsed: string;
    }
  | {
      ok: false;
      fallbackToManual: true;
      errorCode:
        | 'LLM_NOT_CONFIGURED'
        | 'DAILY_SPEND_CAP_REACHED'
        | 'INPUT_TOO_LONG'
        | 'TIMEOUT'
        | 'INVALID_JSON'
        | 'SCHEMA_VALIDATION_FAILED'
        | 'UPSTREAM_ERROR';
      message: string;
      statusCode: number;
    };

function normalizeExtractedWorkloads(parsed: IntakeExtractionOutput): IntakeExtractionOutput {
  const normalized = parsed.workloads.map((w) => {
    const inferred = new Set(w.inferredFields);
    let provider: ProviderId = PROVIDER_IDS.includes(w.provider) ? w.provider : 'openai';
    let modelId = w.modelId;

    const exact = getModelById(modelId);
    if (!exact) {
      // Fall back to first model of the provider if LLM hallucinated a model alias
      const providerFallback = MODEL_CATALOG.find((m) => m.provider === provider) ?? MODEL_CATALOG[0];
      modelId = providerFallback.id;
      provider = providerFallback.provider;
      inferred.add('modelId');
    } else if (exact.provider !== provider) {
      provider = exact.provider;
      inferred.add('provider');
    }

    return {
      ...w,
      provider,
      modelId,
      inferredFields: Array.from(inferred),
    };
  });

  return {
    workloads: normalized,
    missingInfoWarnings: parsed.missingInfoWarnings,
  };
}

export function validateRawLlmJson(rawContent: string): IntakeResult {
  let jsonValue: unknown;
  try {
    jsonValue = JSON.parse(rawContent);
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'INVALID_JSON',
      message:
        'AI extraction returned malformed JSON. Please enter your workload manually below.',
      statusCode: 502,
    };
  }

  const result = IntakeExtractionOutputSchema.safeParse(jsonValue);
  if (!result.success) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'SCHEMA_VALIDATION_FAILED',
      message:
        'AI extraction output did not match the required workload schema. Please use the manual form.',
      statusCode: 502,
    };
  }

  return {
    ok: true,
    data: normalizeExtractedWorkloads(result.data),
    modelUsed: config.llm.model,
  };
}

export async function extractWorkloadsFromText(
  description: string,
  options: {
    tracker?: SpendTracker;
    fetchImpl?: typeof fetch;
    llmConfiguredOverride?: boolean;
  } = {}
): Promise<IntakeResult> {
  const tracker = options.tracker ?? dailySpendTracker;
  const fetchFn = options.fetchImpl ?? fetch;
  const configured = options.llmConfiguredOverride ?? isLlmConfigured();

  const trimmed = description.trim();
  if (!trimmed || trimmed.length > MAX_INTAKE_TEXT_LENGTH) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'INPUT_TOO_LONG',
      message: `Description must be between 1 and ${MAX_INTAKE_TEXT_LENGTH} characters.`,
      statusCode: 400,
    };
  }

  if (!configured) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'LLM_NOT_CONFIGURED',
      message:
        'Plain-English AI intake is currently disabled (no server LLM API key configured). Use the manual workload form below — all cost calculations work identically.',
      statusCode: 503,
    };
  }

  const intakeModel = getModelById(config.llm.model);
  if (!intakeModel) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'LLM_NOT_CONFIGURED',
      message: 'AI intake is disabled because the configured model is not in Meterline’s priced model catalog. Use the manual form.',
      statusCode: 503,
    };
  }

  // Bound each attempt using prompt UTF-8 bytes as a conservative input-token
  // ceiling, max_tokens as the output ceiling, a 25% margin, and both attempts.
  const maxAttempts = 2;
  const inputTokenCeiling = Buffer.byteLength(INTAKE_SYSTEM_PROMPT, 'utf8') + Buffer.byteLength(trimmed, 'utf8');
  const perAttemptCeiling = ((inputTokenCeiling * intakeModel.inputPer1M) + (1200 * intakeModel.outputPer1M)) / 1_000_000;
  const reservedUsd = Math.ceil(perAttemptCeiling * maxAttempts * 1.25 * 100) / 100;
  let reservation;
  try {
    reservation = await tracker.reserve(reservedUsd);
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'DAILY_SPEND_CAP_REACHED',
      message: 'AI intake is temporarily disabled because the daily spend limit cannot be safely verified. Use the manual workload form.',
      statusCode: 503,
    };
  }
  if (!reservation) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'DAILY_SPEND_CAP_REACHED',
      message: `Daily AI intake budget ($${config.llm.dailySpendCapUsd.toFixed(2)}/day) has been reached. Please use the manual workload form below — all cost calculations remain 100% operational.`,
      statusCode: 429,
    };
  }

  const reconcileSafely = async (actualUsd: number): Promise<boolean> => {
    try {
      await tracker.reconcile(reservation, actualUsd);
      return true;
    } catch {
      return false;
    }
  };

  let uncertainAttemptSpend = 0;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.llm.timeoutMs);

    try {
      const response = await fetchFn(`${config.llm.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.llm.apiKey}`,
        },
        body: JSON.stringify({
          model: config.llm.model,
          temperature: 0.1,
          max_tokens: 1200,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: INTAKE_SYSTEM_PROMPT },
            { role: 'user', content: trimmed },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        if (response.status >= 500 && attempt < maxAttempts) {
          uncertainAttemptSpend += perAttemptCeiling;
          continue;
        }
        if (!(await reconcileSafely(uncertainAttemptSpend + perAttemptCeiling))) {
          return { ok: false, fallbackToManual: true, errorCode: 'UPSTREAM_ERROR', message: 'AI intake stopped because spend accounting could not be confirmed. Please use the manual form.', statusCode: 503 };
        }
        return {
          ok: false,
          fallbackToManual: true,
          errorCode: 'UPSTREAM_ERROR',
          message: `AI intake service returned HTTP ${response.status}. Falling back to manual workload entry.`,
          statusCode: 502,
        };
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };

      // Reconcile reserved budget with actual token-based cost
      const promptTokens = payload.usage?.prompt_tokens ?? 600;
      const completionTokens = payload.usage?.completion_tokens ?? 400;
      const callCost = Math.max(
        0,
        (promptTokens / 1_000_000) * intakeModel.inputPer1M + (completionTokens / 1_000_000) * intakeModel.outputPer1M
      );
      if (!(await reconcileSafely(uncertainAttemptSpend + callCost))) {
        return { ok: false, fallbackToManual: true, errorCode: 'UPSTREAM_ERROR', message: 'AI intake stopped because spend accounting could not be confirmed. Please use the manual form.', statusCode: 503 };
      }

      const content = payload.choices?.[0]?.message?.content ?? '';
      return validateRawLlmJson(content);
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort) {
        if (!(await reconcileSafely(uncertainAttemptSpend + perAttemptCeiling))) {
          return { ok: false, fallbackToManual: true, errorCode: 'UPSTREAM_ERROR', message: 'AI intake stopped because spend accounting could not be confirmed. Please use the manual form.', statusCode: 503 };
        }
        return {
          ok: false,
          fallbackToManual: true,
          errorCode: 'TIMEOUT',
          message:
            'AI intake timed out. Please enter your workload manually below.',
          statusCode: 504,
        };
      }
      if (attempt < maxAttempts) {
        uncertainAttemptSpend += perAttemptCeiling;
        continue;
      }
      if (!(await reconcileSafely(uncertainAttemptSpend + perAttemptCeiling))) {
        return { ok: false, fallbackToManual: true, errorCode: 'UPSTREAM_ERROR', message: 'AI intake stopped because spend accounting could not be confirmed. Please use the manual form.', statusCode: 503 };
      }
      return {
        ok: false,
        fallbackToManual: true,
        errorCode: 'UPSTREAM_ERROR',
        message:
          'Unable to reach the AI intake service. Falling back to manual workload entry.',
        statusCode: 502,
      };
    }
  }

  if (!(await reconcileSafely(reservedUsd))) {
    return { ok: false, fallbackToManual: true, errorCode: 'UPSTREAM_ERROR', message: 'AI intake stopped because spend accounting could not be confirmed. Please use the manual form.', statusCode: 503 };
  }

  return {
    ok: false,
    fallbackToManual: true,
    errorCode: 'UPSTREAM_ERROR',
    message: 'AI intake failed. Please use the manual workload form.',
    statusCode: 502,
  };
}
