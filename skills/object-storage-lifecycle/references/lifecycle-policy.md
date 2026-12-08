# Lifecycle policy

Load this when writing transition, expiration or noncurrent rules, or when costing
them.

## Rule anatomy

A lifecycle rule is a filter plus one or more actions:

| Piece | Examples | Check |
|---|---|---|
| Filter | Prefix, tag, object size, age | Does it match only the intended class? |
| Transition | Standard → IA → archive | Is each step after the previous class's minimum duration? |
| Expiration | Delete current version | On a versioned bucket this adds a marker, not a delete |
| Noncurrent expiration | Delete old versions after N days, keep M newest | Is this present at all? |
| Abort incomplete | Remove multipart parts after N days | Often the largest hidden cost |
| Delete-marker cleanup | Remove expired markers | Only when a marker is the sole version |

## Minimum storage durations (S3, as documented)

| Class | Minimum |
|---|---|
| Standard | none |
| Standard-IA, One Zone-IA | 30 days |
| Glacier Instant Retrieval | 90 days |
| Glacier Flexible Retrieval | 90 days |
| Glacier Deep Archive | 180 days |

Other providers have their own minimums (GCS: Nearline 30, Coldline 90, Archive 365;
R2 Infrequent Access 30; Azure cool/cold/archive depend on account type and version).
Read the current table for the detected service.

## Ordering

```
day 0    Standard, current
day 30   -> Infrequent access      (after Standard's free period)
day 90   -> Archive instant        (after IA's 30-day minimum)
day 180  -> Deep archive           (after archive-instant's 90-day minimum)
day 400  expire noncurrent versions
day 7    abort incomplete multipart
```

The exact numbers are a policy choice; the constraint is that the interval between
steps must be at least the source class's minimum duration, or you pay for the
remainder anyway.

## Cost model

```
monthly = sum(class_bytes * class_rate)
        + transitions * transition_request_rate
        + retrievals_gb * retrieval_rate
        + early_deletion_gb_month * class_rate
        + requests * request_rate
        + egress_gb * egress_rate
```

Do not quote rates from memory. Fill them from the provider's current pricing page
for the region, and include noncurrent versions, incomplete uploads and the minimum
billable object size.

## Small objects

Providers may skip transitions for objects under a threshold (S3: 128 KB by
default). Transition requests can cost more than the storage saved. Aggregate small
objects into archives, or add a size filter and accept that they stay in the hot
class.

## Precedence

When several rules match one object on one day, providers apply a documented
priority (for example, permanent deletion over transition). Do not rely on rule
order. Read the provider's precedence page and make rules non-overlapping where the
outcome matters.

## Testing

Apply to a disposable prefix first. Verify with inventory or listing that a
transition happened, that an expiration created the expected marker, that noncurrent
expiration removed a version, and that incomplete parts were aborted.
