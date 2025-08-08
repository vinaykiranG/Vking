# service/firestore/firestore.py
from google.cloud import firestore
import uuid

class FirestoreService:
    def __init__(self, project_id='demos-dev-467317', db_name='vigenair-db'):
        self.db = firestore.Client(project=project_id, database=db_name)

    def get_user_settings(self, user_id: str):
        """Fetches the current settings document for a user."""
        doc_ref = self.db.collection('users').document(user_id).collection('appSettings').document('default_client_id')
        doc = doc_ref.get()
        if doc.exists:
            return doc.to_dict()
        return None

    def save_current_settings(self, user_id: str, settings: dict):
        """Saves/updates the current settings."""
        doc_ref = self.db.collection('users').document(user_id).collection('appSettings').document('default_client_id')
        # Use set with merge=True to create/update the document and field
        doc_ref.set({'current_settings': settings}, merge=True)

    def get_all_saved_settings(self, user_id: str):
        """Retrieves all saved settings for a user."""
        settings_data = self.get_user_settings(user_id)
        if settings_data and 'saved_settings' in settings_data:
            return settings_data['saved_settings']
        return []

    def add_saved_setting(self, user_id: str, new_setting: dict):
        """Adds a new setting to the saved_settings array."""
        if 'id' not in new_setting or not new_setting['id']:
            new_setting['id'] = str(uuid.uuid4())

        doc_ref = self.db.collection('users').document(user_id).collection('appSettings').document('default_client_id')
        # Use set with merge=True to ensure the document is created if it doesn't exist
        doc_ref.set({
            'saved_settings': firestore.ArrayUnion([new_setting])
        }, merge=True)


    def delete_saved_setting(self, user_id: str, setting_id: str):
        """Removes a specific saved setting."""
        doc_ref = self.db.collection('users').document(user_id).collection('appSettings').document('default_client_id')
        doc = doc_ref.get()
        if doc.exists:
            data = doc.to_dict()
            saved_settings = data.get('saved_settings', [])

            # Filter out the setting with the given setting_id
            updated_settings = [s for s in saved_settings if s.get('id') != setting_id]

            # Update the document with the filtered list. Using set with merge=True is safer.
            doc_ref.set({'saved_settings': updated_settings}, merge=True)
