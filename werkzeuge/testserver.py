#!/usr/bin/env python3
"""Lokaler Testserver: liefert die App aus und spielt unter /api die GitHub-Contents-API nach,
mit einem Ordner als Daten-Repository. Aufruf: python3 werkzeuge/testserver.py ORDNER [PORT]"""
import base64, hashlib, http.server, json, pathlib, sys
APP = pathlib.Path(__file__).resolve().parent.parent
DATEN = pathlib.Path(sys.argv[1]).resolve()
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8765
sha = lambda b: hashlib.sha1(b).hexdigest()

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(APP), **k)
    def _api(self):
        if not self.path.startswith('/api/repos/'): return None
        teile = self.path.split('?')[0].split('/contents/', 1)
        if self.headers.get('Authorization') != 'Bearer testschluessel123': return self._json(401, {'message': 'Bad credentials'})
        return DATEN / teile[1]
    def _json(self, code, obj):
        b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if not self.path.startswith('/api/'): return super().do_GET()
        p = self._api()
        if p is None: return
        if not p.exists(): return self._json(404, {'message': 'Not Found'})
        b = p.read_bytes(); self._json(200, {'sha': sha(b), 'content': base64.b64encode(b).decode()})
    def do_PUT(self):
        p = self._api()
        if p is None: return
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        alt = p.read_bytes() if p.exists() else b''
        if p.exists() and body.get('sha') != sha(alt): return self._json(409, {'message': 'conflict'})
        neu = base64.b64decode(body['content']); p.write_bytes(neu)
        print('COMMIT:', body.get('message'))
        self._json(200, {'content': {'sha': sha(neu)}})
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
