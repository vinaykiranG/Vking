import os
from datetime import datetime, timezone
from typing import List, Optional

from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter

from .schemas import SettingsCreate, SettingsInDB

class SettingsRepository:
    """
    Handles all database operations for user settings in Firestore.
    """

    def __init__(self):
        """
        Initializes the Firestore asynchronous client.
        The project ID is sourced from the `GCP_PROJECT_ID` environment variable.
        """
        project_id = os.getenv("GCP_PROJECT_ID", "demos-dev-467317")
        self.db = firestore.AsyncClient(project=project_id)
        self.users_collection = "users"
        self.settings_subcollection = "settings"

    def _get_settings_collection_ref(self, user_id: str):
        """Returns a reference to the user's settings subcollection."""
        return self.db.collection(
            self.users_collection, user_id, self.settings_subcollection
        )

    async def get_all(self, user_id: str) -> List[SettingsInDB]:
        """Retrieves all settings for a specific user."""
        settings_ref = self._get_settings_collection_ref(user_id)
        docs = await settings_ref.order_by("created_at", direction="DESC").get()
        return [
            SettingsInDB(id=doc.id, **doc.to_dict()) for doc in docs
        ]

    async def get_active(self, user_id: str) -> Optional[SettingsInDB]:
        """Retrieves the currently active setting for a user."""
        settings_ref = self._get_settings_collection_ref(user_id)
        query = settings_ref.where(filter=FieldFilter("is_active", "==", True)).limit(1)
        active_settings = await query.get()
        if active_settings:
            doc = active_settings[0]
            return SettingsInDB(id=doc.id, **doc.to_dict())
        return None

    async def create(self, user_id: str, setting: SettingsCreate) -> SettingsInDB:
        """
        Creates a new setting and ensures it's the only active one.
        This operation is performed within a transaction.
        """
        transaction = self.db.transaction()
        settings_ref = self._get_settings_collection_ref(user_id)

        @firestore.async_transactional
        async def _create_in_transaction(transaction, settings_ref, user_id, setting_data):
            # 1. Deactivate any currently active setting
            active_query = settings_ref.where(filter=FieldFilter("is_active", "==", True))
            active_docs = await active_query.get(transaction=transaction)
            for doc in active_docs:
                transaction.update(doc.reference, {"is_active": False})

            # 2. Create the new setting as active
            new_setting_ref = settings_ref.document()
            new_setting_data = {
                **setting_data,
                "is_active": True,
                "created_at": datetime.now(timezone.utc),
            }
            transaction.set(new_setting_ref, new_setting_data)
            return SettingsInDB(id=new_setting_ref.id, **new_setting_data)

        return await _create_in_transaction(transaction, settings_ref, user_id, setting.model_dump())

    async def update(self, user_id: str, setting_id: str, setting: SettingsCreate) -> Optional[SettingsInDB]:
        """Updates an existing setting's data."""
        setting_ref = self._get_settings_collection_ref(user_id).document(setting_id)
        await setting_ref.update(setting.model_dump())
        updated_doc = await setting_ref.get()
        if updated_doc.exists:
            return SettingsInDB(id=updated_doc.id, **updated_doc.to_dict())
        return None

    async def delete(self, user_id: str, setting_id: str) -> bool:
        """Deletes a specific setting."""
        setting_ref = self._get_settings_collection_ref(user_id).document(setting_id)
        await setting_ref.delete()
        return True

    async def set_active(self, user_id: str, setting_id: str) -> Optional[SettingsInDB]:
        """
        Sets a specific setting to active and deactivates any other active one.
        This operation is performed within a transaction.
        """
        transaction = self.db.transaction()
        settings_ref = self._get_settings_collection_ref(user_id)
        target_setting_ref = settings_ref.document(setting_id)

        @firestore.async_transactional
        async def _set_active_in_transaction(transaction, settings_ref, target_setting_ref):
            # 1. Ensure the target setting exists
            target_doc = await target_setting_ref.get(transaction=transaction)
            if not target_doc.exists:
                return None

            # 2. Deactivate any currently active setting
            active_query = settings_ref.where(filter=FieldFilter("is_active", "==", True))
            active_docs = await active_query.get(transaction=transaction)
            for doc in active_docs:
                if doc.id != target_setting_ref.id:
                    transaction.update(doc.reference, {"is_active": False})

            # 3. Activate the target setting
            transaction.update(target_setting_ref, {"is_active": True})

            # Return the updated document
            updated_doc_snapshot = await target_setting_ref.get(transaction=transaction)
            return SettingsInDB(id=updated_doc_snapshot.id, **updated_doc_snapshot.to_dict())

        return await _set_active_in_transaction(transaction, settings_ref, target_setting_ref)
