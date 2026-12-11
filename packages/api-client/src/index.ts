// Types generated from the API contract docs/api/openapi.yaml. Do not edit schema.d.ts by hand.
// Regenerate: pnpm --filter @flygolf/api-client generate
// From the Swagger of a running API: OPENAPI_URL=<api>/api-json pnpm --filter @flygolf/api-client generate
import type { components, operations, paths } from './schema';

export type { components, operations, paths };

type Schemas = components['schemas'];

export type Me = Schemas['Me'];
export type AuthSession = Schemas['AuthSession'];
export type AuthTokens = Schemas['AuthTokens'];
export type AccountRole = Schemas['AccountRole'];
export type GolferProfile = Schemas['GolferProfile'];
export type GolferProfileUpdate = Schemas['GolferProfileUpdate'];
export type Area = Schemas['Area'];
export type ApiErrorBody = Schemas['Error'];
export type ApiErrorCode = Schemas['ErrorCode'];
