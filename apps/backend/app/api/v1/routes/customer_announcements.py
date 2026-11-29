import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_staff
from app.models import CustomerAnnouncement


router = APIRouter(prefix="/customer-announcements", tags=["Customer Announcements"])


class AnnouncementPayload(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), max_length=64)
    emoji: str = Field(default="", max_length=8)
    image: str = ""
    text: str = Field(min_length=1, max_length=120)
    active: bool = True


def _serialize(row: CustomerAnnouncement) -> dict:
    return {
        "id": row.id,
        "emoji": row.emoji,
        "image": row.image,
        "text": row.text,
        "active": row.active,
    }


@router.get("/")
def get_active_announcements(db: Session = Depends(get_db)):
    rows = db.query(CustomerAnnouncement).filter(CustomerAnnouncement.active.is_(True)).order_by(
        CustomerAnnouncement.created_at.desc()
    ).all()
    return [_serialize(row) for row in rows]


@router.get("/admin")
def get_all_announcements(
    db: Session = Depends(get_db),
    _staff=Depends(require_staff),
):
    rows = db.query(CustomerAnnouncement).order_by(CustomerAnnouncement.created_at.desc()).all()
    return [_serialize(row) for row in rows]


@router.put("/")
def replace_announcements(
    announcements: list[AnnouncementPayload],
    db: Session = Depends(get_db),
    _staff=Depends(require_staff),
):
    db.query(CustomerAnnouncement).delete(synchronize_session=False)
    for item in announcements:
        db.add(CustomerAnnouncement(**item.model_dump()))
    db.commit()
    return {"status": "success"}
