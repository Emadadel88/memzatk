from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote
import json

ROOT = Path(__file__).resolve().parent
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".m4v", ".ogv"}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/videos":
            folder = ROOT / "videos"
            files = []
            if folder.is_dir():
                for path in sorted(folder.iterdir(), key=lambda item: item.name.casefold()):
                    if path.is_file() and path.suffix.lower() in VIDEO_EXTENSIONS:
                        files.append({"name": path.name, "url": "/videos/" + quote(path.name)})
            body = json.dumps(files, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()


if __name__ == "__main__":
    address = ("127.0.0.1", 8000)
    print("Memzatak is ready at http://127.0.0.1:8000")
    print("Press Ctrl+C to stop the local preview.")
    try:
        ThreadingHTTPServer(address, Handler).serve_forever()
    except KeyboardInterrupt:
        print("\nLocal preview stopped.")
