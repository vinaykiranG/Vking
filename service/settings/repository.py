from datetime import datetime, timezone
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter
import uuid

from .schemas import SettingsCreate, SettingsBase

# Initialize the Firestore client
# As per the prompt, use the specified project and database.
db = firestore.AsyncClient(
    project="demos-dev-467317",
    database="vigenair-db"
)

class SettingsRepository:
    """
    Repository for managing user settings in Firestore.
    """

    @staticmethod
    async def create(user_id: str, setting_data: SettingsCreate):
        """
        Creates a new setting for a user and deactivates any existing active setting.

        This operation is performed within a transaction to ensure atomicity.
        """
        transaction = db.transaction()
        user_settings_ref = db.collection("users", user_id, "settings")

        @firestore.async_transactional
        async def _create_in_transaction(transaction):
            # 1. Find the current active setting
            query = user_settings_ref.where(filter=FieldFilter("is_active", "==", True)).limit(1)
            active_settings = [doc async for doc in query.stream(transaction=transaction)]

            # 2. Deactivate the old active setting if it exists
            if active_settings:
                old_active_ref = active_settings[0].reference
                transaction.update(old_active_ref, {"is_active": False})

            # 3. Create the new setting as the active one
            new_setting_ref = user_settings_ref.document()
            new_setting_data = {
                "id": new_setting_ref.id,
                "logo_name": setting_data.logo_name,
                "color": setting_data.color,
                "is_active": True,
                "created_at": datetime.now(timezone.utc),
            }
            transaction.set(new_setting_ref, new_setting_data)
            return new_setting_data

        return await _create_in_transaction(transaction)

    @staticmethod
    async def get_all(user_id: str) -> list:
        """Retrieves all settings for a given user."""
        user_settings_ref = db.collection("users", user_id, "settings")
        docs = user_settings_ref.order_by("created_at", direction="DESCENDING").stream()
        return [doc.to_dict() async for doc in docs]

    @staticmethod
    async def get_active(user_id: str):
        """Retrieves the currently active setting for a user."""
        user_settings_ref = db.collection("users", user_id, "settings")
        query = user_settings_ref.where(filter=FieldFilter("is_active", "==", True)).limit(1)
        docs = [doc.to_dict() async for doc in query.stream()]
        return docs[0] if docs else None

    @staticmethod
    async def update(user_id: str, setting_id: str, setting_data: SettingsBase):
        """Updates a specific setting's logo_name and color."""
        setting_ref = db.collection("users", user_id, "settings").document(setting_id)
        await setting_ref.update({
            "logo_name": setting_data.logo_name,
            "color": setting_data.color,
        })
        updated_doc = await setting_ref.get()
        return updated_doc.to_dict()

    @staticmethod
    async def delete(user_id: str, setting_id: str) -> None:
        """Deletes a specific setting."""
        setting_ref = db.collection("users", user_id, "settings").document(setting_id)
        await setting_ref.delete()

    @staticmethod
    async def set_active(user_id: str, setting_id: str):
        """Sets a specific setting as active and deactivates the old one."""
        transaction = db.transaction()
        user_settings_ref = db.collection("users", user_id, "settings")
        new_active_ref = user_settings_ref.document(setting_id)

        @firestore.async_transactional
        async def _set_active_in_transaction(transaction):
            # 1. Ensure the setting to be activated exists
            new_active_doc = await new_active_ref.get(transaction=transaction)
            if not new_active_doc.exists:
                raise FileNotFoundError(f"Setting with ID {setting_id} not found.")

            # 2. Find and deactivate the current active setting
            query = user_settings_ref.where(filter=FieldFilter("is_active", "==", True)).limit(1)
            active_settings = [doc async for doc in query.stream(transaction=transaction)]

            if active_settings:
                # Avoid deactivating if it's the same document
                if active_settings[0].id != setting_id:
                    old_active_ref = active_settings[0].reference
                    transaction.update(old_active_ref, {"is_active": False})

            # 3. Activate the new setting
            transaction.update(new_active_ref, {"is_active": True})

            # Return the newly activated document's data
            # We need to get it again to have the updated data
            updated_doc = await new_active_ref.get(transaction=transaction)
            return updated_doc.to_dict()

        return await _set_active_in_transaction(transaction)
