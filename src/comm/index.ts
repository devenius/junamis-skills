// Public entry point for the CACC service. Tests and embedding callers import
// from here; the CLI is a thin wrapper over the same functions.

export { openComm, initComm, identityFor } from "./service.js";
export type { CommContext, InitResult, OpenCommInput } from "./service.js";
export { commPaths, resolveCommRoot, sharedGitDir, ensureProject } from "./paths.js";
export type { CommPaths, ProjectFile } from "./paths.js";
export { CommStore, SCHEMA_VERSION } from "./store.js";
export { COMM_EXIT, CommError, isCommError } from "./errors.js";
export { makeId, ulid } from "./ids.js";
export {
  ensureOrchestrator,
  registerAgent,
  resolveIdentity,
  resolveToken,
  revokeInstanceTokens,
  hashToken,
} from "./identity.js";
export type { CredentialFile } from "./identity.js";
export {
  createGroup,
  addMembers,
  removeMembers,
  groupView,
  listGroups,
  setGroupStatus,
  memberAgents,
  isMember,
  requireGroup,
  requireOrchestrator,
} from "./groups.js";
export {
  dispatch,
  resume,
  heartbeat,
  finish,
  stop,
  listPresence,
  expireStaleExecutions,
  startOrchestratorPresence,
  buildBacklog,
  liveExecutionForAgent,
  DEFAULT_LEASE_TTL_MS,
} from "./presence.js";
export { send, readGroup, readChannel, inbox, ack, watch, MAX_CONTENT_BYTES } from "./messages.js";
export type { SendInput, SendResult, InboxItem } from "./messages.js";
export { reconcile, projectJournals, clearInstanceMarkers, waitForDelivery, markerPath } from "./delivery.js";
export type { ReconcileSummary } from "./delivery.js";
export { propose, respond, transitionDecision, reviseDecision, getDecision, listDecisions } from "./decisions.js";
export { claim, renewClaim, releaseClaim, listClaims, releaseClaimsForAssignment, normalizeResource } from "./claims.js";
export { ensureOwnerFile, parseOwnerDocument, readOwner, ingestOwnerRequests, recordOwnerOutcome, OWNER_SEED } from "./owner.js";
export type { OwnerRequestEntry, OwnerParseResult } from "./owner.js";
export { publishHandoff, handoffHistory, ensureHandoffFile, readHandoff, HANDOFF_SEED } from "./handoff.js";
export { run } from "./cli.js";
