#!/usr/bin/env python3
"""Static preview server with HTTP Range (206) support for Layout Compaction Studio."""
import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class RangeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            return super().send_head()
        rng = self.headers.get("Range")
        if not rng:
            return super().send_head()
        m = re.match(r"bytes=(\d*)-(\d*)", rng)
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        start = int(m.group(1)) if m.group(1) else 0
        end = int(m.group(2)) if m.group(2) else size - 1
        end = min(end, size - 1)
        if start > end or start >= size:
            self.send_error(416, "Requested Range Not Satisfiable")
            return None
        f = open(path, "rb")
        f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        self._range_remaining = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        rem = getattr(self, "_range_remaining", None)
        if rem is None:
            return super().copyfile(source, outputfile)
        buf = 64 * 1024
        while rem > 0:
            chunk = source.read(min(buf, rem))
            if not chunk:
                break
            outputfile.write(chunk)
            rem -= len(chunk)
        self._range_remaining = None


if __name__ == "__main__":
    start_port = int(sys.argv[1]) if len(sys.argv) > 1 else 8810
    httpd = None
    for cand in list(range(start_port, start_port + 20)) + [0]:
        try:
            httpd = ThreadingHTTPServer(("127.0.0.1", cand), RangeHandler)
            break
        except OSError as exc:
            if getattr(exc, "winerror", None) in (10013, 10048) or exc.errno in (13, 48, 98):
                continue
            raise
    port = httpd.server_address[1]
    if port != start_port:
        print(f"Port {start_port} is busy or reserved by Windows; switched to {port}.")
    print(f"Serving Layout Compaction Studio at http://127.0.0.1:{port}/index.html")
    httpd.serve_forever()
