def slugify(value: str) -> str:
    return "-".join(value.lower().split())


def chunks(items, size):
    if size < 1:
        raise ValueError("size must be positive")
    return [items[i:i + size] for i in range(0, len(items), size)]
