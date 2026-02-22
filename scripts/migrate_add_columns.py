"""Миграция: добавить ai_reasoning, draft_response, created_at в tickets."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sqlalchemy import text
from app.database import engine

def run():
    with engine.begin() as conn:
        for col, sql in [
            ("ai_reasoning", "ALTER TABLE tickets ADD COLUMN ai_reasoning TEXT"),
            ("draft_response", "ALTER TABLE tickets ADD COLUMN draft_response TEXT"),
            ("created_at", "ALTER TABLE tickets ADD COLUMN created_at TIMESTAMP DEFAULT NOW()"),
        ]:
            try:
                conn.execute(text(sql))
                print(f"Added {col}")
            except Exception as e:
                if "already exists" in str(e).lower() or "duplicate" in str(e).lower():
                    print(f"Column {col} exists, skip")
                else:
                    print(f"Skip {col}: {e}")
    print("Migration done.")

if __name__ == "__main__":
    run()
