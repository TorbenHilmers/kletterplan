#!/usr/bin/env python3
"""Setzt die Cache-Kennung in sw.js aus dem Inhalt aller App-Dateien. Vor jedem Commit ausführen."""
import hashlib, pathlib, re
wurzel = pathlib.Path(__file__).resolve().parent.parent
sw = wurzel / 'sw.js'
text = sw.read_text(encoding='utf-8')
dateien = re.search(r"const DATEIEN = \[(.*?)\];", text, re.S).group(1)
h = hashlib.sha256()
for name in re.findall(r"'([^']+)'", dateien):
    p = wurzel / ('index.html' if name == './' else name)
    h.update(p.read_bytes())
neu = re.sub(r"const CACHE = 'kletterplan-[0-9a-f]*';", f"const CACHE = 'kletterplan-{h.hexdigest()[:10]}';", text)
sw.write_text(neu, encoding='utf-8')
print(re.search(r"const CACHE = '([^']+)'", neu).group(1))
