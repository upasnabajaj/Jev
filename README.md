# ESSENCE

An emotion-based photo editing studio by Jev. Describe how a photograph should feel; Jev selects one of seven predefined treatments and the browser applies the grade with Canvas.

## Run locally

```bash
cd /Users/DELL/Documents/Jev
python3 server.py
```

Open: **http://127.0.0.1:4173**

The server binds to localhost only. Do not deploy or push this project as-is.

## Jev configuration

Jev runs behind the local server. The browser never receives the gateway key.

Create a `.env` file beside `server.py`:

```bash
cp .env.example .env
```

Then set one of the following:

```dotenv
AI_GATEWAY_API_KEY=your_vercel_ai_gateway_key
```

`VERCEL_OIDC_TOKEN` is also supported as a server-side alternative. Restart the server after changing `.env`.

Without credentials the studio remains usable with manual treatments. **Auto mode deliberately fails with a configuration message rather than inventing a local AI answer.**

## How interpretation works

1. The user writes a desired feeling and keeps **Auto** selected.
2. The frontend posts the text to `POST /api/interpret` on the local server.
3. The server calls Vercel AI Gateway's Decisions endpoint with the `typesafe-ai/jev` decision model and a typed `choice` question over the seven treatment ids.
4. The server validates the answer type, selected treatment, confidence and complete probability distribution.
5. At 75% confidence or higher, the browser automatically applies Jev's selection. Below 75%, it shows the two highest-probability treatments and waits for a manual choice.
6. The browser applies the chosen Canvas treatment to the original image.
7. The original source canvas is preserved for the before/after comparison and download.

Gateway endpoint: `https://ai-gateway.vercel.sh/v1/decisions`

Request format used:

```json
{
  "model": "typesafe-ai/jev",
  "input": "A user wants to transform the emotional atmosphere of a photograph...",
  "questions": [
    {
      "type": "choice",
      "name": "treatment",
      "instructions": "Select exactly one predefined photo-editing treatment.",
      "choices": [
        { "value": "nostalgic", "description": "..." }
      ]
    }
  ]
}
```

The API key is required. Get a key from the Vercel AI Gateway dashboard and ensure the team has Gateway credits.

## Failure states

- Missing credentials: Auto mode shows a configuration error; manual treatments still work.
- Network failure/timeout: an inline error appears with a retry action.
- Invalid Jev answer (wrong type, unknown treatment, invalid confidence/probability): rejected before any canvas edit; retry available.
- Refusal/rate limit/upstream failure: inline server message; retry available.
- Invalid uploads and invalid feelings are validated in the UI.

## Files

- `index.html` — editorial studio interface
- `styles.css` — visual system and responsive layout
- `js/treatments.js` — treatment definitions, Canvas grading, local catalog
- `js/app.js` — studio state, comparison, downloads, API interaction
- `server.py` — localhost static server and server-side Jev proxy
- `.env.example` — required server-side configuration
- `assets/` — favicon and sample study
