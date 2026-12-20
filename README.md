# Co-founder Lite

Next.js website + Python agents (Google Gemini) + Supabase (login and database), deployed on Vercel.

Three agents — Atlas (decisions), Scout (research) and Forge (product) — work through
your idea in **3 rounds**. Each round they do 3 tasks, then write a report with your
tasks and theirs. You press "Go for it" to start the next round.

## Run on your laptop (two terminals)

    npm run dev                                    # terminal 1: website on http://localhost:3000

    .venv\Scripts\activate                         # terminal 2 (Windows)
    uvicorn api.index:app --reload --port 8000     # terminal 2: agents on port 8000

Both must be running. If only the website is up, the dashboard shows "Agent error 500".

### First time

    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt

Copy `.env.local.example` to `.env.local` and fill in:

| key | where to get it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page |
| `SUPABASE_SERVICE_ROLE_KEY` | same page (keep this secret) |
| `GEMINI_API_KEY` | https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |

Then run `supabase/schema.sql` in Supabase → SQL Editor.

## Free Gemini limits

The free tier allows **20 requests per day, per model**. One full 3-round project uses
**14**. If you see a 429 error, either wait for the daily reset or switch `GEMINI_MODEL`
to another model (`gemini-3.1-flash-lite`, `gemini-3.7-flash`) — each has its own
allowance — and restart the Python server.

## How the flow works

The browser never decides what happens next. It repeats one call, `tick`, and the
Python side decides:

| situation | what tick does |
| --- | --- |
| no tasks for this round | plans 3 tasks |
| a task is waiting | runs exactly one |
| every task is done | writes this round's report |
| nothing left | waits for the founder |

So a report can only be written after every task in the round is finished.

## Files you will edit most

- `app/*/page.js` — the six pages
- `api/index.py` — the agents (prompts, personas, memory, the round logic)
- `supabase/schema.sql` — the database tables

## Deploy

Push to GitHub, import the repo in Vercel, and add the five environment variables above
under Settings → Environment Variables. Vercel runs `api/index.py` as a Python function
and installs `requirements.txt` automatically.
