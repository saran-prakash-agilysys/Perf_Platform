from pathlib import Path

from pydantic_settings import BaseSettings

# resolve relative to this file so it is CWD-independent
_PROJECT_ROOT = Path(__file__).parent.parent.parent


class Settings(BaseSettings):
    app_name: str = "WLM Automation Platform"
    log_level: str = "INFO"
    max_upload_size_mb: int = 10
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    session_store_dir: str = str(_PROJECT_ROOT / "data" / "wlm_reports")

    model_config = {"env_prefix": "WLM_", "env_file": ".env"}


settings = Settings()
