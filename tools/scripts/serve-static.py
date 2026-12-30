#!/usr/bin/env python3
"""Static server with Next-export resolution parity (no deps).

Resolves extensionless paths exactly like Cloudflare Workers Static Assets
(html_handling: auto-trailing-slash) so Playwright/local smoke tests see the
same behavior as production:
  1. exact file            → serve it
  2. path + ".html"        → serve it (200, no redirect)
  3. path + "/index.html"  → serve it
  4. 404.html              → 404 response
"""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "out")
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 4173


def resolve(path: str) -> tuple[str, int] | None:
    clean = path.split("?", 1)[0].split("#", 1)[0].lstrip("/")
    fs = os.path.normpath(os.path.join(ROOT, clean))
    if not fs.startswith(ROOT):
        return None
    if os.path.isfile(fs):
        return fs, 200
    if os.path.isfile(fs + ".html"):
        return fs + ".html", 200
    if os.path.isfile(os.path.join(fs, "index.html")):
        return os.path.join(fs, "index.html"), 200
    fallback = os.path.join(ROOT, "404.html")
    if os.path.isfile(fallback):
        return fallback, 404
    return None


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):  # noqa: N802
        hit = resolve(self.path)
        if hit is None:
            self.send_error(404)
            return
        fpath, status = hit
        try:
            with open(fpath, "rb") as f:
                body = f.read()
        except OSError:
            self.send_error(404)
            return
        ctype = (
            "text/html; charset=utf-8"
            if fpath.endswith(".html")
            else "application/json; charset=utf-8"
            if fpath.endswith(".json")
            else "image/svg+xml"
            if fpath.endswith(".svg")
            else self.guess_type(fpath)
        )
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):  # quieter CI logs
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
