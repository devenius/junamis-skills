// Typed errors and the fixed exit-code table for the communication CLI.
//
// Every failure carries one machine code and one exit code. The CLI prints the
// code and a short line; a stack trace is never shown to an agent.

export const COMM_EXIT = Object.freeze({
  OK: 0,
  ERROR: 1,
  UNAUTHORIZED: 2,
  CONFLICT: 3,
  TRANSITION: 4,
  INVALID: 5,
  NOT_FOUND: 6,
  STALE: 7,
});

export interface CommErrorOptions {
  readonly exitCode?: number;
  readonly detail?: unknown;
}

export class CommError extends Error {
  declare readonly code: string;
  declare readonly exitCode: number;
  declare readonly detail: unknown;

  constructor(message: string, code: string, { exitCode = COMM_EXIT.ERROR, detail = null }: CommErrorOptions = {}) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.exitCode = exitCode;
    this.detail = detail;
  }
}

export class UsageError extends CommError {
  constructor(message: string, options: CommErrorOptions = {}) {
    super(message, "usage", { exitCode: COMM_EXIT.ERROR, ...options });
  }
}

export class UnauthorizedError extends CommError {
  constructor(message = "not authorized for this operation", options: CommErrorOptions = {}) {
    super(message, "unauthorized", { exitCode: COMM_EXIT.UNAUTHORIZED, ...options });
  }
}

export class NotMemberError extends CommError {
  constructor(message = "not a member of this group", options: CommErrorOptions = {}) {
    super(message, "not_a_member", { exitCode: COMM_EXIT.UNAUTHORIZED, ...options });
  }
}

export class NotFoundError extends CommError {
  constructor(message: string, options: CommErrorOptions = {}) {
    super(message, "not_found", { exitCode: COMM_EXIT.NOT_FOUND, ...options });
  }
}

export class ConflictError extends CommError {
  constructor(message: string, options: CommErrorOptions = {}) {
    super(message, "conflict", { exitCode: COMM_EXIT.CONFLICT, ...options });
  }
}

export class TransitionError extends CommError {
  constructor(message: string, options: CommErrorOptions = {}) {
    super(message, "invalid_state_transition", { exitCode: COMM_EXIT.TRANSITION, ...options });
  }
}

export class InvalidInputError extends CommError {
  constructor(message: string, options: CommErrorOptions = {}) {
    super(message, "invalid_input", { exitCode: COMM_EXIT.INVALID, ...options });
  }
}

export class StaleLeaseError extends CommError {
  constructor(message = "execution lease is stale or owned by another instance", options: CommErrorOptions = {}) {
    super(message, "stale_lease", { exitCode: COMM_EXIT.STALE, ...options });
  }
}

export class FencingError extends CommError {
  constructor(message = "delivery fence changed", options: CommErrorOptions = {}) {
    super(message, "fencing_lost", { exitCode: COMM_EXIT.STALE, ...options });
  }
}

export function isCommError(error: unknown): error is CommError {
  return error instanceof CommError;
}
