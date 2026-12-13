# Local server for the retarget page: serves the repo root and accepts PUT /assets/anim/<name>.json
# Usage (from the repo root): py tools/retarget/serve.py 8482
import http.server, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

DL = os.path.join(os.path.expanduser('~'), 'Downloads')

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'PUT, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
    def do_OPTIONS(self):
        self.send_response(204); self.cors(); self.end_headers()
    def do_PUT(self):
        # /assets/anim/<name>.json (retarget output) or /dl/<file> (an audio file saved to ~/Downloads, no browser prompt)
        m = re.fullmatch(r'/assets/anim/([a-z0-9_]+)\.json', self.path)
        d = re.fullmatch(r'/dl/([\w\-.]+\.(wav|ogg|flac|aif|aiff|mp3))', self.path)
        if m: out = os.path.join(ROOT, 'assets', 'anim', m.group(1) + '.json')
        elif d: out = os.path.join(DL, d.group(1))
        else: self.send_error(403); return
        data = self.rfile.read(int(self.headers['Content-Length']))
        with open(out, 'wb') as f: f.write(data)
        self.send_response(204); self.cors(); self.end_headers()

http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8482), H).serve_forever()
