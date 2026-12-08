# Serializers and validation

The serializer is the API's contract. It decides what a client may send, what it receives, and which error shape it must handle. Treat it as a public interface, not a convenience wrapper around a model.

## Serializer versus ModelSerializer

| Choice | Use when | Costs |
|---|---|---|
| `Serializer` | The payload is not a model, or input and output differ substantially | Every field is explicit (good) but verbose |
| `ModelSerializer` | The payload maps closely to a model and defaults are acceptable | `fields = "__all__"` and generated validators are easy to over-share |
| Separate input/output serializers | Server-owned, computed or secret fields exist | Two classes to keep in sync |

For `ModelSerializer`, always pass an explicit `fields` list (or `exclude` with a documented reason). A newly added model field must be a deliberate decision, not silently writable.

```python
class OrderWriteSerializer(serializers.ModelSerializer):
    customer_id = serializers.PrimaryKeyRelatedField(
        source="customer", queryset=Customer.objects.all()
    )

    class Meta:
        model = Order
        fields = ["customer_id", "status", "lines"]
        read_only_fields = ["status"]


class OrderReadSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.name", read_only=True)

    class Meta:
        model = Order
        fields = ["id", "customer_name", "status", "created_at"]
```

## Field declarations

- `read_only=True` for ids, timestamps, totals, statuses and anything the server computes.
- `write_only=True` for passwords, tokens and one-way inputs.
- `source=` maps a public name to an internal attribute; check that the source exists and that `read_only`/`write_only` matches its role.
- `required=False` plus defaults must be explicit; a field is required by default unless the model says otherwise.
- `validators=[...]` are shared across fields; prefer them for reusable rules.
- `SerializerMethodField` is read-only and runs per object; a method that queries per row creates N+1.

## Validation order

DRF runs, roughly: field deserialization and field-level validators, then `validate_<field>`, then class-level validators (for example `UniqueTogetherValidator`), then object-level `validate`. Errors accumulate into a dictionary keyed by field, with `non_field_errors` for object-level failures.

```python
def validate_status(self, value):
    if value == "shipped" and not self.instance.shipped_at:
        raise serializers.ValidationError("Cannot ship before dispatch.")
    return value

def validate(self, attrs):
    if attrs["starts_at"] >= attrs["ends_at"]:
        raise serializers.ValidationError({"ends_at": "Must be after starts_at."})
    return attrs
```

Rules:

- Raise `serializers.ValidationError` with a field-addressable dict when the client can fix it.
- Do not leak model exceptions or stack traces; map them to a stable error shape.
- Do not put authorization in a validator. A validator explains invalid input; permissions explain who may attempt it.

## Nested writes

Representational nesting (read) is cheap. Writable nesting is a transaction and invariant problem:

```python
def create(self, validated_data):
    lines = validated_data.pop("lines")
    with transaction.atomic():
        order = Order.objects.create(**validated_data)
        for line in lines:
            OrderLine.objects.create(order=order, **line)
    return order
```

- Validate the whole graph before writing: duplicate lines, cross-field totals, and ownership of nested ids.
- Decide whether `PATCH` replaces, merges or appends nested collections, and test each.
- Use `bulk_create` only after validation, and remember it bypasses `save()` and signals.
- Return the object through the read serializer so the response shape is explicit.

## Output filtering

`response` data comes from the serializer fields. Never return `serializer.data` of a write serializer that includes internal fields, and never serialize a queryset without a declared output shape. Test the serialized payload per role: an admin response may contain fields a customer response must not.

## Performance

- Declare related fields as nested serializers only if the queryset prefetches them.
- `SerializerMethodField` and `source` traversals are hidden queries unless prefetched.
- Measure with `django_assert_num_queries` at realistic page size; a serializer test on three rows proves nothing about a page of 100.
- Filtering child collections in Python after a full prefetch is sometimes better than a per-row query; measure both.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| `is_staff` writable | `fields = "__all__"` | Explicit fields, `read_only` |
| Partial nested update loses rows | Naive `update` with `many=True` | Explicit merge/replace logic in a transaction |
| Validation error shape changes | Mixed serializer and exception sources | One error envelope and tests per status |
| N+1 in list | Nested serializer without prefetch | `prefetch_related`, query-count test |
| Duplicate rows on retry | Non-idempotent create | Idempotency key or unique constraint |
| Hidden field leaked | Shared serializer for read and write | Separate read/write serializers |
