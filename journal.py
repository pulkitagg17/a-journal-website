#!/usr/bin/env python3
"""My Journal: opens the site in site/ and keeps every entry as a text file on this Mac.

Entries go to Documents/My Journal, one file per date, for example
    Documents/My Journal/2026/03 March/2026-03-14.md
They are kept outside this project on purpose, so they are never committed with the code.
Only this Mac can reach the journal. Needs nothing but Python 3.
"""
import argparse, calendar, datetime, functools, hashlib, json, os, re, sys, threading, urllib.request, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
FILE = re.compile(r'\d{4}-\d\d-\d\d\.md')
LIMIT = 5_000_000
lock = threading.Lock()


def path_for(root, day):
    return root / str(day.year) / f'{day.month:02} {calendar.month_name[day.month]}' / f'{day}.md'


def rev_of(data):
    return hashlib.sha256(data).hexdigest()[:16]


def pack(day, entry):
    head = [f'date: {day}']
    if entry['name']:
        head.append('name: ' + entry['name'])
    if entry['art'] is not None:
        head.append(f'picture: {entry["art"] + 1}')
    return ('---\n' + '\n'.join(head) + '\n---\n' + entry['body'] + '\n').encode()


def unpack(data):
    """Read a file back, including one you changed by hand in a text editor."""
    text = data.decode('utf-8-sig').replace('\r\n', '\n')
    entry = {'name': '', 'body': text, 'art': None}
    found = re.match(r'---\n(.*?\n)?---(?:\n|$)', text, re.S)
    if found:
        entry['body'] = text[found.end():]
        for line in (found[1] or '').splitlines():
            key, _, value = line.partition(':')
            value = value.strip()
            if key == 'name':
                entry['name'] = value
            elif key == 'picture' and value.isdecimal() and int(value) > 0:
                entry['art'] = int(value) - 1
    if entry['body'].endswith('\n'):
        entry['body'] = entry['body'][:-1]
    return entry


def read_year(root, year):
    out = {}
    for file in sorted((root / f'{year:04}').glob('*/*.md')):
        if not FILE.fullmatch(file.name):
            continue
        try:
            data = file.read_bytes()
            out[file.stem] = {**unpack(data), 'rev': rev_of(data)}
        except (OSError, UnicodeDecodeError):
            out[file.stem] = {'unreadable': True}
    return out


def write_entry(root, day, entry, base):
    file = path_for(root, day)
    old = file.read_bytes() if file.exists() else None
    empty = not entry['name'] and not entry['body'] and entry['art'] is None
    new = None if empty else pack(day, entry)
    if old == new:
        return new and rev_of(new)
    # The file changed since this page last saw it (another browser, or by hand): keep that version too.
    if old is not None and rev_of(old) != base:
        n = 1
        while (spare := file.with_name(f'{day} other copy{"" if n == 1 else f" {n}"}.md')).exists():
            n += 1
        spare.write_bytes(old)
    if new is None:
        file.unlink()
        return None
    file.parent.mkdir(parents=True, exist_ok=True)
    part = file.with_name(f'.{day}.part')
    with open(part, 'wb') as f:   # written whole, then swapped in, so a power cut never leaves half an entry
        f.write(new)
        f.flush()
        os.fsync(f.fileno())
    os.replace(part, file)
    return rev_of(new)


class Handler(SimpleHTTPRequestHandler):
    root = None

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def answer(self, code, value):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    def ours(self):
        """Other websites must not be able to read or change the journal through the browser."""
        port = self.server.server_address[1]
        hosts = {f'localhost:{port}', f'127.0.0.1:{port}'}
        origin = self.headers.get('Origin')
        return self.headers.get('Host') in hosts and (origin is None or origin in {'http://' + h for h in hosts})

    def do_GET(self):
        path = self.path.split('?')[0]
        if not path.startswith('/api/'):
            return super().do_GET()
        if not self.ours():
            return self.answer(403, {'error': 'not allowed'})
        if path == '/api/hello':
            return self.answer(200, {'journal': True})
        found = re.fullmatch(r'/api/entries/(\d{4})', path)
        if not found:
            return self.answer(404, {'error': 'not found'})
        with lock:
            entries = read_year(self.root, int(found[1]))
        self.answer(200, {'journal': True, 'entries': entries})

    def do_PUT(self):
        try:
            size = int(self.headers.get('Content-Length') or 0)
            if not self.ours() or self.headers.get('Content-Type') != 'application/json':
                self.close_connection = True
                return self.answer(403, {'error': 'not allowed'})
            if not 0 < size <= LIMIT:
                self.close_connection = True
                return self.answer(413, {'error': 'too large'})
            found = re.fullmatch(r'/api/entries/(\d{4}-\d\d-\d\d)', self.path)
            day = datetime.date.fromisoformat(found[1])
            sent = json.loads(self.rfile.read(size))
            name, body, art = sent.get('name') or '', sent.get('body') or '', sent.get('art')
            if not isinstance(name, str) or not isinstance(body, str) or not (art is None or type(art) is int and 0 <= art < 1000):
                raise ValueError
            entry = {'name': ' '.join(name.split()), 'body': body.replace('\r\n', '\n'), 'art': art}
        except (TypeError, ValueError, AttributeError):
            return self.answer(400, {'error': 'not an entry'})
        try:
            with lock:
                rev = write_entry(self.root, day, entry, sent.get('base'))
        except OSError as problem:
            print(f'Could not save {day}: {problem.strerror}', file=sys.stderr, flush=True)
            return self.answer(500, {'error': 'could not save'})
        self.answer(200, {'rev': rev})


def already_open(url):
    try:
        with urllib.request.urlopen(url + 'api/hello', timeout=2) as r:
            return json.load(r).get('journal') is True
    except (OSError, ValueError):
        return False


def main():
    ask = argparse.ArgumentParser(description='Open My Journal.')
    ask.add_argument('--port', type=int, default=4173)
    ask.add_argument('--entries', type=Path, default=Path.home() / 'Documents' / 'My Journal')
    ask.add_argument('--no-open', action='store_true', help='do not open the browser')
    opts = ask.parse_args()
    url = f'http://localhost:{opts.port}/'
    if already_open(url):
        print('My Journal is already running.')
        if not opts.no_open:
            webbrowser.open(url)
        return
    Handler.root = opts.entries.expanduser().resolve()
    try:
        server = ThreadingHTTPServer(('127.0.0.1', opts.port), functools.partial(Handler, directory=str(HERE / 'site')))
    except OSError:
        sys.exit(f'Something else on this Mac is using port {opts.port}. Close it and try again.')
    print(f'\n  My Journal is open at {url}\n  Your entries are saved in {Handler.root}\n\n  Keep this window open while you write. Close it to stop the journal.\n', flush=True)
    if not opts.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
