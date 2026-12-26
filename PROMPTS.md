# AI Prompts and Extraction Schema

AI is optional and only supports workload extraction. It does not calculate spend or savings. The system prompt enumerates exact current catalog IDs dynamically from `MODEL_CATALOG`; invalid IDs are normalized to a provider catalog entry and marked inferred. The user must review inferred fields. `batchEligiblePct` is set to zero because batch savings are disabled pending verified exact discounts.

The extraction request is bounded to 4,000 input characters, 1,200 output tokens, a timeout, one retry and an application $5/day reservation. The provider key is unset in the local setup. Intake fails closed without persistent spend accounting. No provider calls or outcomes are claimed here.

The request schema is `IntakeExtractionOutputSchema` in `shared/src/types.ts`; the prompt is `INTAKE_SYSTEM_PROMPT` in `backend/src/services/llmIntake.ts`. Malformed JSON, unknown model aliases, schema errors, timeout and upstream errors fall back to manual entry. Extraction guesses are not customer evidence or measured workload data.
