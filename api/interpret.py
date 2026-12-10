import json
from http.server import BaseHTTPRequestHandler

from server import MAX_REQUEST_BYTES, handle_interpret_request


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0

        raw = self.rfile.read(length) if 0 < length <= MAX_REQUEST_BYTES else b""
        status, payload = handle_interpret_request(
            self.headers.get("Content-Type", ""),
            length,
            raw,
        )
        self.send_json(status, payload)

    def do_GET(self):
        self.send_error(405, "Method not allowed")

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)
