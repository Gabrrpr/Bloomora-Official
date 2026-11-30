import unittest
import uuid
from collections import Counter
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.api.v1.routes.mobile_feed import (
    BOOSTS,
    FEED_SCHEMA_VERSION,
    _campaign_key,
    _campaign_state,
    _decode_cursor,
    _encode_cursor,
    _for_you_product_bucket,
    _product_tie_breaker,
)
from app.services.mobile_recommendations import (
    coordinate_opening_products,
    eligible_products,
    product_score,
)


class MobileFeedHelperTests(unittest.TestCase):
    @staticmethod
    def _opening_product(name: str, category: str = "bouquet"):
        return SimpleNamespace(
            id=uuid.uuid5(uuid.NAMESPACE_DNS, name),
            category=category,
            product_group="floral" if category == "bouquet" else "gifts",
            product_type=None,
            name=name,
            description="",
            tags=[],
            occasions=[],
        )

    def test_cursor_round_trip(self):
        self.assertEqual(_decode_cursor(_encode_cursor(37)), 37)

    def test_invalid_cursor_is_rejected(self):
        with self.assertRaises(Exception):
            _decode_cursor("not-a-cursor")

    def test_campaign_states(self):
        now = datetime.now(timezone.utc)
        active = SimpleNamespace(
            status="published",
            is_active=True,
            start_at=now - timedelta(hours=1),
            end_at=now + timedelta(hours=1),
        )
        scheduled = SimpleNamespace(
            status="published",
            is_active=True,
            start_at=now + timedelta(hours=1),
            end_at=now + timedelta(hours=2),
        )
        expired = SimpleNamespace(
            status="published",
            is_active=True,
            start_at=now - timedelta(hours=2),
            end_at=now - timedelta(hours=1),
        )
        self.assertEqual(_campaign_state(active, now), "active")
        self.assertEqual(_campaign_state(scheduled, now), "scheduled")
        self.assertEqual(_campaign_state(expired, now), "expired")

    def test_campaign_without_expiration_stays_active(self):
        now = datetime.now(timezone.utc)
        campaign = SimpleNamespace(
            status="published",
            is_active=True,
            start_at=now - timedelta(hours=1),
            end_at=None,
        )
        self.assertEqual(_campaign_state(campaign, now), "active")

    def test_generated_campaign_keys_are_safe_and_unique(self):
        first = _campaign_key("Mother's Day Sale!")
        second = _campaign_key("Mother's Day Sale!")
        self.assertRegex(first, r"^mother-s-day-sale-[a-f0-9]{8}$")
        self.assertNotEqual(first, second)

    def test_feed_schema_version_is_explicit(self):
        self.assertEqual(FEED_SCHEMA_VERSION, 3)

    def test_tab_tie_breakers_are_deterministic_and_distinct(self):
        product_id = "11111111-1111-1111-1111-111111111111"
        created_at = datetime(2026, 6, 1, tzinfo=timezone.utc)
        explore_first = _product_tie_breaker("explore", "manila", product_id, created_at)
        explore_second = _product_tie_breaker("explore", "manila", product_id, created_at)
        for_you = _product_tie_breaker("for-you", "manila", product_id, created_at)
        new = _product_tie_breaker("new", "manila", product_id, created_at)
        self.assertEqual(explore_first, explore_second)
        self.assertNotEqual(explore_first, for_you)
        self.assertLess(new, 0)

    def test_boosts_are_bounded(self):
        self.assertEqual(BOOSTS["low"], 0.05)
        self.assertEqual(BOOSTS["medium"], 0.10)
        self.assertEqual(BOOSTS["high"], 0.15)
        self.assertLessEqual(max(BOOSTS.values()), 0.15)

    def test_for_you_allows_bouquets_and_gifts(self):
        bouquet = SimpleNamespace(
            category="bouquet",
            product_group="floral",
            product_type="rose",
            name="BQT 1001",
            description="Fresh birthday bouquet",
            tags=["rose", "bouquet"],
            occasions=["Birthday"],
        )
        gift = SimpleNamespace(
            category="add-on",
            product_group="non-floral",
            product_type=None,
            name="Ferrero Rocher 24pc",
            description="Chocolate gift box",
            tags=["chocolate"],
            occasions=[],
        )
        self.assertEqual(_for_you_product_bucket(bouquet), 0)
        self.assertEqual(_for_you_product_bucket(gift), 1)

    def test_for_you_excludes_sensitive_and_event_display_products(self):
        products = [
            SimpleNamespace(
                category="funerary arrangement",
                product_group="floral",
                product_type=None,
                name="SYM 1005 - Ivory Circle",
                description="A sympathy wreath",
                tags=["sympathy", "wreath"],
                occasions=["Sympathy"],
            ),
            SimpleNamespace(
                category="inaugural arrangement",
                product_group="floral",
                product_type=None,
                name="Opening stand",
                description="Standing arrangement for a store opening",
                tags=["inaugural", "standing arrangement"],
                occasions=["Congratulation"],
            ),
            SimpleNamespace(
                category="bouquet",
                product_group="floral",
                product_type="rose",
                name="White sympathy bouquet",
                description="A soft bouquet",
                tags=["bouquet"],
                occasions=["Sympathy"],
            ),
        ]
        self.assertTrue(all(_for_you_product_bucket(product) is None for product in products))

    def test_eligible_products_excludes_raw_materials_from_every_tab(self):
        now = datetime.now(timezone.utc)
        raw_material = SimpleNamespace(
            category="Flowers",
            product_group="Raw Materials",
            product_type="Rose stem",
            name="Red Ecuador Rose",
            description="Single stem for custom arrangements",
            tags=[],
            occasions=[],
            is_customization_material=False,
            branches=["manila"],
            inventory=SimpleNamespace(stock_manila=20, stock_pampanga=0, current_stock=20),
            limited_start_at=None,
            limited_end_at=None,
        )

        for tab in ("explore", "new", "for-you"):
            self.assertEqual(eligible_products([raw_material], tab, "manila", now), [])

    def test_explore_score_uses_popularity_rating_and_recency(self):
        now = datetime.now(timezone.utc)
        product = SimpleNamespace(
            category="bouquet",
            created_at=now,
            sold_count=100,
        )
        score = product_score("explore", product, 5.0, 100, Counter(), now)
        self.assertAlmostEqual(score, 1.0)

    def test_new_score_prioritizes_recency(self):
        now = datetime.now(timezone.utc)
        recent = SimpleNamespace(category="bouquet", created_at=now, sold_count=0)
        older = SimpleNamespace(
            category="bouquet",
            created_at=now - timedelta(days=60),
            sold_count=0,
        )
        recent_score = product_score("new", recent, 0.0, 0, Counter(), now)
        older_score = product_score("new", older, 0.0, 0, Counter(), now)
        self.assertGreater(recent_score, older_score)

    def test_for_you_score_rewards_wishlist_category(self):
        now = datetime.now(timezone.utc)
        preferred = SimpleNamespace(category="bouquet", created_at=now, sold_count=0)
        other = SimpleNamespace(category="gift", created_at=now, sold_count=0)
        categories = Counter({"bouquet": 1})
        preferred_score = product_score("for-you", preferred, 0.0, 0, categories, now)
        other_score = product_score("for-you", other, 0.0, 0, categories, now)
        self.assertGreater(preferred_score, other_score)

    def test_opening_products_are_distinct_when_nine_bouquets_are_available(self):
        bouquets = [self._opening_product(f"Bouquet {index}") for index in range(9)]
        openings = coordinate_opening_products({
            "new": bouquets,
            "for-you": bouquets,
            "explore": bouquets,
        })

        opening_ids = [product_id for tab in ("new", "for-you", "explore") for product_id in openings[tab]]
        self.assertEqual(len(opening_ids), 9)
        self.assertEqual(len(set(opening_ids)), 9)
        self.assertEqual(openings["new"], [product.id for product in bouquets[:3]])

    def test_opening_products_fill_the_last_slot_with_a_unique_gift(self):
        bouquets = [self._opening_product(f"Bouquet {index}") for index in range(8)]
        gift = self._opening_product("Gift set", "gift")
        rankings = {
            "new": [*bouquets, gift],
            "for-you": [*bouquets, gift],
            "explore": [*bouquets, gift],
        }
        openings = coordinate_opening_products(rankings)
        opening_ids = [product_id for tab in ("new", "for-you", "explore") for product_id in openings[tab]]

        self.assertEqual(len(set(opening_ids)), 9)
        self.assertIn(gift.id, openings["explore"])

    def test_opening_products_repeat_only_when_seven_products_are_available(self):
        products = [self._opening_product(f"Bouquet {index}") for index in range(7)]
        openings = coordinate_opening_products({
            "new": products,
            "for-you": products,
            "explore": products,
        })
        opening_ids = [product_id for tab in ("new", "for-you", "explore") for product_id in openings[tab]]

        self.assertEqual(len(opening_ids), 9)
        self.assertEqual(len(set(opening_ids)), 7)

    def test_new_arrivals_claim_shared_opening_products_before_for_you(self):
        shared = self._opening_product("Newest personal match")
        new_only = [self._opening_product(f"New {index}") for index in range(2)]
        personal_matches = [self._opening_product(f"Match {index}") for index in range(3)]
        explore = [self._opening_product(f"Explore {index}") for index in range(3)]
        openings = coordinate_opening_products({
            "new": [shared, *new_only, *personal_matches, *explore],
            "for-you": [shared, *personal_matches, *new_only, *explore],
            "explore": [*explore, shared, *personal_matches, *new_only],
        })

        self.assertIn(shared.id, openings["new"])
        self.assertNotIn(shared.id, openings["for-you"])


if __name__ == "__main__":
    unittest.main()
