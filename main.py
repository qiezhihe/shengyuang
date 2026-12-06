"""PyCharm: Run main.py. For phone preview use --lan on trusted Wi-Fi."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
import subprocess


def desktop():
    root = Path(__file__).resolve().parent
    subprocess.run(["powershell.exe", "-NoProfile", "-STA", "-ExecutionPolicy", "Bypass",
                    "-File", str(root / "desktop.ps1"), str(root)], check=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lan", action="store_true", help="Allow phones on the same Wi-Fi to connect")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not args.lan and not args.no_browser:
        desktop()
        return
    handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parent)
    with ThreadingHTTPServer(("0.0.0.0" if args.lan else "127.0.0.1", args.port), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(url, flush=True)
        if args.lan:
            print("Wi-Fi:", [f"http://{ip}:{server.server_port}/" for ip in socket.gethostbyname_ex(socket.gethostname())[2] if not ip.startswith("127.")], flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
