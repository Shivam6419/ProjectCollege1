"""
Database Service: MongoDB Integration with Resilient Fallback Storage
"""
import os
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional
import pymongo
from bson import ObjectId
from app.core.config import settings


LOCAL_DB_FILE = Path(__file__).resolve().parent / "local_store.json"


class DatabaseService:
    def __init__(self):
        self.is_mongodb_connected = False
        self.client: Optional[pymongo.MongoClient] = None
        self.db = None
        self._init_connection()

    def _init_connection(self):
        try:
            self.client = pymongo.MongoClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=1500,
                connectTimeoutMS=1500
            )
            # Ping to confirm live connection
            self.client.admin.command("ping")
            self.db = self.client[settings.DATABASE_NAME]
            self.is_mongodb_connected = True
            print(f"[+] Connected to MongoDB at {settings.MONGODB_URI} (DB: {settings.DATABASE_NAME})")
            self._ensure_indexes()
        except Exception as e:
            print(f"[*] MongoDB connection not available ({e}). Using persistent resilient local store.")
            self.is_mongodb_connected = False
            self._init_local_store()

    def _ensure_indexes(self):
        if self.is_mongodb_connected and self.db is not None:
            try:
                self.db.users.create_index("email", unique=True)
                self.db.users.create_index("username", unique=True)
                self.db.predictions.create_index("user_id")
                self.db.predictions.create_index("created_at")
            except Exception as e:
                print(f"Index creation note: {e}")

    def _init_local_store(self):
        if not LOCAL_DB_FILE.exists():
            initial_data = {
                "users": [],
                "predictions": [],
                "model_metadata": []
            }
            with open(LOCAL_DB_FILE, "w") as f:
                json.dump(initial_data, f, indent=2)

    def _read_local(self) -> Dict[str, Any]:
        try:
            if not LOCAL_DB_FILE.exists():
                self._init_local_store()
            with open(LOCAL_DB_FILE, "r") as f:
                return json.load(f)
        except Exception:
            return {"users": [], "predictions": [], "model_metadata": []}

    def _write_local(self, data: Dict[str, Any]):
        with open(LOCAL_DB_FILE, "w") as f:
            json.dump(data, f, indent=2)

    # ------------------ USERS ------------------
    def create_user(self, user_dict: Dict[str, Any]) -> Dict[str, Any]:
        user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
        if self.is_mongodb_connected:
            res = self.db.users.insert_one(user_dict.copy())
            user_dict["id"] = str(res.inserted_id)
            if "_id" in user_dict:
                del user_dict["_id"]
            return user_dict
        else:
            data = self._read_local()
            user_dict["id"] = str(uuid.uuid4())
            data["users"].append(user_dict)
            self._write_local(data)
            return user_dict

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        email_clean = email.strip().lower()
        if self.is_mongodb_connected:
            doc = self.db.users.find_one({"email": email_clean})
            if doc:
                doc["id"] = str(doc["_id"])
                del doc["_id"]
                return doc
            return None
        else:
            data = self._read_local()
            for u in data.get("users", []):
                if u.get("email", "").strip().lower() == email_clean:
                    return u
            return None

    def get_user_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        username_clean = username.strip().lower()
        if self.is_mongodb_connected:
            doc = self.db.users.find_one({"username": {"$regex": f"^{username_clean}$", "$options": "i"}})
            if doc:
                doc["id"] = str(doc["_id"])
                del doc["_id"]
                return doc
            return None
        else:
            data = self._read_local()
            for u in data.get("users", []):
                if u.get("username", "").strip().lower() == username_clean:
                    return u
            return None

    def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        if self.is_mongodb_connected:
            try:
                doc = self.db.users.find_one({"_id": ObjectId(user_id)})
            except Exception:
                doc = self.db.users.find_one({"id": user_id})
            if doc:
                doc["id"] = str(doc["_id"]) if "_id" in doc else doc.get("id")
                if "_id" in doc:
                    del doc["_id"]
                return doc
            return None
        else:
            data = self._read_local()
            for u in data.get("users", []):
                if u.get("id") == user_id:
                    return u
            return None

    def list_all_users(self) -> List[Dict[str, Any]]:
        if self.is_mongodb_connected:
            users = []
            for doc in self.db.users.find({}, {"password_hash": 0}):
                doc["id"] = str(doc["_id"])
                del doc["_id"]
                users.append(doc)
            return users
        else:
            data = self._read_local()
            res = []
            for u in data.get("users", []):
                clean_u = u.copy()
                clean_u.pop("password_hash", None)
                res.append(clean_u)
            return res

    def count_users(self) -> int:
        if self.is_mongodb_connected:
            return self.db.users.count_documents({})
        else:
            return len(self._read_local().get("users", []))

    # ------------------ PREDICTIONS ------------------
    def save_prediction(self, pred_dict: Dict[str, Any]) -> Dict[str, Any]:
        pred_dict["created_at"] = datetime.now(timezone.utc).isoformat()
        if self.is_mongodb_connected:
            res = self.db.predictions.insert_one(pred_dict.copy())
            pred_dict["id"] = str(res.inserted_id)
            if "_id" in pred_dict:
                del pred_dict["_id"]
            return pred_dict
        else:
            data = self._read_local()
            pred_dict["id"] = str(uuid.uuid4())
            data["predictions"].append(pred_dict)
            self._write_local(data)
            return pred_dict

    def get_predictions_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        if self.is_mongodb_connected:
            cursor = self.db.predictions.find({"user_id": user_id}).sort("created_at", -1)
            results = []
            for doc in cursor:
                doc["id"] = str(doc["_id"])
                del doc["_id"]
                results.append(doc)
            return results
        else:
            data = self._read_local()
            user_preds = [p for p in data.get("predictions", []) if p.get("user_id") == user_id]
            user_preds.sort(key=lambda x: x.get("created_at", ""), reverse=True)
            return user_preds

    def get_prediction_by_id(self, pred_id: str) -> Optional[Dict[str, Any]]:
        if self.is_mongodb_connected:
            try:
                doc = self.db.predictions.find_one({"_id": ObjectId(pred_id)})
            except Exception:
                doc = self.db.predictions.find_one({"id": pred_id})
            if doc:
                doc["id"] = str(doc["_id"]) if "_id" in doc else doc.get("id")
                if "_id" in doc:
                    del doc["_id"]
                return doc
            return None
        else:
            data = self._read_local()
            for p in data.get("predictions", []):
                if p.get("id") == pred_id:
                    return p
            return None

    def delete_prediction(self, pred_id: str, user_id: str) -> bool:
        if self.is_mongodb_connected:
            try:
                res = self.db.predictions.delete_one({"_id": ObjectId(pred_id), "user_id": user_id})
            except Exception:
                res = self.db.predictions.delete_one({"id": pred_id, "user_id": user_id})
            return res.deleted_count > 0
        else:
            data = self._read_local()
            orig_len = len(data.get("predictions", []))
            data["predictions"] = [
                p for p in data.get("predictions", [])
                if not (p.get("id") == pred_id and p.get("user_id") == user_id)
            ]
            self._write_local(data)
            return len(data["predictions"]) < orig_len

    def count_predictions(self) -> int:
        if self.is_mongodb_connected:
            return self.db.predictions.count_documents({})
        else:
            return len(self._read_local().get("predictions", []))

    def list_recent_predictions(self, limit: int = 10) -> List[Dict[str, Any]]:
        if self.is_mongodb_connected:
            cursor = self.db.predictions.find().sort("created_at", -1).limit(limit)
            res = []
            for doc in cursor:
                doc["id"] = str(doc["_id"])
                del doc["_id"]
                res.append(doc)
            return res
        else:
            data = self._read_local()
            preds = data.get("predictions", [])
            preds.sort(key=lambda x: x.get("created_at", ""), reverse=True)
            return preds[:limit]


# Global database instance
db_service = DatabaseService()


def seed_default_accounts():
    """Seed initial administrator and demo researcher accounts if absent."""
    from app.core.security import hash_password

    # Check Admin
    if not db_service.get_user_by_email("admin@xai-heart.edu"):
        admin_doc = {
            "username": "admin",
            "email": "admin@xai-heart.edu",
            "password_hash": hash_password("Admin@1234"),
            "role": "admin"
        }
        db_service.create_user(admin_doc)
        print("[+] Seeded default admin account: admin@xai-heart.edu / Admin@1234")

    # Check Demo Researcher
    if not db_service.get_user_by_email("researcher@xai-heart.edu"):
        user_doc = {
            "username": "researcher",
            "email": "researcher@xai-heart.edu",
            "password_hash": hash_password("Research@1234"),
            "role": "user"
        }
        db_service.create_user(user_doc)
        print("[+] Seeded default researcher account: researcher@xai-heart.edu / Research@1234")
