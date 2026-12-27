"""Create a private, read-only migration inventory from a legacy backend database."""
import argparse
import json
import os
from pathlib import Path
import sqlite3

def inventory(path):
    db = sqlite3.connect(path.resolve().as_uri() + '?mode=ro', uri=True)
    db.row_factory = sqlite3.Row
    try:
        db.execute('PRAGMA query_only=ON')
        db.execute('BEGIN')
        folders = {}
        for row in db.execute("SELECT screenshot_id, name FROM collection_items JOIN collections ON collection_id=collections.id WHERE type='user'"):
            folders.setdefault(row['screenshot_id'], []).append(row['name'])
        for row in db.execute('''SELECT s.id, filename, size_bytes, s.created_at, c.name AS category,
                               is_favorite, is_archived FROM screenshots s
                               LEFT JOIN categories c ON c.id=s.category_id ORDER BY s.created_at DESC'''):
            yield {**dict(row), 'folders': folders.get(row['id'], [])}
    finally:
        db.close()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    records = list(inventory(args.database))
    with os.fdopen(os.open(args.destination, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), 'w') as output:
        json.dump(records, output, indent=2, ensure_ascii=False)
