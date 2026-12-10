# Contributing to Alethia Frontend

1. **Strict Separation of Secrets**: Never store client secrets, database credentials, or private keys in the frontend repository.
2. **Contract Consistency**: Adhere to OpenAPI contracts published by `alethia-backend`.
3. **Correlation Headers**: All HTTP communications must pass `urc`, `unique-reference-code`, and `clientTimestamp` via `src/services/apiClient.ts`.

