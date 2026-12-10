#!/usr/bin/env python3
"""ESSENCE local server.

Serves the static studio and exposes a server-side-only interpretation proxy for
TypeSafe AI's Jev decision model through Vercel AI Gateway.

Run:
    python3 server.py

Credentials:
    AI_GATEWAY_API_KEY=...       # preferred for local development
    VERCEL_OIDC_TOKEN=...        # optional alternative

The key is read from the environment (or a git-ignored .env file) and never
sent to the browser.
"""

from __future__ import annotations

import json
import os
import socket
import sys
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
ENV_FILE = ROOT / ".env"
MODEL_ID = "typesafe-ai/jev"
GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/decisions"
MAX_REQUEST_BYTES = 64 * 1024
MAX_UPSTREAM_BYTES = 2 * 1024 * 1024
MAX_DESCRIPTION_LENGTH = 600
DEFAULT_TIMEOUT_SECONDS = 30

TREATMENTS = [
    {
        "id": "nostalgic",
        "name": "Nostalgic",
        "note": "Warm, faded, remembered",
        "description": "Sun-bleached warmth and lowered contrast, like a memory held slightly too long.",
        "cues": "memory, late summer, old film, faded warmth, childhood, golden hour",
    },
    {
        "id": "dreamy",
        "name": "Dreamy",
        "note": "Soft, airy, half-awake",
        "description": "A soft-focus wash of light, cool blue haze and a gentle lift through the shadows.",
        "cues": "ethereal, hazy, pastel, romantic, half-awake, diffused light, delicate",
    },
    {
        "id": "cinematic",
        "name": "Cinematic",
        "note": "Deep, directional, filmic",
        "description": "Teal shadow, warm highlight and weighty contrast - a frame pulled from a film.",
        "cues": "dramatic, film still, teal and orange, widescreen, noir, night, directional light",
    },
    {
        "id": "warm",
        "name": "Warm",
        "note": "Amber, sunlit, alive",
        "description": "A generous hit of amber light, cleaner contrast and colour that feels close to skin.",
        "cues": "sun, amber, golden, cozy, sunset, honey, glowing, summer light, peach",
    },
    {
        "id": "moody",
        "name": "Moody",
        "note": "Low, blue, unresolved",
        "description": "Measured exposure, cool shadows and a little distance - the feeling after the rain.",
        "cues": "dark, brooding, melancholy, rain, storm, midnight, blue, lonely, overcast",
    },
    {
        "id": "vintage",
        "name": "Vintage",
        "note": "Sepia, dusty, analog",
        "description": "A dusty analog grade with softened colour, lifted blacks and a fine layer of grain.",
        "cues": "retro, sepia, analog, 1970s, Polaroid, archival, old, dusty, Super 8",
    },
    {
        "id": "soft",
        "name": "Soft",
        "note": "Gentle, open, unhurried",
        "description": "Low contrast and diffused highlight - a photograph spoken at a lower volume.",
        "cues": "gentle, quiet, tender, calm, minimal, muted, peaceful, unhurried, linen",
    },
]

TREATMENT_IDS = {treatment["id"] for treatment in TREATMENTS}
TREATMENT_NAMES = {treatment["id"]: treatment["name"] for treatment in TREATMENTS}


def load_dotenv(path: Path) -> None:
    """Load a small .env file without overriding real environment variables."""
    if not path.is_file():
        return

    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError:
        return

    for raw_line in lines:
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        if "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if not key or key in os.environ:
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        os.environ[key] = value


load_dotenv(ENV_FILE)


def gateway_token() -> tuple[str, str]:
    """Return (token, auth type). Values stay server-side."""
    api_key = os.environ.get("AI_GATEWAY_API_KEY", "").strip()
    if api_key:
        return api_key, "api-key"

    oidc_token = os.environ.get("VERCEL_OIDC_TOKEN", "").strip()
    if oidc_token:
        return oidc_token, "oidc"

    return "", "none"


def configuration() -> dict:
    token, auth_type = gateway_token()
    missing = []
    if not token:
        missing.append("AI_GATEWAY_API_KEY")

    return {
        "configured": bool(token),
        "provider": "vercel-ai-gateway",
        "model": MODEL_ID,
        "auth": auth_type,
        "missing": missing,
    }


def build_jev_payload(description: str) -> dict:
    choices = [
        {
            "value": treatment["id"],
            "description": (
                f"{treatment['name']} - {treatment['description']} "
                f"Visual cues: {treatment['cues']}."
            ),
        }
        for treatment in TREATMENTS
    ]

    return {
        "model": MODEL_ID,
        "input": (
            "A user wants to transform the emotional atmosphere of a photograph. "
            f'Their desired feeling is: "{description}". '
            "Choose the treatment whose visual character and emotional register best match that feeling."
        ),
        "questions": [
            {
                "type": "choice",
                "name": "treatment",
                "instructions": (
                    "Select exactly one predefined photo-editing treatment. "
                    "Judge the emotional mood, light, colour temperature, era and softness of the desired feeling. "
                    "Do not choose based on literal objects alone."
                ),
                "choices": choices,
            }
        ],
        "providerOptions": {
            "gateway": {
                "zeroDataRetention": True,
            }
        },
    }


def call_gateway(description: str) -> dict:
    token, _auth_type = gateway_token()
    if not token:
        return {
            "status": HTTPStatus.SERVICE_UNAVAILABLE,
            "error": "JEV_NOT_CONFIGURED",
            "message": (
                "Jev is not configured on this server. Add AI_GATEWAY_API_KEY to .env "
                "and restart the local server. You can still apply treatments manually."
            ),
            "retryable": False,
        }

    body = json.dumps(build_jev_payload(description), ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(
        GATEWAY_URL,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "ESSENCE-Local/1.0",
        },
    )

    try:
        timeout = int(os.environ.get("JEV_TIMEOUT_SECONDS", str(DEFAULT_TIMEOUT_SECONDS)))
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read(MAX_UPSTREAM_BYTES + 1)
            if len(raw) > MAX_UPSTREAM_BYTES:
                return {
                    "status": HTTPStatus.BAD_GATEWAY,
                    "error": "JEV_RESPONSE_TOO_LARGE",
                    "message": "Jev returned an unexpectedly large response.",
                    "retryable": True,
                }
            try:
                payload = json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                return {
                    "status": HTTPStatus.BAD_GATEWAY,
                    "error": "JEV_INVALID_RESPONSE",
                    "message": "Jev returned a response that was not valid JSON. No edits were applied.",
                    "retryable": True,
                }
            return validate_jev_response(payload)

    except urllib.error.HTTPError as error:
        _log_upstream_error(error)
        if error.code in {401, 403}:
            return {
                "status": HTTPStatus.BAD_GATEWAY,
                "error": "JEV_AUTH_FAILED",
                "message": (
                    "Jev rejected the Gateway credentials. Check AI_GATEWAY_API_KEY "
                    "in the server environment, then retry."
                ),
                "retryable": True,
            }
        if error.code == 429:
            return {
                "status": HTTPStatus.TOO_MANY_REQUESTS,
                "error": "JEV_RATE_LIMITED",
                "message": "Jev is temporarily rate-limited. Wait a moment, then retry.",
                "retryable": True,
            }
        return {
            "status": HTTPStatus.BAD_GATEWAY,
            "error": "JEV_UPSTREAM_ERROR",
            "message": "The Vercel AI Gateway could not complete the interpretation. No edits were applied.",
            "retryable": True,
        }

    except (socket.timeout, TimeoutError):
        return {
            "status": HTTPStatus.GATEWAY_TIMEOUT,
            "error": "JEV_TIMEOUT",
            "message": "Jev took too long to respond. Check your connection, then retry.",
            "retryable": True,
        }

    except urllib.error.URLError as error:
        reason = str(getattr(error, "reason", error))
        print(f"[essence] Jev network error: {reason}", file=sys.stderr)
        return {
            "status": HTTPStatus.BAD_GATEWAY,
            "error": "JEV_NETWORK_ERROR",
            "message": "Could not reach the Vercel AI Gateway. Check your connection, then retry.",
            "retryable": True,
        }

    except Exception as error:  # Defensive boundary around the upstream call.
        print(f"[essence] Unexpected Jev error: {type(error).__name__}", file=sys.stderr)
        return {
            "status": HTTPStatus.INTERNAL_SERVER_ERROR,
            "error": "JEV_INTERNAL_ERROR",
            "message": "The interpretation request failed unexpectedly. No edits were applied.",
            "retryable": True,
        }


def validate_jev_response(payload: object) -> dict:
    """Validate Jev's typed choice answer before it can reach the canvas."""
    if not isinstance(payload, dict):
        return invalid_response("Jev returned an unexpected response shape.")

    answers = payload.get("answers")
    if not isinstance(answers, list):
        return invalid_response("Jev did not return an answers array.")

    answer = next(
        (
            item
            for item in answers
            if isinstance(item, dict) and item.get("name") == "treatment"
        ),
        None,
    )
    if answer is None:
        return invalid_response("Jev did not answer the treatment question.")

    if answer.get("type") == "refusal":
        return {
            "status": HTTPStatus.UNPROCESSABLE_ENTITY,
            "error": "JEV_REFUSED",
            "message": "Jev declined to answer that description. Try rephrasing the feeling.",
            "retryable": True,
        }

    if answer.get("type") != "choice":
        return invalid_response("Jev returned the wrong answer type for the treatment question.")

    choice = answer.get("choice")
    if not isinstance(choice, str) or choice not in TREATMENT_IDS:
        return invalid_response("Jev selected a treatment that is not in the predefined set.")

    confidence = answer.get("confidence")
    if confidence is not None:
        if isinstance(confidence, bool) or not isinstance(confidence, (int, float)):
            return invalid_response("Jev returned an invalid confidence value.")
        if not 0 <= float(confidence) <= 1:
            return invalid_response("Jev returned a confidence outside the 0-1 range.")

    probabilities = answer.get("probabilities")
    normalized_probabilities = {}
    selected_probability = None

    if probabilities is not None:
        if not isinstance(probabilities, list):
            return invalid_response("Jev returned an invalid probability distribution.")

        for entry in probabilities:
            if not isinstance(entry, dict):
                return invalid_response("Jev returned an invalid probability entry.")
            value = entry.get("value")
            probability = entry.get("probability")
            if not isinstance(value, str) or value not in TREATMENT_IDS:
                return invalid_response("Jev returned a probability for an unknown treatment.")
            if value in normalized_probabilities:
                return invalid_response("Jev returned a duplicate treatment probability.")
            if isinstance(probability, bool) or not isinstance(probability, (int, float)):
                return invalid_response("Jev returned a non-numeric probability.")
            probability = float(probability)
            if not 0 <= probability <= 1:
                return invalid_response("Jev returned a probability outside the 0-1 range.")
            normalized_probabilities[value] = probability

        if choice not in normalized_probabilities:
            return invalid_response("Jev's probability distribution omitted the selected treatment.")

        if len(normalized_probabilities) != len(TREATMENT_IDS):
            return invalid_response("Jev's probability distribution did not include all treatments.")

        total = sum(normalized_probabilities.values())
        if abs(total - 1.0) > 0.05:
            return invalid_response("Jev's probability distribution did not sum to one.")

        selected_probability = normalized_probabilities[choice]

    provider_metadata = payload.get("provider_metadata")
    generation_id = None
    if isinstance(provider_metadata, dict):
        gateway = provider_metadata.get("gateway")
        if isinstance(gateway, dict):
            generation_id = gateway.get("generationId")

    return {
        "status": HTTPStatus.OK,
        "treatment": choice,
        "treatmentName": TREATMENT_NAMES[choice],
        "confidence": round(float(confidence), 4) if confidence is not None else None,
        "selectedProbability": (
            round(selected_probability, 4) if selected_probability is not None else None
        ),
        "probabilities": normalized_probabilities,
        "model": payload.get("model") if isinstance(payload.get("model"), str) else MODEL_ID,
        "generationId": generation_id if isinstance(generation_id, str) else None,
        "usage": payload.get("usage") if isinstance(payload.get("usage"), dict) else None,
    }


def invalid_response(message: str) -> dict:
    return {
        "status": HTTPStatus.UNPROCESSABLE_ENTITY,
        "error": "JEV_INVALID_RESPONSE",
        "message": f"{message} No edits were applied.",
        "retryable": True,
    }


def _log_upstream_error(error: urllib.error.HTTPError) -> None:
    """Log a limited, non-secret diagnostic for local debugging."""
    detail = ""
    try:
        raw = error.read(4096).decode("utf-8", "replace")
        payload = json.loads(raw)
        if isinstance(payload, dict):
            upstream = payload.get("error")
            if isinstance(upstream, dict):
                detail = str(upstream.get("message") or upstream.get("code") or "")
            elif isinstance(upstream, str):
                detail = upstream
    except Exception:
        pass

    detail = " ".join(detail.split())[:300]
    print(
        f"[essence] Jev Gateway HTTP {error.code}" + (f": {detail}" if detail else ""),
        file=sys.stderr,
    )


class EssenceHandler(SimpleHTTPRequestHandler):
    server_version = "EssenceLocal/1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        path = urlsplit(self.path).path
        if path.rstrip("/") == "/api/health":
            self.send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "jev": configuration(),
                },
            )
            return

        if path.startswith("/api/"):
            self.send_json(
                HTTPStatus.NOT_FOUND,
                {"error": "NOT_FOUND", "message": "Unknown API endpoint."},
            )
            return

        if not self.is_allowed_static(path):
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        if path in {"", "/"}:
            self.path = "/index.html"
        super().do_GET()

    def do_HEAD(self) -> None:
        path = urlsplit(self.path).path
        if path.startswith("/api/"):
            self.send_error(HTTPStatus.METHOD_NOT_ALLOWED)
            return
        if not self.is_allowed_static(path):
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        if path in {"", "/"}:
            self.path = "/index.html"
        super().do_HEAD()

    def do_POST(self) -> None:
        path = urlsplit(self.path).path.rstrip("/")
        if path != "/api/interpret":
            self.send_json(
                HTTPStatus.NOT_FOUND,
                {"error": "NOT_FOUND", "message": "Unknown API endpoint."},
            )
            return

        content_type = self.headers.get("Content-Type", "")
        if "application/json" not in content_type.lower():
            self.send_json(
                HTTPStatus.UNSUPPORTED_MEDIA_TYPE,
                {
                    "error": "INVALID_CONTENT_TYPE",
                    "message": "Send the feeling as application/json.",
                    "retryable": False,
                },
            )
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0

        if length <= 0:
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "error": "EMPTY_REQUEST",
                    "message": "A desired feeling is required.",
                    "retryable": False,
                },
            )
            return

        if length > MAX_REQUEST_BYTES:
            self.send_json(
                HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                {
                    "error": "REQUEST_TOO_LARGE",
                    "message": "That request is too large.",
                    "retryable": False,
                },
            )
            return

        try:
            raw = self.rfile.read(length)
            body = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "error": "INVALID_JSON",
                    "message": "The interpretation request was not valid JSON.",
                    "retryable": False,
                },
            )
            return

        if not isinstance(body, dict):
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "error": "INVALID_REQUEST",
                    "message": "The interpretation request must be a JSON object.",
                    "retryable": False,
                },
            )
            return

        description = body.get("description")
        if not isinstance(description, str) or not description.strip():
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "error": "INVALID_FEELING",
                    "message": "Describe the desired feeling before transforming.",
                    "retryable": False,
                },
            )
            return

        description = " ".join(description.split())
        if len(description) > MAX_DESCRIPTION_LENGTH:
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "error": "FEELING_TOO_LONG",
                    "message": f"Keep the feeling under {MAX_DESCRIPTION_LENGTH} characters.",
                    "retryable": False,
                },
            )
            return

        result = call_gateway(description)
        status = result.pop("status", HTTPStatus.OK)
        self.send_json(status, result)

    def is_allowed_static(self, path: str) -> bool:
        """Expose only the studio's public front-end files, never .env or server code."""
        relative = path.lstrip("/")
        if relative in {"", "index.html", "styles.css"}:
            return True
        if relative.startswith("js/") and relative.endswith(".js") and ".." not in relative:
            return True
        if relative.startswith("assets/") and ".." not in relative:
            return relative.lower().endswith(
                (".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg")
            )
        return False

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=()",
        )
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:
        print(f"[essence] {self.address_string()} - {format % args}", file=sys.stderr)


def main() -> int:
    port = int(os.environ.get("PORT", "4173"))
    host = "127.0.0.1"

    config = configuration()
    print()
    print("  ESSENCE — local studio")
    print(f"  http://{host}:{port}")
    print()
    print(f"  Jev model: {MODEL_ID}")
    print("  Gateway:   Vercel AI Gateway (/v1/decisions)")
    if config["configured"]:
        print(f"  Credential: configured ({config['auth']})")
    else:
        print("  Credential: missing — set AI_GATEWAY_API_KEY in .env")
        print("              Manual treatments remain available.")
    print()
    print("  Ctrl+C to stop.")
    print()

    try:
        server = ThreadingHTTPServer((host, port), EssenceHandler)
        server.daemon_threads = True
        server.serve_forever()
    except OSError as error:
        print(f"[essence] Could not start on {host}:{port}: {error}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\n[essence] Stopped.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
