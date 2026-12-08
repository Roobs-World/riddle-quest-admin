# Jest release dependency gate — 8 December 2026

The Classic startup recovery release stopped before build/upload because the
existing production gate found newly reported high/critical dependency advisories.
The gate remains unchanged.

Pinned workspace overrides update `cross-spawn` to 7.1.2,
`websocket-driver` to 0.8.3 and `tar` to 8.1.4. The Functions npm manifest and
deployment lock also retain the cross-spawn and WebSocket fixes. No backend is
deployed as part of this client release.

Tar 8 removes its Node stream extraction API. Firebase Tools already uses its
supported file-based creation API. Node-gyp 13.1.0 still passes the extractor as
a writable stream, so a narrow pnpm patch downloads into an exclusive file in
its existing temporary directory, preserving the complete SHA256 pipeline,
then awaits file-based extraction with the same filters and options. The file
is removed on success; the existing finally block removes the directory after
failure. This avoids truncating checksums at the archive's logical end. The
patch and tar override apply together only to the pnpm tool graph; the npm
deployment graph does not receive an incompatible unpatched node-gyp override.

Remove this compatibility patch when node-gyp supports Tar 8 upstream. No
minimum-release-age exclusion, advisory suppression or platform removal was
added. Lower-severity existing advisories remain below the release gate's
configured high threshold.

Both production-only and full `pnpm audit --audit-level high` checks passed,
with zero high or critical findings. The patched file passed Node's syntax
check. Unit tests and browser harnesses were not run. The canonical release
gate records the remaining build/type/artifact checks with the release evidence.
