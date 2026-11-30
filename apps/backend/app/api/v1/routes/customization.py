from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from google.genai import types
import uuid
import re

from app.core.dependencies import get_db, get_current_user
from app.models import User, Arrangement
from app.models.arrangement import Flower, Vase, Wrapping, Accessory
from app.models.ai_usage_log import DAILY_AI_LIMIT
from app.schemas.customization import (
    CustomizationRequest,
    CustomizationResponse,
    CustomizationRulesResponse,
    QuantityValidation,
    UnavailableItem,
    PriceBreakdownItem,
    PriceBreakdown,
)
from app.services.pollinations_service import PollinationsGenerationError, PollinationsService
from app.services.gemini_service import PromptExtractionError, validate_and_optimize_prompt
from app.services.customization_rules import (
    QuantityAdjustment,
    RequestedMaterial,
    build_complete_image_prompt,
    build_default_recipe_suggestion,
    build_presentation_recovery,
    build_quantity_adjustment,
    build_stocked_prompt_suggestions,
    extract_prompt_requested_materials,
    get_material_type_label,
    has_specific_material_request,
    is_probably_floral_request,
    normalize_arrangement_type,
    normalize_requested_materials,
    public_arrangement_rules,
    recipe_has_flowers,
    resolve_complete_recipe,
)
from app.services.customization_inventory import load_customization_inventory
from app.services.inventory_service import check_material_availability, get_alternatives
from app.services.ai_usage_service import (
    has_reached_daily_limit,
    log_ai_usage,
    get_remaining_generations,
)

router = APIRouter(prefix="/customization", tags=["Customization"])
pollinations = PollinationsService()


def _prompt_for_interpretation(payload: CustomizationRequest) -> str:
    original = " ".join(str(payload.prompt_text or "").split())
    revision = " ".join(str(payload.revision_instruction or "").split())
    if not revision:
        return original
    return (
        f'Original arrangement request: "{original}". '
        f'Revision to the previously generated image: "{revision}". '
        "Apply the revision to that existing concept and preserve every detail that the customer did not ask to change."
    )


def _unsupported_visual_feedback(prompt_text: str) -> Optional[str]:
    """Reject non-floral subjects that the image generator cannot fulfill safely."""
    prompt = " ".join(str(prompt_text or "").casefold().split())
    animal_terms = ("dog", "dogs", "cat", "cats", "pet", "pets", "animal", "animals")
    if any(re.search(rf"\b{re.escape(term)}\b", prompt) for term in animal_terms):
        return (
            "This customization can generate flowers, colors, wrapping, containers, and floral styling, "
            "but it cannot place animals or barking dogs inside the arrangement. Please describe the floral "
            "design you want instead."
        )

    person_as_subject = r"\b(?:with|beside|next to|on the side|standing beside)\s+(?:a|the)?\s*(?:person|people|man|woman|mom|mother|dad|father)\b"
    if re.search(person_as_subject, prompt):
        return (
            "This customization can create the floral arrangement, but it cannot add a person or character "
            "beside it. Please describe the flowers, colors, wrapping, and occasion instead."
        )
    return None


def _merge_explicit_materials(
    payload: CustomizationRequest,
    requested_materials: list[RequestedMaterial],
    inventory_catalog,
) -> list[RequestedMaterial]:
    inventory_by_id = {item.product_id: item for item in inventory_catalog}
    merged = {item.product_id: item for item in requested_materials if item.product_id}
    unknown_items = [item for item in requested_materials if not item.product_id]
    for material_id in (
        payload.flower_id,
        payload.vase_id,
        payload.wrapping_id,
        payload.accessory_id,
    ):
        material = inventory_by_id.get(str(material_id)) if material_id else None
        if material and material.product_id not in merged:
            merged[material.product_id] = RequestedMaterial(
                material.product_id,
                material.product_name,
                1,
            )
    return [*merged.values(), *unknown_items]


def _merge_prompt_requested_materials(
    ai_materials: list[RequestedMaterial],
    prompt_materials: list[RequestedMaterial],
    inventory_catalog,
) -> list[RequestedMaterial]:
    """Prefer deterministic explicit matches while retaining AI-only materials."""
    inventory_by_id = {item.product_id: item for item in inventory_catalog}
    merged: dict[str, RequestedMaterial] = {}
    for material in ai_materials:
        key = material.product_id or f"unknown:{material.product_name.casefold()}"
        merged[key] = material
    for material in prompt_materials:
        key = material.product_id or f"unknown:{material.product_name.casefold()}"
        matched = inventory_by_id.get(material.product_id or "")
        if matched and not matched.is_flower:
            for existing_key, existing in list(merged.items()):
                existing_match = inventory_by_id.get(existing.product_id or "")
                if existing_match and existing_match.material_type == matched.material_type:
                    merged.pop(existing_key)
        merged[key] = material if key not in merged else merged[key]
    return list(merged.values())


def _requested_materials_from_selection(
    payload: CustomizationRequest,
    inventory_catalog,
) -> list[RequestedMaterial]:
    """Build the exact Mix & Match recipe without interpreting prompt prose."""
    inventory_by_id = {item.product_id: item for item in inventory_catalog}
    quantities: dict[str, int] = {}
    for selected in payload.selected_items:
        product_id = str(selected.product_id)
        quantities[product_id] = quantities.get(product_id, 0) + int(selected.quantity)

    return [
        RequestedMaterial(
            product_id=product_id,
            product_name=(
                inventory_by_id[product_id].product_name
                if product_id in inventory_by_id
                else "Selected item"
            ),
            quantity=quantity,
        )
        for product_id, quantity in quantities.items()
    ]


def _needs_box_container_rule(arrangement_type: Optional[str]) -> bool:
    return str(arrangement_type or "").strip().lower() in {"box", "boxed", "boxed arrangement"}


def _infer_arrangement_type(arrangement_type: Optional[str], prompt_text: str) -> str:
    explicit = str(arrangement_type or "").strip().lower()
    if explicit in {"box", "boxed", "boxed arrangement"}:
        return "box"
    if explicit in {"vase", "vase arrangement"}:
        return "vase"
    if explicit in {"bouquet"}:
        return "bouquet"

    prompt = str(prompt_text or "").lower()
    if "boxed" in prompt or " box " in f" {prompt} " or "flower gift box" in prompt:
        return "box"
    if "vase" in prompt:
        return "vase"
    return "bouquet"


def _arrangement_visual_rule(arrangement_type: str) -> str:
    if arrangement_type == "box":
        return "Straight overhead product photograph, camera directly above the acrylic box looking vertically down at 90 degrees. Square rim parallel to the image edges, all four corners visible. Exactly nine planting holes in a 3 by 3 grid on ONE horizontal plane. Show only the selected flower heads facing upward at their assigned holes; unoccupied holes remain empty. Stems are hidden beneath the heads from this angle. Clear acrylic rim and subtle transparent lid reflections, thin red base visible only through gaps. No fillers, greenery, additional blooms, shelves, bow, wrapping, front view, side view, or tilted perspective. White studio background."
    if arrangement_type == "vase":
        return (
            "Visual style lock: vase arrangement. Show an upright vase arrangement from eye level with the full vase visible, "
            "balanced fresh stems standing naturally inside the vase. Do not show bouquet wrapping, a flower box, or a top-down view. "
        )
    return (
        "Visual style lock: bouquet arrangement. Match this product style: a full upright hand-tied bouquet centered in a vertical portrait "
        "product frame with generous space above and below on a clean white studio background, photographed from a front eye-level "
        "product view with a very slight high angle so the flower "
        "cluster is visible. Make the selected wrapping look physically realistic: layered overlapping panels around the stems, "
        "believable material thickness, natural folds and creases, slightly irregular edges, compression where it is held, and soft "
        "contact shadows between layers. Match the exact wrapper color and material named in the recipe; never default to brown, beige, "
        "or kraft paper when the selected wrapper is white or another color. Never render the wrapping as a flat pasted texture, a rigid "
        "geometric cone, floating sheets, or a smooth CGI shell. "
        "Secure it only with finishing materials explicitly listed in the recipe. The bouquet should have a rounded/full flower head "
        "cluster at the top and the wrapped stem bundle tapering downward to a visible bottom tip or bow. Keep the whole bouquet visible "
        "from flower tips through the full wrapped body; do not close-crop or cut off the stems. Do not show a vase, acrylic box, basket, "
        "top-down flat lay, or loose flowers outside the wrapper. "
    )


def _calculate_complete_recipe_price(recipe, inventory_catalog) -> PriceBreakdown:
    inventory_by_id = {item.product_id: item for item in inventory_catalog}
    items: list[PriceBreakdownItem] = []
    for requested in recipe:
        material = inventory_by_id.get(requested.product_id or "")
        if not material:
            continue
        subtotal = material.unit_price * requested.quantity
        items.append(PriceBreakdownItem(
            material_type=get_material_type_label(material.material_type),
            product_id=material.product_id,
            product_name=material.product_name,
            image_url=material.image_url,
            unit_price=material.unit_price,
            quantity=requested.quantity,
            subtotal=subtotal,
        ))
    return PriceBreakdown(items=items, total_price=sum(item.subtotal for item in items))


def _recipe_product_id(recipe, inventory_catalog, material_type: str) -> Optional[uuid.UUID]:
    inventory_by_id = {item.product_id: item for item in inventory_catalog}
    match = next(
        (
            item.product_id
            for item in recipe
            if item.product_id
            and inventory_by_id.get(item.product_id)
            and inventory_by_id[item.product_id].material_type == material_type
        ),
        None,
    )
    if not match:
        return None
    try:
        return uuid.UUID(match)
    except (TypeError, ValueError):
        return None


def _recipe_material_name(recipe, inventory_catalog, material_type: str) -> Optional[str]:
    inventory_by_id = {item.product_id: item for item in inventory_catalog}
    return next(
        (
            inventory_by_id[item.product_id].product_name
            for item in recipe
            if item.product_id
            and inventory_by_id.get(item.product_id)
            and inventory_by_id[item.product_id].material_type == material_type
        ),
        None,
    )


def _lookup_arrangement_material(db: Session, model, product_id: Optional[uuid.UUID], product_name: Optional[str] = None):
    if product_id and hasattr(model, "product_id"):
        match = db.query(model).filter(model.product_id == product_id).first()
        if match:
            return match
    if product_name and hasattr(model, "name"):
        return db.query(model).filter(model.name == product_name).first()
    return None


def _quantity_adjustment_response(
    adjustment: QuantityAdjustment,
    remaining: int,
    prompt_suggestions: Optional[list[str]] = None,
    ai_feedback: Optional[str] = None,
) -> CustomizationResponse:
    label = "flower box" if adjustment.arrangement_type == "box" else adjustment.arrangement_type
    if not adjustment.suggested_prompt:
        message = "No complete stocked arrangement is available right now. Please continue in Mix and Match."
    elif adjustment.requested_total == 0:
        message = "Here is a complete stocked recipe for your arrangement."
    elif adjustment.code == "material_unavailable":
        message = "Some requested materials are unavailable, so we prepared a stocked alternative."
    elif adjustment.code == "quantity_adjustment_required":
        message = (
            f"This {label} is above the {adjustment.max_stems}-stem limit, "
            "so we prepared a smaller stocked recipe below."
        )
    else:
        message = f"This {label} needs stock adjustments. Review the suggested recipe below."
    feedback = " ".join(str(ai_feedback or "").split()).strip()
    if feedback and feedback.lower() not in message.lower():
        message = f"{message} Why: {feedback}"
    return CustomizationResponse(
        success=False,
        message=message,
        generated_image_url=None,
        remaining_generations=remaining,
        validation=QuantityValidation(**adjustment.__dict__),
        prompt_suggestions=prompt_suggestions or [],
    )


def _suggested_items_to_recipe(adjustment: QuantityAdjustment) -> list[RequestedMaterial]:
    return [
        RequestedMaterial(
            product_id=item.get("product_id"),
            product_name=item.get("product_name") or "",
            quantity=max(1, int(item.get("quantity") or 1)),
        )
        for item in adjustment.suggested_items
        if item.get("product_id")
    ]


def _has_explicit_quantity_request(prompt_text: str) -> bool:
    prompt = str(prompt_text or "").lower()
    if re.search(r"\b\d[\d,]*\b", prompt):
        return True
    quantity_words = (
        "one", "two", "three", "four", "five", "six", "seven", "eight",
        "nine", "ten", "eleven", "twelve", "thirteen", "fourteen",
        "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
        "dozen",
    )
    return any(re.search(rf"\b{word}\b", prompt) for word in quantity_words)


@router.get("/ai-usage", tags=["Customization"])
def get_ai_usage(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remaining = get_remaining_generations(db, current_user.id)
    return {
        "used": DAILY_AI_LIMIT - remaining,
        "remaining": remaining,
        "limit": DAILY_AI_LIMIT,
        "message": f"You have {remaining} AI generation(s) left for today."
    }


@router.get("/rules", response_model=CustomizationRulesResponse)
def get_customization_rules():
    return CustomizationRulesResponse(arrangement_limits=public_arrangement_rules())


@router.post("/check-and-generate", response_model=CustomizationResponse)
async def check_and_generate(
    payload: CustomizationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    interpretation_prompt = _prompt_for_interpretation(payload)

    # ── Step 1: Check daily AI usage limit ───────────────────────────────
    # Reviewing uses Gemini extraction but does not consume an image-generation credit.
    if not payload.review_only and has_reached_daily_limit(db, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"You have reached your daily limit of {DAILY_AI_LIMIT} AI generations. Please try again tomorrow."
        )

    # ── Step 2: Check each explicitly selected material ──────────────────
    unavailable_items: List[UnavailableItem] = []

    material_checks = [
        ("flower_id",    payload.flower_id,    "flower"),
        ("vase_id",      payload.vase_id,      "vase"),
        ("wrapping_id",  payload.wrapping_id,  "wrapping"),
        ("accessory_id", payload.accessory_id, "accessory"),
    ]

    for field_name, material_id, category in material_checks:
        if not material_id:
            continue

        result = check_material_availability(db, material_id)

        if not result.is_available:
            alternatives = get_alternatives(db, category, exclude_id=material_id)
            unavailable_items.append(
                UnavailableItem(
                    field=field_name,
                    product_id=str(material_id),
                    product_name=result.product_name,
                    reason=result.reason,
                    alternatives=alternatives,
                )
            )

    # ── Step 3: If explicit materials are unavailable, return early ───────
    inventory_catalog = load_customization_inventory(db)

    if unavailable_items:
        remaining = get_remaining_generations(db, current_user.id)
        suggestion_type = _infer_arrangement_type(
            payload.arrangement_type,
            payload.prompt_text,
        )
        return CustomizationResponse(
            success=False,
            message="Some selected materials are currently unavailable. Please choose from the suggested alternatives.",
            generated_image_url=None,
            unavailable_items=unavailable_items,
            remaining_generations=remaining,
            prompt_suggestions=build_stocked_prompt_suggestions(
                suggestion_type,
                inventory_catalog,
            ),
        )

    # ── Step 4: Gemini Intelligent Prompt Validation ──────────────────────
    inventory_for_extraction = [
        {
            "product_id": item.product_id,
            "name": item.product_name,
            "category": item.category,
            "available_quantity": item.safe_quantity,
        }
        for item in inventory_catalog
    ]
    revising_selection = bool(payload.selected_items and payload.revision_instruction)
    if revising_selection:
        baseline = _requested_materials_from_selection(payload, inventory_catalog)
        interpretation_prompt = (
            "Current confirmed recipe: "
            + "; ".join(f"{item.quantity} {item.product_name}" for item in baseline)
            + f". Customer revision: {payload.revision_instruction}. "
            "Return the complete revised recipe in used_items, including unchanged items. "
            "Apply requested flower additions, removals, replacements, and quantities to this recipe. "
            "Preserve all other products and quantities. Do not add optional accessories or ribbons."
        )
    try:
        ai_verdict = validate_and_optimize_prompt(interpretation_prompt, inventory_for_extraction)
    except PromptExtractionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
            headers={"Retry-After": "60"},
        ) from exc

    unsupported_visual_feedback = _unsupported_visual_feedback(interpretation_prompt)
    if unsupported_visual_feedback:
        ai_verdict = {
            **(ai_verdict or {}),
            "is_possible": False,
            "feedback": unsupported_visual_feedback,
            "used_items": [],
        }

    arrangement_type = normalize_arrangement_type(
        payload.arrangement_type or ai_verdict.get("arrangement_type"),
        interpretation_prompt,
    )
    design_notes = ai_verdict.get("design_notes") or ""

    def stocked_prompt_options(option_type: str, catalog=None) -> list[str]:
        return build_stocked_prompt_suggestions(
            option_type,
            catalog or inventory_catalog,
            design_notes,
        )

    if payload.selected_items and not revising_selection:
        # Mix & Match already knows every selected product and quantity. Never
        # let Gemini or visual prompt wording alter that exact recipe.
        requested_materials = _requested_materials_from_selection(payload, inventory_catalog)
    else:
        requested_materials = normalize_requested_materials(
            ai_verdict.get("used_items", []),
            inventory_catalog,
        )
        prompt_requested_materials = extract_prompt_requested_materials(
            interpretation_prompt,
            inventory_catalog,
        )
        requested_materials = _merge_prompt_requested_materials(
            requested_materials,
            [] if revising_selection else prompt_requested_materials,
            inventory_catalog,
        )
        requested_materials = _merge_explicit_materials(
            payload,
            requested_materials,
            inventory_catalog,
        )
        # Extraction may invent a finishing ribbon. Only accept accessories
        # selected previously or explicitly requested by the customer.
        accessory_text = f"{payload.prompt_text} {payload.revision_instruction or ''}"
        allowed_accessories = {str(item.product_id) for item in payload.selected_items or []}
        if payload.accessory_id:
            allowed_accessories.add(str(payload.accessory_id))
        if not re.search(r"\b(ribbons?|bows?|accessor(?:y|ies))\b", accessory_text, re.I):
            catalog_by_id = {item.product_id: item for item in inventory_catalog}
            requested_materials = [
                item for item in requested_materials
                if item.product_id in allowed_accessories
                or not catalog_by_id.get(item.product_id)
                or catalog_by_id[item.product_id].material_type != "accessory"
            ]
    has_explicit_selection = bool(payload.selected_items) or any((
        payload.flower_id,
        payload.vase_id,
        payload.wrapping_id,
        payload.accessory_id,
    ))
    if revising_selection:
        revision = str(payload.revision_instruction).strip()
        # Simple additions are arithmetic on the confirmed recipe. An AI
        # extractor may omit them or silently reduce totals to the stem cap.
        is_addition_revision = (
            re.search(r"\b(?:add|include)\b", revision, re.I)
            and not re.search(r"\b(?:do\s+not|don't|without|remove|replace|swap)\b", revision, re.I)
        )
        if is_addition_revision:
            additions = extract_prompt_requested_materials(revision, inventory_catalog)
            if not additions:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        "We could not add that flower because it was not matched to an available customization item. "
                        "Please try the exact stocked flower name or choose it from the flower list. No image generation was used."
                    ),
                )
            merged = {item.product_id: item for item in baseline}
            for item in additions:
                quantity = item.quantity if re.search(r"\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b", revision, re.I) else 1
                previous = merged.get(item.product_id)
                merged[item.product_id] = RequestedMaterial(
                    item.product_id, item.product_name,
                    quantity + (previous.quantity if previous else 0),
                )
            requested_materials = list(merged.values())
        elif re.search(r"\b(add|include|replace|remove|swap|tulips?|roses?|sunflowers?|gerbera)\b", revision, re.I):
            before = {item.product_id: item.quantity for item in baseline}
            after = {item.product_id: item.quantity for item in requested_materials}
            if not after or before == after:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        "The requested flower change was not applied. The flower may be unavailable for customization "
                        "or the instruction may need a clearer stocked flower name. No image generation was used."
                    ),
                )
    is_specific_request = has_explicit_selection or has_specific_material_request(
        interpretation_prompt,
        inventory_catalog,
    )

    if not is_specific_request and (
        ai_verdict.get("is_possible") or is_probably_floral_request(payload.prompt_text)
    ):
        recovery = build_default_recipe_suggestion(
            arrangement_type,
            inventory_catalog,
            ai_verdict.get("feedback"),
        )
        remaining = get_remaining_generations(db, current_user.id)
        return _quantity_adjustment_response(
            recovery,
            remaining,
            stocked_prompt_options(recovery.arrangement_type),
            ai_verdict.get("feedback"),
        )

    if requested_materials:
        quantity_adjustment = build_quantity_adjustment(
            arrangement_type,
            requested_materials,
            inventory_catalog,
        )
        if quantity_adjustment:
            can_auto_apply_suggestion = (
                not has_explicit_selection
                and not _has_explicit_quantity_request(interpretation_prompt)
                and bool(quantity_adjustment.suggested_items)
            )
            if can_auto_apply_suggestion:
                recipe_from_suggestion = _suggested_items_to_recipe(quantity_adjustment)
                if recipe_from_suggestion:
                    arrangement_type = quantity_adjustment.arrangement_type
                    requested_materials = recipe_from_suggestion
                else:
                    remaining = get_remaining_generations(db, current_user.id)
                    return _quantity_adjustment_response(
                        quantity_adjustment,
                        remaining,
                        stocked_prompt_options(quantity_adjustment.arrangement_type),
                    )
            else:
                remaining = get_remaining_generations(db, current_user.id)
                return _quantity_adjustment_response(
                    quantity_adjustment,
                    remaining,
                    stocked_prompt_options(quantity_adjustment.arrangement_type),
                )

    if not requested_materials and (
        ai_verdict.get("is_possible") or is_probably_floral_request(payload.prompt_text)
    ):
        recovery = build_default_recipe_suggestion(
            arrangement_type,
            inventory_catalog,
            ai_verdict.get("feedback"),
        )
        recipe_from_suggestion = _suggested_items_to_recipe(recovery)
        if recipe_from_suggestion:
            arrangement_type = recovery.arrangement_type
            requested_materials = recipe_from_suggestion
        else:
            remaining = get_remaining_generations(db, current_user.id)
            return _quantity_adjustment_response(
                recovery,
                remaining,
                stocked_prompt_options(recovery.arrangement_type),
                ai_verdict.get("feedback"),
            )

    if not ai_verdict.get("is_possible"):
        remaining = get_remaining_generations(db, current_user.id)
        return CustomizationResponse(
            success=False,
            message=ai_verdict.get("feedback") or "We cannot fulfill this arrangement with our current stock.",
            generated_image_url=None,
            remaining_generations=remaining,
            prompt_suggestions=stocked_prompt_options(arrangement_type),
        )

    # ── Step 5: Look up material records using product IDs ────────────────
    # Re-read stock immediately before resolving the complete recipe.
    refreshed_inventory = load_customization_inventory(db)
    refreshed_adjustment = build_quantity_adjustment(
        arrangement_type,
        requested_materials,
        refreshed_inventory,
    )
    if refreshed_adjustment:
        remaining = get_remaining_generations(db, current_user.id)
        return _quantity_adjustment_response(
            refreshed_adjustment,
            remaining,
            stocked_prompt_options(
                refreshed_adjustment.arrangement_type,
                refreshed_inventory,
            ),
        )

    complete_recipe, missing_presentation = resolve_complete_recipe(
        arrangement_type,
        requested_materials,
        refreshed_inventory,
        # Finishing accessories are optional. Only include one when it was
        # explicitly requested/selected; otherwise the resolver would inject
        # the first stocked ribbon into every generated arrangement and its
        # price breakdown.
        include_finishing_suggestions=False,
    )
    # An explicitly selected customization ribbon must remain part of the
    # structured recipe. The image prompt can still mention it even if a
    # resolver path drops the optional accessory, which would make the visual
    # and cost breakdown disagree.
    if payload.accessory_id and not any(
        item.product_id == str(payload.accessory_id) for item in complete_recipe
    ):
        selected_accessory = next(
            (
                material
                for material in refreshed_inventory
                if material.product_id == str(payload.accessory_id)
                and material.material_type == "accessory"
                and material.safe_quantity > 0
            ),
            None,
        )
        if selected_accessory:
            complete_recipe.append(
                RequestedMaterial(
                    product_id=selected_accessory.product_id,
                    product_name=selected_accessory.product_name,
                    quantity=1,
                )
            )
    if not recipe_has_flowers(complete_recipe, refreshed_inventory):
        recovery = build_default_recipe_suggestion(
            arrangement_type,
            refreshed_inventory,
            "A complete arrangement needs at least one safely available flower.",
        )
        remaining = get_remaining_generations(db, current_user.id)
        return _quantity_adjustment_response(
            recovery,
            remaining,
            stocked_prompt_options(recovery.arrangement_type, refreshed_inventory),
        )
    if missing_presentation:
        recovery = build_presentation_recovery(
            arrangement_type,
            complete_recipe,
            refreshed_inventory,
            missing_presentation,
            include_finishing_suggestions=True,
        )
        remaining = get_remaining_generations(db, current_user.id)
        return _quantity_adjustment_response(
            recovery,
            remaining,
            stocked_prompt_options(recovery.arrangement_type, refreshed_inventory),
        )

    price_breakdown = _calculate_complete_recipe_price(complete_recipe, refreshed_inventory)
    placement_rule = ""
    if payload.box_positions:
        from collections import Counter
        inventory_by_id = {item.product_id: item for item in refreshed_inventory}
        expected = Counter()
        for item in complete_recipe:
            material = inventory_by_id.get(item.product_id)
            if material and material.material_type == "flower":
                expected[item.product_id] += item.quantity
        actual = Counter(str(position.product_id) for position in payload.box_positions)
        holes = [position.hole for position in payload.box_positions]
        if arrangement_type != "box" or len(set(holes)) != len(holes) or actual != expected:
            raise HTTPException(status_code=422, detail="Box positions must match the selected flowers, with one stem per hole.")
        by_hole = {position.hole: inventory_by_id[str(position.product_id)].product_name for position in payload.box_positions}
        placement_rule = "Box layout viewed from above; holes 1-3 back row, 4-6 middle row, 7-9 front row: " + "; ".join(
            f"{hole + 1}: {by_hole.get(hole, 'EMPTY')}" for hole in range(9)
        ) + ". One separate stem per occupied hole; leave EMPTY holes visibly empty. "
    final_image_prompt = build_complete_image_prompt(
        arrangement_type,
        complete_recipe,
        refreshed_inventory,
        ai_verdict.get("design_notes") or "",
    )

    # A regeneration suggestion must reach the image model verbatim. Gemini's
    # design_notes are intentionally limited to general visual preferences, so
    # relying on them alone can cause a specific requested change to be lost.
    # Keep the stocked recipe immutable while making the requested visual edit
    # explicit and mandatory for the image generator.
    revision_instruction = " ".join(str(payload.revision_instruction or "").split()).strip()
    if revision_instruction:
        final_image_prompt = (
            f"{final_image_prompt} Customer-requested visual revision: {revision_instruction}. "
            "Apply this revision visibly to the arrangement itself, not only to the background. "
            "Preserve the exact named flower varieties, materials, quantities, arrangement type, "
            "and price recipe; do not add, remove, or replace stocked items. If the revision names "
            "a flower or material that is not already in the exact recipe, ignore that part of the "
            "revision and do not render the unlisted item. The image must show only the flowers and "
            "materials listed in the recipe so it matches the cost breakdown."
        )

    if payload.review_only:
        remaining = get_remaining_generations(db, current_user.id)
        return CustomizationResponse(
            success=True,
            message="Review this complete recipe and price before generating an image.",
            arrangement_type=arrangement_type,
            generated_image_url=None,
            remaining_generations=remaining,
            price_breakdown=price_breakdown,
        )

    flower_product_id = _recipe_product_id(complete_recipe, refreshed_inventory, "flower")
    vase_product_id = _recipe_product_id(complete_recipe, refreshed_inventory, "vase")
    wrapping_product_id = _recipe_product_id(complete_recipe, refreshed_inventory, "wrapping")
    accessory_product_id = _recipe_product_id(complete_recipe, refreshed_inventory, "accessory")
    vase_product_name = _recipe_material_name(complete_recipe, refreshed_inventory, "vase")
    flower = _lookup_arrangement_material(db, Flower, flower_product_id)
    vase = _lookup_arrangement_material(db, Vase, vase_product_id, vase_product_name)
    wrapping = _lookup_arrangement_material(db, Wrapping, wrapping_product_id)
    accessory = _lookup_arrangement_material(db, Accessory, accessory_product_id)

    # ── Step 6: Save arrangement ──────────────────────────────────────────
    arrangement = Arrangement(
        id=uuid.uuid4(),
        user_id=current_user.id,
        prompt_text=interpretation_prompt,
        flower_id=flower.id if flower else None,
        vase_id=vase.id if vase else None,
        wrapping_id=wrapping.id if wrapping else None,
        accessory_id=accessory.id if accessory else None,
    )
    db.add(arrangement)
    db.commit()

    # ── Step 7: Generate image via Pollinations (Using Optimized Prompt) ──
    style_visual_rule = _arrangement_visual_rule(arrangement_type)
    # Keep the exact stocked recipe first so downstream length limits cannot
    # truncate the customer's requested materials.
    final_image_prompt = f"{placement_rule}{final_image_prompt} {style_visual_rule}"
    if placement_rule:
        arrangement.prompt_text += "\nFlorist placement reference: " + placement_rule
        db.commit()
    
    try:
        if arrangement_type == "box":
            from app.services.box_preview import build_box_preview
            from app.core.config import settings
            catalog = {item.product_id: item for item in refreshed_inventory}
            positions = [(position.hole, str(position.product_id)) for position in payload.box_positions]
            if not positions:
                flower_ids = [
                    item.product_id for item in complete_recipe
                    if catalog[item.product_id].material_type == "flower"
                    for _ in range(item.quantity)
                ]
                positions = list(enumerate(flower_ids))
            slots = [
                {"hole": hole, "product_id": product_id,
                 "name": catalog[product_id].product_name,
                 "image_url": catalog[product_id].image_url}
                for hole, product_id in positions
            ]
            try:
                ribbon_material = catalog.get(accessory_product_id)
                ribbon = (
                    {"product_id": ribbon_material.product_id,
                     "name": ribbon_material.product_name,
                     "image_url": ribbon_material.image_url}
                    if ribbon_material else None
                )
                generated_url = await build_box_preview(slots, settings.SUPABASE_URL, ribbon=ribbon)
            except Exception as exc:
                raise PollinationsGenerationError(
                    "Could not build the box preview. Check that each selected flower and accessory has a PNG, JPEG, or WebP photo in shop storage."
                ) from exc
            arrangement.prompt_text += "\nBox positions: " + str(positions)
        else:
            generated_url = await pollinations.generate_arrangement_image(
                db=db,
                arrangement_id=str(arrangement.id),
                optimized_prompt=final_image_prompt,
                arrangement_type=arrangement_type,
            )
    except PollinationsGenerationError as exc:
        db.delete(arrangement)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    if not generated_url:
        db.delete(arrangement)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Image generation failed. Please try again."
        )

    # ── Step 8: Calculate price breakdown (Merged!) ───────────────────────
    # Update arrangement with final estimated price
    arrangement.estimated_price = price_breakdown.total_price
    arrangement.generated_image_url = generated_url
    arrangement.price_breakdown = {
        "items": [
            {
                "material_type": item.material_type,
                "product_id": item.product_id,
                "product_name": item.product_name,
                "image_url": item.image_url,
                "unit_price": item.unit_price,
                "quantity": item.quantity,
                "subtotal": item.subtotal,
            }
            for item in price_breakdown.items
        ],
        "total_price": price_breakdown.total_price,
    }
    db.commit()

    # ── Step 9: Log the AI usage ──────────────────────────────────────────
    log_ai_usage(
        db=db,
        user_id=current_user.id,
        prompt_text=interpretation_prompt,
        image_url=generated_url,
    )

    remaining = get_remaining_generations(db, current_user.id)
    prompt_feedback = " ".join(str(ai_verdict.get("feedback") or "").split()).strip()
    if not prompt_feedback:
        prompt_feedback = (
            f"Your request was understood as a {arrangement_type} using the available flowers and materials "
            "while keeping your requested colors, occasion, and style preferences."
        )

    # Ensure frontend always gets a price_breakdown with items/total.
    return CustomizationResponse(
        success=True,
        message=f"Your arrangement has been generated! You have {remaining} AI generation(s) left today.",
        prompt_feedback=prompt_feedback,
        arrangement_type=arrangement_type,
        generated_image_url=generated_url,
        arrangement_id=str(arrangement.id),
        unavailable_items=[],
        remaining_generations=remaining,
        price_breakdown=price_breakdown,
    )
class CardRequest(BaseModel):
    relationship: str
    occasion: str
    tone: str
    extra: str = ""

# 2. Create the new endpoint
@router.post("/generate-card", tags=["Customization"])
def generate_card(req: CardRequest):
    """Uses Gemini to generate a personalized greeting card message."""
    
    # Build the instruction for Gemini
    prompt = f"Write a short, heartfelt greeting card message for a floral delivery. Relationship: {req.relationship}. Occasion: {req.occasion}. Tone: {req.tone}. Extra context: {req.extra}. Keep it under 3 sentences. Do not include quotes around the message."
    
    try:
        # Import your existing Gemini client
        from app.services.gemini_service import client 
        
        response = client.models.generate_content(
            model='gemini-2.5-flash', 
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.7, # Higher temperature makes it more creative
            )
        )
        # Clean up any accidental quotes Gemini might add
        clean_message = response.text.strip().strip('"')
        return {"message": clean_message}
        
    except Exception as e:
        print(f"Gemini Card Error: {e}")
        # Safe fallback so the frontend doesn't break
        return {"message": "Thinking of you on this special day. Enjoy the beautiful flowers!"}

