import os
from pathlib import Path


def _load_env():
    env_path = Path(__file__).resolve().parents[2] / ".env"
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


_load_env()


class Settings:
    """Конфигурация приложения по ТЗ п.4."""
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:0000@localhost:5432/fire_db"
    )
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "sk-BDVloWBwHCr5oltlXwyhtA")
    openai_base_url: str = os.getenv("OPENAI_BASE_URL", "https://hub.qazcode.ai/v1")  # например https://hub.qazcode.ai/v1
    openai_model: str = os.getenv("OPENAI_MODEL", "oss-120b")
    ticket_processing_timeout_seconds: int = 10


settings = Settings()
