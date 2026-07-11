from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

SECRET_KEY = os.getenv("SECRET_KEY")

ALGORITHM = os.getenv("ALGORITHM")

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30)
)

ENCRYPTED_FILE_STORAGE_DIR = os.getenv(
    "ENCRYPTED_FILE_STORAGE_DIR",
    os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "encrypted_uploads"),
)
