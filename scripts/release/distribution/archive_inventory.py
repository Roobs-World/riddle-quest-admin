"""Inspect/extract an already hash-verified archive into a private export staging directory."""
import hashlib
import json
import pathlib
import re
import stat
import sys
import zipfile

archive, output = sys.argv[1:3]
root = pathlib.Path(output)
seen = set()
rows = []
total = 0
with zipfile.ZipFile(archive) as source:
    for item in source.infolist():
        name = item.filename.rstrip("/")
        path = pathlib.PurePosixPath(name)
        parts = path.parts
        if not name or path.as_posix() != name or name.startswith("/") or "\\" in name or ":" in name or any(part in (".", "..") for part in parts):
            raise ValueError("Unsafe archive path")
        if any(part.startswith(".") or part.lower() in ("node_modules", "private", "credentials") for part in parts):
            raise ValueError("Private/dependency path in archive: " + name)
        if re.search(r"config\.private|admin-sdk|service.account|\.(?:pem|key|jks|keystore)$", name, re.I):
            raise ValueError("Sensitive file in archive: " + name)
        if stat.S_ISLNK(item.external_attr >> 16) or item.flag_bits & 1:
            raise ValueError("Symlink/encrypted archive entry")
        if item.is_dir():
            continue
        if name.casefold() in seen:
            raise ValueError("Duplicate archive path")
        seen.add(name.casefold())
        total += item.file_size
        if item.file_size > 256 * 1024 * 1024 or total > 1024 * 1024 * 1024 or len(seen) > 20000:
            raise ValueError("Archive export size limit exceeded")
        data = source.read(item)
        if b"-----BEGIN PRIVATE KEY-----" in data or b"-----BEGIN RSA PRIVATE KEY-----" in data or b'"private_key":' in data:
            raise ValueError("Private credential material in archive")
        target = root.joinpath(*parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        rows.append({"file": name, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
print(json.dumps({"files": sorted(rows, key=lambda row: row["file"]), "bytes": total}))
