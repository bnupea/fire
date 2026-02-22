# Freedom Intelligent Routing Engine (FIRE) + ticketflow-hub

Сервис автоматической обработки и распределения обращений клиентов. Фронтенд — **ticketflow-hub**.

## Реализованные фичи (по спецификации ticketflow-hub)

| Фича | Реализация |
|------|------------|
| **1. Smart SLA Safety Net** | Дедлайны по типу (Мошенничество 2ч, Консультация 24ч). `time_to_breach_minutes`, `is_urgent` (< 30 мин). Иконка Flame для срочных. |
| **2. AI Morning Briefing** | `GET /api/briefing/` — сводка за ночь. |
| **3. Gamification badges** | `GET /api/managers/{id}/badges` — Speed Demon, Language Master, VIP Favorite. |
| **4. Zero-Click Action Previews** | Hover на обращение — рекомендация + кнопка «Скопировать черновик». `draft_response` из ИИ. |
| **5. Freedom UI** | Dark mode, glassmorphism, Inter/Roboto. |
| **6. Star Task: Voice of Customer** | `GET /api/sentiment/region?region=Алматы` — Mood score, топ по тональности. |
| **Audit Trail** | `ai_reasoning` — почему ИИ выбрал категорию. |
| **Mobile-First** | Responsive Tailwind. |

## Запуск

### Backend (FastAPI)
```bash
cd freedomFIRE
pip install -r requirements.txt
# .env: DATABASE_URL, OPENAI_API_KEY
python run.py
# http://127.0.0.1:8000
```

### Frontend (ticketflow-hub)
```bash
cd ticketflow-hub
npm install
npm run dev
# http://localhost:8080 — прокси /api -> 127.0.0.1:8000
```

### Миграция (новые колонки)
```bash
python scripts/migrate_add_columns.py
```

## API

| Endpoint | Описание |
|----------|----------|
| `GET /api/dashboard/stats` | tickets, managers, units, distributed |
| `GET /api/briefing/` | Утренняя сводка (ИИ) |
| `GET /api/tickets/` | Список с SLA, адресом, draft_response |
| `POST /api/tickets/process` | Обработка (client_guid, house — для ticketflow-hub) |
| `GET /api/sentiment/region?region=X` | Mood по региону |
| `GET /api/managers/{id}/badges` | Бейджи менеджера |
