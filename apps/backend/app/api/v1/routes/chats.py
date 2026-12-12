from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException, status, UploadFile, File, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, text, tuple_
from typing import List
from uuid import UUID
from datetime import datetime, timedelta, timezone
from app.core.config import settings
from supabase import create_client, Client
import os
import shutil
import json

from app.core.dependencies import get_db, get_current_user, require_staff
from app.core.connection_manager import manager
from app.core.security import decode_token
from app.models import User, RoleEnum, Chat, Order, Notification
from app.schemas.chat_schemas import MessageCreate, MessageOut, ConversationList, ConversationOut
from app.services.support_automation import AutomatedSupportReply, get_automated_support_reply
from app.services.faq_content import load_faq_categories

router = APIRouter(prefix="/chats", tags=["Chats"])

# Ensure upload directory exists
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "chat_images")
os.makedirs(UPLOAD_DIR, exist_ok=True)

AUTO_REPLY_MESSAGE = (
    "Hi! Thanks for reaching out to Esting's Flowers. "
    "We received your message and a staff member will reply shortly. "
    "Please keep this chat open for updates."
)

PREDETERMINED_REPLIES = {
    "what flowers do you offer?": (
        "We offer fresh roses, carnations, tulips, sunflowers, lilies, Ecuador roses, China roses, "
        "and seasonal blooms depending on branch availability. You can browse the Shop page to see "
        "the flowers and arrangements currently available."
    ),
    "how does delivery work?": (
        "Delivery is arranged based on your selected branch and address. During checkout, the system "
        "checks available shipping methods and calculates the delivery fee. You can also track your "
        "order status from My Orders after checkout."
    ),
    "can i customize a bouquet?": (
        "Yes. You can customize arrangements through Mix and Match or Describe Your Arrangement. "
        "You may choose bouquet, boxed, or vase styles depending on available materials, and our team "
        "can assist if you need a specific look."
    ),
    "what are your store hours?": (
        "Our online store follows Philippine Standard Time. Same-day delivery eligibility depends on "
        "shop hours, branch availability, and the order cutoff. If the shop is closed, the system will "
        "guide you before checkout."
    ),
    "do you deliver same day?": (
        "Yes, same-day delivery may be available when the order is placed before the cutoff time and "
        "the selected items are available at the chosen branch. Orders placed after the cutoff are "
        "usually scheduled for the next delivery day."
    ),
}


def get_predetermined_reply(message_text: str | None) -> str | None:
    normalized = " ".join((message_text or "").strip().lower().split())
    return PREDETERMINED_REPLIES.get(normalized)


def serialize_chat(msg: Chat) -> dict:
    """Convert a Chat ORM object to a plain dict compatible with MessageOut."""
    context_id = getattr(msg, "context_id", None)
    return {
        "id": msg.id,
        "user_id": msg.user_id,
        "message": msg.message,
        "sender": msg.sender.value if hasattr(msg.sender, "value") else str(msg.sender),
        "image_url": msg.image_url,
        "is_read": msg.is_read,
        "created_at": msg.created_at,
        # 🚀 ADDED CONTEXT SUPPORT
        "context_id": context_id,
        "is_auto_reply": str(context_id or "").startswith("support-automation:"),
    }


def _load_help_settings(db: Session):
    try:
        row = db.execute(
            text("SELECT setting_value FROM store_settings WHERE setting_key = 'homepage_layout'")
        ).fetchone()
        raw = row[0] if row and row[0] else {}
        if isinstance(raw, str):
            try:
                raw = json.loads(raw)
            except (TypeError, ValueError):
                raw = {}
        help_settings = raw if isinstance(raw, dict) else {}
        help_settings["__faq__"] = load_faq_categories(db)
        return help_settings
    except Exception as exc:
        print(f"Support help content lookup error: {exc}")
        db.rollback()
        return {}


def _persist_automated_reply(
    db: Session,
    user_id,
    reply: AutomatedSupportReply,
) -> Chat:
    automated_message = Chat(
        user_id=user_id,
        message=reply.message,
        sender="staff",
        image_url=None,
        is_read=0,
        context_id=f"support-automation:{reply.topic}",
    )
    db.add(automated_message)
    db.commit()
    db.refresh(automated_message)
    return automated_message


async def _broadcast_automated_reply(user_id, automated_message: Chat):
    payload = {
        "id": str(automated_message.id),
        "customer_id": str(user_id),
        "user_id": str(user_id),
        "message": automated_message.message,
        "image_url": automated_message.image_url,
        "sender": "staff",
        "created_at": automated_message.created_at.isoformat(),
        "is_read": automated_message.is_read,
        "context_id": automated_message.context_id,
        "is_auto_reply": True,
    }
    await manager.send_to_user(str(user_id), payload)
    await manager.broadcast_to_staff(payload)


@router.post("/sessions")
def create_session(
    current_user: User = Depends(get_current_user),
):
    return {"id": str(current_user.id)}

@router.post("/upload", response_model=dict)
async def upload_chat_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Upload an image for chat messages to Supabase. Returns the public URL."""
    
    if not settings.SUPABASE_SERVICE_KEY:
        raise HTTPException(status_code=500, detail="Supabase Service Key is not configured.")

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are allowed")

    try:
        # Initialize Supabase
        supabase_admin: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)
        
        # Generate unique filename
        ext = file.filename.split(".")[-1] if "." in file.filename else "png"
        filename = f"{current_user.id}_{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S%f')}.{ext}"
        
        # Read file bytes
        file_bytes = await file.read()
        
        # Upload directly to Supabase cloud storage
        supabase_admin.storage.from_("chat_images").upload(
            path=filename,
            file=file_bytes,
            file_options={"content-type": file.content_type}
        )
        
        # Get the permanent public https://... URL
        public_url = supabase_admin.storage.from_("chat_images").get_public_url(filename)
        
        return {"image_url": public_url}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image upload failed: {str(e)}")
    
    
@router.delete("/messages/{message_id}", response_model=dict)
def delete_chat_message(
    message_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a specific chat message."""
    from app.models import Chat 
    
    import uuid
    try:
        valid_msg_id = uuid.UUID(message_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid Message ID")
    
    msg = db.query(Chat).filter(Chat.id == valid_msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
        
    is_staff = current_user.role in [RoleEnum.admin, RoleEnum.staff]
    if not is_staff and str(msg.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="You can only delete your own messages.")
        
    db.delete(msg)
    db.commit()
    
    return {"status": "success", "deleted_id": message_id}

@router.post("/messages", response_model=MessageOut)
async def create_message(
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sender = 'customer' if current_user.role == RoleEnum.customer else 'staff'
    
    if sender == 'customer':
        verified_user_id = current_user.id
    else:
        verified_user_id = message.user_id

    existing_count = db.query(Chat).filter(Chat.user_id == verified_user_id).count()
    
    new_message = Chat(
        user_id=verified_user_id,
        message=message.text,
        sender=sender,
        image_url=message.image_url,
        is_read=0,
        context_id=message.context_id
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message)

    payload = {
        "id": str(new_message.id),
        "customer_id": str(verified_user_id),
        "user_id": str(verified_user_id),
        "message": new_message.message,
        "image_url": new_message.image_url,
        "sender": sender,
        "created_at": new_message.created_at.isoformat(),
        "is_read": new_message.is_read,
        "context_id": new_message.context_id
    }

    if sender == 'customer':
        try:
            await manager.send_to_user(str(verified_user_id), payload)
        except Exception as e:
            print(f"❌ HTTP-WS Customer Echo Error: {e}")

        try:
            await manager.broadcast_to_staff(payload)
        except Exception as e:
            print(f"❌ HTTP-WS Staff Broadcast Error: {e}")

        try:
            db.execute(
                text("""
                    INSERT INTO notifications (user_id, type, title, message, order_id, is_global)
                    VALUES (NULL, 'message', 'New Message from Customer', :message, NULL, true)
                """),
                {
                    "message": f"Customer said: {new_message.message}",
                }
            )
            db.commit()
        except Exception as e:
            print(f"❌ Notification Insert Error: {e}")
            db.rollback()
        predetermined_reply = get_predetermined_reply(new_message.message)
        if predetermined_reply:
            try:
                auto_reply = Chat(
                    user_id=verified_user_id,
                    message=predetermined_reply,
                    sender="staff",
                    image_url=None,
                    is_read=0,
                    context_id="support-automation:predetermined",
                )
                db.add(auto_reply)
                db.commit()
                db.refresh(auto_reply)

                auto_payload = {
                    "id": str(auto_reply.id),
                    "customer_id": str(verified_user_id),
                    "user_id": str(verified_user_id),
                    "message": auto_reply.message,
                    "image_url": auto_reply.image_url,
                    "sender": "staff",
                    "created_at": auto_reply.created_at.isoformat(),
                    "is_read": auto_reply.is_read,
                    "context_id": auto_reply.context_id,
                    "is_auto_reply": True,
                }

                await manager.send_to_user(str(verified_user_id), auto_payload)
                await manager.broadcast_to_staff(auto_payload)
            except Exception as e:
                print(f"Predetermined Auto Reply Error: {e}")
                db.rollback()
        else:
            automated_reply = get_automated_support_reply(
                new_message.message,
                _load_help_settings(db),
            )
            if not automated_reply and existing_count == 0:
                automated_reply = AutomatedSupportReply(
                    message=AUTO_REPLY_MESSAGE,
                    topic="welcome",
                )

            if automated_reply:
                try:
                    persisted_reply = _persist_automated_reply(
                        db,
                        verified_user_id,
                        automated_reply,
                    )
                except Exception as e:
                    print(f"Automated support persistence error: {e}")
                    db.rollback()
                else:
                    try:
                        await _broadcast_automated_reply(verified_user_id, persisted_reply)
                    except Exception as e:
                        # The reply is already safely stored; polling/history can still deliver it.
                        print(f"Automated support broadcast error: {e}")
    else:
        try:
            await manager.send_to_user(str(verified_user_id), payload)
        except Exception as e:
            print(f"❌ HTTP-WS Customer Send Error: {e}")

    return serialize_chat(new_message)

@router.get("/history/{user_id}", response_model=List[MessageOut])
def get_chat_history(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int | None = Query(None, ge=1, le=100),
    cursor_time: datetime | None = None,
    cursor_id: UUID | None = None,
    newer: bool = False,
    staff_only: bool = False,
):
    if current_user.role == RoleEnum.customer and str(current_user.id) != str(user_id):
        raise HTTPException(status_code=403, detail="Access denied")
    if (cursor_time is None) != (cursor_id is None):
        raise HTTPException(status_code=422, detail="Both cursor fields are required")

    query = db.query(Chat).filter(Chat.user_id == user_id)
    if staff_only:
        query = query.filter(Chat.sender != 'customer')
    if cursor_id is not None:
        key = tuple_(Chat.created_at, Chat.id)
        cursor = (cursor_time, cursor_id)
        query = query.filter(key > cursor if newer else key < cursor)

    if limit is None or newer:
        messages = query.order_by(Chat.created_at, Chat.id).limit(limit).all()
    else:
        messages = query.order_by(Chat.created_at.desc(), Chat.id.desc()).limit(limit).all()
        messages.reverse()
    return [serialize_chat(m) for m in messages]

@router.get("/conversations", response_model=ConversationList)
def get_all_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [RoleEnum.admin, RoleEnum.staff]:
        raise HTTPException(status_code=403, detail="Staff only")

    conversations = []
    users_with_chats = db.query(Chat.user_id.distinct()).all()

    for u_id in users_with_chats:
        try:
            customer_id = str(u_id[0])
            customer = db.query(User).filter(User.id == customer_id).first()
            if not customer:
                continue

            unread_count = db.query(Chat).filter(
                Chat.user_id == customer_id,
                Chat.sender == 'customer',
                Chat.is_read == 0
            ).count()

            recent_message = db.query(Chat).filter(Chat.user_id == customer_id)\
                .order_by(desc(Chat.created_at)).first()

            recent_orders = db.query(Order).filter(Order.user_id == customer_id)\
                .order_by(desc(Order.created_at)).limit(3).all()

            orders_list = []
            for o in recent_orders:
                try:
                    product_name = "Custom Order"
                    
                    # 🚀 THE FIX: Safely check for attributes before accessing them!
                    if hasattr(o, 'product_name') and o.product_name:
                        product_name = o.product_name
                    elif hasattr(o, 'product') and o.product and hasattr(o.product, 'name'):
                        product_name = o.product.name
                    elif hasattr(o, 'items') and o.items:
                        product_name = f"{len(o.items)} Item(s)"
                    elif hasattr(o, 'arrangement') and o.arrangement and hasattr(o.arrangement, 'name'):
                        product_name = o.arrangement.name
                    
                    orders_list.append({
                        "order_number": f"ORD-{o.id.hex[:8].upper()}",
                        "product": product_name,
                        "status": o.status.value if hasattr(o.status, 'value') else str(o.status),
                        "total_amount": float(o.total_amount) if hasattr(o, 'total_amount') and o.total_amount else 0.0
                    })
                except Exception as e:
                    print(f"Error processing order {o.id}: {e}")
                    continue

            # 🚀 ADDED: user_avatar fetch
            conversations.append(ConversationOut(
                customer_id=UUID(customer_id),
                user_name=f"{customer.first_name or ''} {customer.last_name or ''}".strip() or customer.username,
                user_avatar=getattr(customer, "profile_picture_url", None),
                unread_count=unread_count,
                last_message=recent_message.message if recent_message else "",
                recent_orders=orders_list,
                last_message_time=recent_message.created_at if recent_message else None
            ))
        except Exception as e:
            print(f"Error building conversation for user {u_id[0]}: {e}")
            continue

    return ConversationList(conversations=conversations)

@router.delete("/conversations/{user_id}", response_model=dict)
def delete_conversation(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Delete a customer's whole conversation with the shop (staff only)."""
    deleted = db.query(Chat).filter(Chat.user_id == user_id).delete(synchronize_session=False)
    db.commit()
    return {"status": "success", "customer_id": str(user_id), "deleted_messages": deleted}

@router.patch("/history/{user_id}/read")
def mark_messages_as_read(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    is_staff = current_user.role in [RoleEnum.admin, RoleEnum.staff]
    if not is_staff and str(current_user.id) != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    db.query(Chat).filter(
        Chat.user_id == user_id,
        Chat.is_read == 0
    ).update({"is_read": 1})
    db.commit()
    return {"detail": "Marked as read"}

# WebSocket
# ── Live support status (set by staff) and "talk to someone now" requests ───
SUPPORT_STATUS_KEY = "support_chat_status"
URGENT_CONTEXT_ID = "urgent-request"
URGENT_COOLDOWN = timedelta(minutes=5)
SHOP_VIBER_NUMBER = "0918 902 2401"


def _support_status(db: Session) -> dict:
    try:
        row = db.execute(
            text("SELECT setting_value, updated_at FROM store_settings WHERE setting_key = :k"),
            {"k": SUPPORT_STATUS_KEY},
        ).fetchone()
    except Exception:
        db.rollback()
        row = None
    value = row[0] if row else None
    status_value = value if value in ("available", "away") else "available"
    updated_at = row[1] if row else None
    return {
        "status": status_value,
        "updated_at": updated_at.isoformat() if hasattr(updated_at, "isoformat") else None,
    }


@router.get("/support-status")
def get_support_status(db: Session = Depends(get_db)):
    """Public: lets the chat widget show whether the team is available or away."""
    return _support_status(db)


@router.patch("/support-status")
async def set_support_status(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    new_status = str(payload.get("status") or "").strip().lower()
    if new_status not in ("available", "away"):
        raise HTTPException(status_code=400, detail="Status must be 'available' or 'away'.")
    db.execute(
        text("""
            INSERT INTO store_settings (setting_key, setting_value, updated_at)
            VALUES (:k, CAST(:v AS JSONB), now())
            ON CONFLICT (setting_key) DO UPDATE
            SET setting_value = EXCLUDED.setting_value, updated_at = now()
        """),
        {"k": SUPPORT_STATUS_KEY, "v": json.dumps(new_status)},
    )
    db.commit()
    data = _support_status(db)
    try:
        await manager.broadcast({"type": "support_status", **data})
    except Exception as e:
        print(f"Support status broadcast error: {e}")
    return data


@router.post("/urgent")
async def request_urgent_support(
    payload: dict | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Customer taps 'Talk to someone now': post it in the chat and alert the admins right away."""
    if current_user.role != RoleEnum.customer:
        raise HTTPException(status_code=403, detail="Only customers can request urgent help.")

    support = _support_status(db)
    now = datetime.now(timezone.utc)
    recent = (
        db.query(Chat)
        .filter(
            Chat.user_id == current_user.id,
            Chat.context_id == URGENT_CONTEXT_ID,
            Chat.created_at >= now - URGENT_COOLDOWN,
        )
        .first()
    )
    if recent:
        return {"status": "already_requested", "support_status": support["status"]}

    note = str((payload or {}).get("note") or "").strip()[:300]
    request_text = "I'd like to talk to someone now, please." + (f"\n\n{note}" if note else "")
    urgent_message = Chat(
        user_id=current_user.id,
        message=request_text,
        sender="customer",
        image_url=None,
        is_read=0,
        context_id=URGENT_CONTEXT_ID,
    )
    db.add(urgent_message)
    db.commit()
    db.refresh(urgent_message)

    chat_payload = {
        "id": str(urgent_message.id),
        "customer_id": str(current_user.id),
        "user_id": str(current_user.id),
        "message": urgent_message.message,
        "image_url": None,
        "sender": "customer",
        "created_at": urgent_message.created_at.isoformat(),
        "is_read": urgent_message.is_read,
        "context_id": URGENT_CONTEXT_ID,
        "is_urgent": True,
    }
    customer_name = " ".join(
        part for part in [current_user.first_name or "", current_user.last_name or ""] if part
    ).strip() or (current_user.email or "A customer")

    try:
        db.add(Notification(
            type="chat_urgent",
            title="Customer wants to talk now",
            message=f"{customer_name} asked to talk to someone right away in Live Support.",
            is_global=True,
            target_role=RoleEnum.admin,
        ))
        db.commit()
    except Exception as e:
        print(f"Urgent chat notification error: {e}")
        db.rollback()

    try:
        await manager.send_to_user(str(current_user.id), chat_payload)
        await manager.broadcast_to_staff(chat_payload)
        await manager.broadcast_to_staff({
            "type": "urgent_request",
            "customer_id": str(current_user.id),
            "customer_name": customer_name,
            "created_at": urgent_message.created_at.isoformat(),
        })
    except Exception as e:
        print(f"Urgent chat broadcast error: {e}")

    if support["status"] == "available":
        reply_text = (
            "Thanks! We've alerted our team and someone will join this chat in a few minutes. "
            f"For a faster reply you can also message or call us on Viber at {SHOP_VIBER_NUMBER}."
        )
    else:
        reply_text = (
            "Thanks! Our team is away from chat right now, so the quickest way to reach us is Viber at "
            f"{SHOP_VIBER_NUMBER}. Your request is flagged and you're first in line when we're back. "
            "Shop hours are Monday to Saturday, 9:00 AM to 9:00 PM (Manila time)."
        )
    try:
        ack = Chat(
            user_id=current_user.id,
            message=reply_text,
            sender="staff",
            image_url=None,
            is_read=0,
            context_id="support-automation:urgent",
        )
        db.add(ack)
        db.commit()
        db.refresh(ack)
        await _broadcast_automated_reply(current_user.id, ack)
    except Exception as e:
        print(f"Urgent chat acknowledgement error: {e}")
        db.rollback()

    return {
        "status": "requested",
        "support_status": support["status"],
        "message": serialize_chat(urgent_message),
    }


@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    token: str = Query(...), 
    db: Session = Depends(get_db),
):
    print(f"\n--- 🔌 NEW WS CONNECTION ATTEMPT --- ID: {user_id}")
    
    payload = decode_token(token, expected_type="access")
    
    if not payload:
        print("❌ WebSocket Auth Failed: Invalid or expired token")
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
        
    try:
        token_user_id = payload.get("sub")
        
        if token_user_id != user_id and payload.get("role") not in ["admin", "staff"]:
            print("❌ WebSocket Auth Failed: ID mismatch (IDOR attempt)")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
            
    except Exception as e:
        print(f"❌ WebSocket Auth Failed: {e}")
        # 🚀 FIXED: Completed the broken syntax line here!
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    try:
        from uuid import UUID
        valid_uuid = UUID(user_id)
        user = db.query(User).filter(User.id == valid_uuid).first()
    except Exception as e:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    is_staff = False
    if user:
        role_val = user.role.value if hasattr(user.role, 'value') else str(user.role)
        if role_val.lower() in ['admin', 'staff', 'roleenum.admin', 'roleenum.staff']:
            is_staff = True

    await manager.connect(websocket, user_id, is_staff=is_staff)

    try:
        while True:
            data = await websocket.receive_json()
            data["customer_id"] = data.get("customer_id", user_id)
            
            if is_staff:
                target = data.get("customer_id")
                if target:
                    await manager.send_to_user(target, data)
            else:
                await manager.broadcast_to_staff(data)
                await manager.send_to_user(user_id, data)
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
