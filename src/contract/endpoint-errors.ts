// The errors an endpoint can answer: its own, and those it shares with every other like it.
// Not in index.ts: only the mock and the OpenAPI document read it, never the app.
import { needsIdempotencyKey, type Access, type AnyEndpoint } from './endpoint.ts'
import { PROBLEM_CODE, type ProblemCode } from './problems.ts'

const IDEMPOTENCY_CODES = [
  PROBLEM_CODE.idempotency_key_missing,
  PROBLEM_CODE.idempotency_key_in_use,
  PROBLEM_CODE.idempotency_key_reused,
]

const COMPLIANCE_CODES = [PROBLEM_CODE.signed_out, PROBLEM_CODE.compliance_only]

/** Who an endpoint turns away, by who may call it. */
const ACCESS_CODES = {
  public: [],
  signed_in: [PROBLEM_CODE.signed_out],
  compliance: COMPLIANCE_CODES,
} satisfies Record<Access, ProblemCode[]>

const VERSION_CODES = [PROBLEM_CODE.version_out_of_date, PROBLEM_CODE.version_missing]

/** A refusal worked out from what kind of endpoint it is, so no endpoint lists it and any handler may answer it. */
export type SharedCode =
  | typeof PROBLEM_CODE.invalid_request
  | (typeof IDEMPOTENCY_CODES)[number]
  | (typeof COMPLIANCE_CODES)[number]
  | (typeof VERSION_CODES)[number]

/** The backend failing, which the document describes once for every endpoint. */
export type ServerErrorCode =
  | typeof PROBLEM_CODE.internal_error
  | typeof PROBLEM_CODE.bad_gateway
  | typeof PROBLEM_CODE.unavailable
  | typeof PROBLEM_CODE.timed_out

/** Every refusal an endpoint can answer. The backend failing isn't one: any endpoint can. */
export const refusalsOf = ({ method, access, body, query, versioned, errors = [] }: AnyEndpoint): ProblemCode[] => [
  ...(body || query ? [PROBLEM_CODE.invalid_request] : []),
  ...(needsIdempotencyKey(method) ? IDEMPOTENCY_CODES : []),
  ...ACCESS_CODES[access],
  ...(versioned ? VERSION_CODES : []),
  ...errors,
]
