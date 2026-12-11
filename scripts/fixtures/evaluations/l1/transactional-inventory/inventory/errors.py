"""Expected domain failures.

They carry a stable message and no database text, so a transport layer can map
them to a client error without parsing SQLite exceptions.
"""


class InventoryError(Exception):
    """Base class for expected inventory failures."""


class InvalidQuantity(InventoryError):
    def __init__(self, qty):
        super().__init__("quantity must be a positive integer, got %r" % (qty,))
        self.qty = qty


class UnknownProduct(InventoryError):
    def __init__(self, product_id):
        super().__init__("product %r does not exist" % (product_id,))
        self.product_id = product_id


class InsufficientStock(InventoryError):
    def __init__(self, product_id, requested):
        super().__init__(
            "product %r: requested %d unit(s), not enough stock" % (product_id, requested)
        )
        self.product_id = product_id
        self.requested = requested
