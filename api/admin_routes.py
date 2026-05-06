from __future__ import annotations

from fastapi import APIRouter, Header, HTTPException

from config import ADMIN_API_KEY
import config as config_module

router = APIRouter()
_rc = {}
_users = [{"id": "u001", "email": "admin@scopeforge.ai", "role": "admin"}]


def _require_admin(x_admin_key: str | None) -> None:
    if x_admin_key != ADMIN_API_KEY:
        raise HTTPException(status_code=403, detail="Invalid admin key")


@router.get("/config")
def get_config(x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")):
    _require_admin(x_admin_key)
    return {
        "MOCK_MODE": _rc.get("MOCK_MODE", config_module.MOCK_MODE),
        "MATCH_THRESHOLD": _rc.get("MATCH_THRESHOLD", config_module.MATCH_THRESHOLD),
        "MAX_RETRIES": _rc.get("MAX_RETRIES", config_module.MAX_RETRIES),
        "MAX_FILE_MB": _rc.get("MAX_FILE_MB", config_module.MAX_FILE_MB),
    }


@router.put("/config")
def put_config(payload: dict, x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")):
    _require_admin(x_admin_key)
    allowed = {"MOCK_MODE", "MATCH_THRESHOLD", "MAX_RETRIES", "MAX_FILE_MB"}
    for key, value in payload.items():
        if key in allowed:
            _rc[key] = value
    return {"updated": True, "config": get_config(x_admin_key)}


@router.get("/users")
def get_users(x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")):
    _require_admin(x_admin_key)
    return _users


@router.post("/users")
def create_user(payload: dict, x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")):
    _require_admin(x_admin_key)
    if not payload.get("id"):
        raise HTTPException(status_code=400, detail="id is required")
    _users.append(payload)
    return {"created": True, "user": payload}


@router.delete("/users/{id}")
def delete_user(id: str, x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")):
    _require_admin(x_admin_key)
    for i, user in enumerate(_users):
        if user.get("id") == id:
            removed = _users.pop(i)
            return {"deleted": True, "user": removed}
    raise HTTPException(status_code=404, detail="User not found")
