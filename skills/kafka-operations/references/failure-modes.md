# Kafka operations failure modes

## When to load this reference

Load when a cluster symptom needs a likely cause, a detection signal, a safe first step and an owner. Confirm current state before acting; several "fixes" here are destructive if applied blindly.

## Under-replicated partitions

**Detect:** `UnderReplicatedPartitions` sustained above zero; `IsrShrinksPerSec` rising; one broker's fetch lag high.

**Causes:** broker down or restarting, disk slow/full, network partition, GC pauses, follower throttling, reassignment exceeding capacity.

**Safe step:** check the broker's disk, CPU, GC and network first. Restore the replica by fixing the resource. Do not reassign partitions to "clear" the metric while the broker is unhealthy.

## Under-min-ISR and produce failures

**Detect:** `UnderMinIsrPartitionCount > 0`; producers see `NotEnoughReplicas` or `NotEnoughReplicasAfterAppend`.

**Meaning:** with `acks=all`, writes are rejected. Data is not silently lost; the pipeline stalls.

**Safe step:** restore ISR. Do not lower `min.insync.replicas` or enable unclean election to silence it. If replicas cannot return, report the availability/durability trade to the owner and choose explicitly.

## Unclean leader election / data loss

**Detect:** `UncleanLeaderElectionsPerSec > 0`; offset gaps; diverged replicas.

**Meaning:** a non-ISR replica became leader, so acknowledged records may be gone.

**Safe step:** preserve logs, identify which records are missing, restore from a mirror or backup if one exists, and record the loss. Do not overwrite the surviving replica's data.

## Disk full or offline log directory

**Detect:** `LogDirectoryOffline=1`; free space falling; broker stops appending.

**Safe step:** stop non-critical producers, move or export data, add disk or broker. Shortening retention destroys replay data and needs the data owner's approval. Never delete segment files by hand.

## Controller quorum trouble

**Detect:** no quorum leader; metadata requests hang; `ActiveControllerCount` zero or more than one; commit latency climbing.

**Safe step:** inspect surviving controllers, preserve metadata logs and snapshots, and follow the documented KRaft recovery. Reformatting metadata logs is data loss.

## Reassignment never finishes

**Detect:** `ReassigningPartitions` high; throttled bytes low; ISR degraded.

**Cause:** throttles too tight, a broker too small, or a disk bottleneck.

**Safe step:** adjust throttle in a window while watching client latency; pause and reschedule rather than pushing through an outage.

## Rolling upgrade regression

**Detect:** under-min-ISR, client errors, or metadata errors after a broker roll; feature level not finalized.

**Safe step:** stop the roll, assess one broker at a time. If the metadata version cannot be downgraded, roll forward with the documented guide. Never mix a config change into the same window.

## ACL lockout

**Detect:** authorization exceptions right after an ACL change; a consumer or producer that worked now times out or is denied.

**Safe step:** restore the previous ACL (`kafka-acls.sh --remove` or the saved command), test a canary principal, then reapply in smaller steps. Confirm whether the error is authentication (bad credentials) or authorization (missing ACL).

## Certificate expiry

**Detect:** TLS handshake failures, `SSLHandshakeException`, brokers failing to connect to each other.

**Safe step:** trust the new CA before expiry, rotate keystores per broker with a rolling restart, and verify both client and inter-broker TLS. Do not disable TLS to restore service.

## Capacity exhaustion

**Detect:** disk growth projected to fill before the retention window; network at peak; request latency drifting.

**Safe step:** add capacity or review retention with the data owner, enable tiered storage where supported, or reduce replication only with an explicit durability decision.

## Reporting template

State the symptom and metric evidence, the proven cause or the narrowed candidates, the safe step taken, the rollback, the data-loss risk, the owner, and what remains unverified. Never report "fixed" before the metric that failed has been re-checked.
