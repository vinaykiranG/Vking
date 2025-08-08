import os
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from jose import jwt, JWTError

# This is a simple model for the user. In a real application, this would
# likely be a more complex model, possibly from a database.
class User(BaseModel):
    user_id: str

# It's a good practice to use environment variables for secrets.
# In a real production environment, these would be set securely (e.g., via
# a secret manager).
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "a_very_secret_key")
ALGORITHM = os.environ.get("JWT_ALGORITHM", "HS256")

# This is our security scheme. We'll use this as a dependency in our
# path operations to protect them.
oauth2_scheme = HTTPBearer()

async def get_current_user(
    token: HTTPAuthorizationCredentials = Depends(oauth2_scheme),
) -> User:
    """
    Decodes the JWT token from the Authorization header and returns the user ID.

    This function is a dependency that can be used to protect endpoints.

    Args:
        token: The JWT token from the Authorization header.

    Returns:
        A User object containing the user's ID.

    Raises:
        HTTPException: If the token is invalid, expired, or the credentials
                       are incorrect.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # The token.credentials will contain the JWT string
        payload = jwt.decode(
            token.credentials, SECRET_KEY, algorithms=[ALGORITHM]
        )
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    return User(user_id=user_id)
