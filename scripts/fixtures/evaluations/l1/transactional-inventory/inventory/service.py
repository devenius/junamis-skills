"""Use-case layer: one invariant, one transaction, one commit point."""

from contextlib import contextmanager

from inventory import repository
from inventory.errors import InsufficientStock, InvalidQuantity, UnknownProduct


@contextmanager
def unit_of_work(conn):
    """One write transaction owned by the use case.

    BEGIN IMMEDIATE takes the write lock up front, so the transaction cannot
    fail later while upgrading a read lock to a write lock. Everything is
    committed once on success and rolled back on any exception.
    """
    conn.execute("BEGIN IMMEDIATE")
    try:
        yield
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    else:
        conn.execute("COMMIT")


def record_sale(conn, product_id, qty):
    """Sell ``qty`` units of ``product_id`` and return the new order id.

    The invariant is that stock never goes negative and an order exists only
    if its line and the stock change both committed. The order row is inserted
    first, so a failed sale proves the rollback really removes writes.
    """
    if qty <= 0:
        raise InvalidQuantity(qty)
    with unit_of_work(conn):
        order_id = repository.insert_order(conn)
        if not repository.decrement_stock(conn, product_id, qty):
            if not repository.product_exists(conn, product_id):
                raise UnknownProduct(product_id)
            raise InsufficientStock(product_id, qty)
        repository.insert_order_item(conn, order_id, product_id, qty)
    return order_id
