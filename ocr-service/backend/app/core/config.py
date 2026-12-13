from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="OCR_", case_sensitive=False)
    
    APP_NAME: str = "PaddleOCR v6 API Service"
    APP_VERSION: str = "1.0.0"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = False
    
    # OCR settings
    OCR_VERSION: str = "PP-OCRv6"
    DEFAULT_LANG: str = "vi"
    USE_GPU: bool = True
    
    # Limits
    MAX_PAGES_PER_REQUEST: int = 10
    MAX_FILE_SIZE_MB: int = 25
    SUPPORTED_EXTENSIONS: List[str] = ["jpg", "jpeg", "png", "webp", "pdf"]

settings = Settings()
