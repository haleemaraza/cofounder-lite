# Co-founder Lite

Next.js website + Python agents (Claude) + Supabase (login and database), deployed on Vercel.
Follow the "Co-founder Lite Build Guide" doc step by step.

Run on your laptop (two terminals):

    npm run dev                                    # terminal 1: website on http://localhost:3000
    .venv\Scripts\activate                         # terminal 2 (Windows)
    uvicorn api.index:app --reload --port 8000     # terminal 2: agents on port 8000

Files you will edit most:
- app/*/page.js      the six pages
- api/index.py       the agents (prompts, personas, memory)
- supabase/schema.sql  the database tables
