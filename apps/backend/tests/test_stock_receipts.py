import unittest
import uuid
from types import SimpleNamespace

from app.api.v1.routes.products import StockReceiptCreate, receive_stock_invoice
from app.models.product import Inventory, Product, ProductStatusEnum


class _LockedQuery:
    def __init__(self, value):
        self.value = value

    def filter(self, *args, **kwargs):
        return self

    def order_by(self, *columns):
        return self

    def all(self):
        return []  # No wishlisted products in this receipt fixture.

    def with_for_update(self):
        return self

    def first(self):
        return self.value


class _ReceiptSession:
    def __init__(self, product, inventory):
        self.product = product
        self.inventory = inventory
        self.executed = []
        self.committed = False
        self.rolled_back = False

    def query(self, model):
        return _LockedQuery(self.product if model is Product else self.inventory)

    def execute(self, statement, params):
        self.executed.append(params)

    def add(self, value):
        pass

    def flush(self):
        pass

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True


class StockReceiptTests(unittest.TestCase):
    def test_wishlist_notification_only_on_zero_to_positive_branch_stock(self):
        from unittest.mock import MagicMock, patch
        from app.api.v1.routes.products import _notify_restock

        session = MagicMock()
        customer = uuid.uuid4()
        session.query.return_value.filter.return_value = [(customer,)]
        product = SimpleNamespace(id=uuid.uuid4(), name="Scarlet Harmony", is_visible=True, status=ProductStatusEnum.active)
        with patch("app.api.v1.routes.products._wishlist_stock", return_value={"manila": 2, "pampanga": 4}):
            _notify_restock(session, [(product, {"manila": 0, "pampanga": 3})])
            _notify_restock(session, [(product, {"manila": 2, "pampanga": 4})])
        session.add.assert_called_once()
        notification = session.add.call_args.args[0]
        self.assertEqual(notification.user_id, customer)
        self.assertEqual(notification.type, "restock")
        self.assertIn("Manila", notification.message)
        self.assertNotIn("Pampanga", notification.message)

    def test_receipt_increments_only_selected_branch_and_recomputes_total(self):
        product_id = uuid.uuid4()
        product = SimpleNamespace(
            id=product_id, name="Customer Ribbon", status=ProductStatusEnum.active,
            is_available=False,
        )
        inventory = SimpleNamespace(
            product_id=product_id, current_stock=8, stock_manila=3, stock_pampanga=5,
        )
        session = _ReceiptSession(product, inventory)

        result = receive_stock_invoice(
            StockReceiptCreate(branch="Manila", lines=[{
                "product_id": str(product_id),
                "quantity": 4,
                "purchasing_price": 200,
                "date_of_issuance": "2026-07-20",
            }]),
            session,
            SimpleNamespace(id=uuid.uuid4()),
        )

        self.assertTrue(session.committed)
        self.assertFalse(session.rolled_back)
        self.assertEqual(inventory.stock_manila, 7)
        self.assertEqual(inventory.stock_pampanga, 5)
        self.assertEqual(inventory.current_stock, 12)
        self.assertTrue(product.is_available)
        self.assertEqual(result["items"][0]["stock"], 12)
        self.assertEqual(session.executed[0]["branch"], "Manila")
        self.assertNotIn("id", session.executed[0])


if __name__ == "__main__":
    unittest.main()
