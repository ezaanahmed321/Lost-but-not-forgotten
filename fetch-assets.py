#!/usr/bin/env python3
"""Download the optional art and data the game can use. Standard library only.

Run from the repository root:   python3 tools/fetch-assets.py
A file that fails to download is skipped; the game keeps its built-in graphics.
"""
import json, os, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SSS = 'https://www.solarsystemscope.com/textures/download/'
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'

FILES = {
    'assets/textures/%s.jpg' % n: SSS + n + '.jpg'
    for n in ('2k_mercury', '2k_venus_atmosphere', '2k_mars', '2k_jupiter',
              '2k_saturn', '2k_uranus', '2k_neptune', '2k_moon')
}
FILES['assets/data/ne_110m_admin_0_countries.geojson'] = NE + 'ne_110m_admin_0_countries.geojson'


def valid(path, data):
    if path.endswith('.jpg'):
        return data[:3] == b'\xff\xd8\xff' and len(data) > 2000
    if path.endswith('.geojson'):
        try:
            return bool(json.loads(data.decode('utf-8')).get('features'))
        except Exception:
            return False
    return len(data) > 0


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (lbnf asset fetcher)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def main():
    failed = []
    for path, url in FILES.items():
        full = os.path.join(ROOT, path)
        if os.path.isfile(full) and valid(path, open(full, 'rb').read()):
            print('have    ', path)
            continue
        for attempt in (1, 2, 3):
            try:
                data = fetch(url)
                if not valid(path, data):
                    raise ValueError('server did not return the expected file type')
                os.makedirs(os.path.dirname(full), exist_ok=True)
                with open(full, 'wb') as f:
                    f.write(data)
                print('fetched ', path, '(%d KB)' % (len(data) // 1024))
                break
            except Exception as e:
                if attempt == 3:
                    failed.append(path)
                    print('FAILED  ', path, '-', e, '\n         ', url)
                else:
                    time.sleep(2 * attempt)
    present = [p for p in FILES if os.path.isfile(os.path.join(ROOT, p))]
    with open(os.path.join(ROOT, 'assets', 'manifest.json'), 'w') as f:
        json.dump({'files': present}, f, indent=1)
    print('\n%d of %d files available.' % (len(present), len(FILES)))
    # Fail the run only when nothing at all could be fetched.
    return 1 if failed and not present else 0


if __name__ == '__main__':
    sys.exit(main())
