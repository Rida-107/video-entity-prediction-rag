# avatar_assistant/run.py
import subprocess, sys, time, webbrowser, os, threading
from http.server import HTTPServer, SimpleHTTPRequestHandler

def serve_static(port=8080):
    static_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
    os.chdir(static_dir)
    server = HTTPServer(("localhost", port), SimpleHTTPRequestHandler)
    print(f"[WEB] Static server on http://localhost:{port}")
    server.serve_forever()

def main():
    print("[START] Starting AI Avatar Assistant with Lip-Sync...\n")

    # 1) Start the WebSocket AI backend
    backend = subprocess.Popen(
        [sys.executable, "assistant_server.py"],
        cwd=os.path.dirname(os.path.abspath(__file__))
    )
    time.sleep(2)

    # 2) Serve static files in a daemon thread
    t = threading.Thread(target=serve_static, args=(8080,), daemon=True)
    t.start()
    time.sleep(1)

    # 3) Open browser
    webbrowser.open("http://localhost:8080/index.html")
    print("\n[OK] System running. Press Ctrl+C to stop.\n")

    try:
        backend.wait()
    except KeyboardInterrupt:
        print("\n[STOP] Shutting down...")
        backend.terminate()

if __name__ == "__main__":
    main()