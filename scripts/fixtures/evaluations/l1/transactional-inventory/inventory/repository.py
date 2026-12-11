"""Persistence functions.

Every function takes the connection handle explicitly and none of them
commits: the unit of work in ``service.py`` owns the transaction boundary.
"""

ORDER_LINES_SQL = (
    "SELECT oi.product_id, p.sku, oi.qty, oi.unit_price_cents "
    "FROM order_items AS oi JOIN products AS p ON p.id = oi.product_id "
    "WHERE oi.order_id = ? ORDER BY oi.product_id"
)


def insert_order(conn):
    return int(conn.execute("INSERT INTO orders DEFAULT VALUES").lastrowid)


def decrement_stock(conn, product_id, qty):
    """Guarded decrement: the check and the write are one statement.

    Returns True when a row was updated, False when the product is missing or
    has less than ``qty`` units.
    """
    cur = conn.execute(
        "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
        (qty, product_id, qty),
    )
    return cur.rowcount == 1


def product_exists(conn, product_id):
    row = conn.execute("SELECT 1 FROM products WHERE id = ?", (product_id,)).fetchone()
    return row is not None


def product_price_cents(conn, product_id):
    """The price is read server-side; a caller never supplies it."""
    row = conn.execute(
        "SELECT price_cents FROM products WHERE id = ?", (product_id,)
    ).fetchone()
    if row is None:
        raise LookupError("product %r does not exist" % (product_id,))
    return int(row["price_cents"])


def insert_order_item(conn, order_id, product_id, qty):
    cur = conn.execute(
        "INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) "
        "VALUES (?, ?, ?, ?)",
        (order_id, product_id, qty, product_price_cents(conn, product_id)),
    )
    return int(cur.lastrowid)


def order_lines(conn, order_id):
    """The order-lines query the composite index serves."""
    return conn.execute(ORDER_LINES_SQL, (order_id,)).fetchall()
