# API Notes

Backend API reference for the Next.js Backblaze B2 file server (`b2-file-server`).

---

## Authentication, Tokens, and Keys

### Token Signing and Verification (`lib/auth.js`)
Tokens use HMAC-SHA256 via Web Crypto (`crypto.subtle`) keyed with `process.env.SESSION_SECRET`.

- **Format**: `<payload_b64url>.<signature_b64url>`
  - `payload_b64url`: URL-safe base64 (no `=` padding, `+` -> `-`, `/` -> `_`) of UTF-8 JSON `{ ...obj, exp: Date.now() + ttlSec * 1000 }`.
  - `signature_b64url`: URL-safe base64 of the HMAC-SHA256 signature over the ASCII string `payload_b64url`.
- **`sign(obj, ttlSec)`**: Signs `obj` with an expiration timestamp `exp` (`Date.now() + ttlSec * 1000`) and returns `p + '.' + s`.
- **`verify(t)`**: Splits `t` on `.`, verifies the HMAC signature against `p`, decodes the JSON payload `o`, and returns `o` if `o.exp > Date.now()`, otherwise `null` (also returns `null` on any parse/crypto error).

### Session Cookie, Bearer Auth, and `authed()` (`lib/session.js`, `app/api/login/route.js`)
- **Cookie name**: `s`
- **Cookie attributes**: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800` (7 days, `7 * 86400` seconds).
- **Bearer header**: Every protected route (`/api/me`, `/api/list?space=private`, `/api/manage`, `/api/upload-url`, and `/f/private/...`) accepts the session token via `Authorization: Bearer <token>` in addition to the `s` cookie.
- **Session payload**: `{ u: 1, exp: ... }`
  - Web session cookie lifetime: `7 * 86400` seconds (7 days).
  - Mobile Bearer token lifetime: `30 * 86400` seconds (30 days).
- **`authed()`**:
  1. Checks the `Authorization` request header. If it starts with `'Bearer '`, extracts the token from `h.slice(7)`; otherwise reads the `s` cookie.
  2. Verifies the token with `verify(t)`.
  3. Returns `true` only if the payload is valid, unexpired, **and** `o.u === 1`.
  4. **Share tokens cannot authenticate**: Share tokens carry `{ k: "<key>", exp: ... }` and never have `u: 1`, so passing a share token as `Authorization: Bearer <share_token>` or in the `s` cookie is rejected by `authed()`.

### Key Cleaning (`cleanKey` in `lib/ops.js`)
`cleanKey(k = '')` normalizes and validates S3/B2 object keys:
1. Splits `String(k)` on `'/'` and removes empty segments (`filter(Boolean)`).
2. Each segment `s` is transformed by `s.replace(/[^\w.\- ]/g, '_').trim()`.
3. If any segment is empty, `'.'`, or `'..'`, it becomes `null`.
4. If any segment is `null` OR the first segment is not `'public'` or `'private'`, `cleanKey` returns `null`.
5. Otherwise returns the segments joined by `'/'` (e.g. `"public/a/b"`).

---

## Endpoints

### `POST /api/login`
- **Auth required**: No
- **Body (JSON)**:
  - `password` (string, optional, defaults to `""`): Verified against `process.env.DASHBOARD_PASSWORD_HASH` (`"<salt>:<hex_hash>"`) using `crypto.scryptSync(password, salt, 64)` and `crypto.timingSafeEqual`.
  - `client` (string, optional): Pass `"mobile"` to receive a Bearer token in the JSON response body.
- **Success response**:
  - For `client: "mobile"`: `200 OK`, JSON `{ "ok": true, "token": "<token>" }`, where `<token>` is `sign({ u: 1 }, 30 * 86400)` (valid for 30 days).
  - For any other request (web / omitted `client`): `200 OK`, JSON `{ "ok": true }` (no `token` field).
  - In all successful cases, also sets `Set-Cookie: s=<cookie_token>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`, where `<cookie_token>` is `sign({ u: 1 }, 7 * 86400)`.
- **Error responses**:
  - `401 Unauthorized`, JSON: `{ "error": "bad password" }` (after a 1000 ms delay).

---

### `POST /api/logout`
- **Auth required**: No
- **Body**: None
- **Success response**:
  - `200 OK`, JSON: `{ "ok": true }`
  - Clears cookie `s`: `Set-Cookie: s=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`.
- **Error responses**: None explicitly returned.

---

### `GET /api/me`
- **Auth required**: No (reports current auth state; `force-dynamic`)
- **Query / Body**: None
- **Success response**:
  - `200 OK`, JSON: `{ "authed": true | false }`
- **Error responses**: None explicitly returned.

---

### `GET /api/list`
- **Auth required**: Only when `space === "private"` (`force-dynamic`).
- **Query parameters**:
  - `space` (string, optional): `"private"` or anything else (treated as `"public"`).
  - `path` (string, optional, defaults to `""`): Subdirectory path within the space. Cleaned with `cleanKey(space + '/' + path)`.
  - `q` (string, optional, defaults to `""`): Case-insensitive substring search across the entire `space` at any depth.
- **Behavior**:
  - When `q` is non-empty (after `.trim()`): lists all objects under `space + '/'`, filters out keys ending with `'/.keep'`, and matches `rel.toLowerCase().includes(q)` where `rel` is the key relative to `space + '/'`. `folders` is `[]`, and `files` items have `name: rel`.
  - When `q` is empty: lists one directory level (`Prefix: dir + '/'`, `Delimiter: '/'`). Populates `folders` with folder names (relative to `dir + '/'`, trailing slash stripped) and `files` with non-`.keep` objects (excluding `Key === dir + '/'`), where `name` is the filename relative to `dir + '/'`.
- **Success response**:
  - `200 OK`, JSON:
    ```json
    {
      "files": [
        { "key": "public/...", "name": "...", "size": 1234, "date": "2026-01-01T00:00:00.000Z" }
      ],
      "folders": ["folderA", "folderB"]
    }
    ```
- **Error responses**:
  - `401 Unauthorized`, plain text `"Unauthorized"`: when `space === "private"` and not authenticated.
  - `400 Bad Request`, JSON `{ "error": "bad path" }`: when `cleanKey(...)` returns `null`.

---

### `GET /api/usage`
- **Auth required**: No (`force-dynamic`)
- **Query parameters**:
  - `fresh` (presence flag, e.g. `?fresh`): If omitted and cached value is less than 30,000 ms old, returns cached result.
- **Behavior**:
  - Lists all objects in the bucket (`listAll('')`) and sums `Size` into `total` and by file extension category (`images`, `docs`, `archives`, `media`, `other` via `lib/types.js`).
- **Success response**:
  - `200 OK`, JSON:
    ```json
    {
      "total": 123456,
      "types": {
        "images": 0,
        "docs": 0,
        "archives": 0,
        "media": 0,
        "other": 0
      }
    }
    ```
- **Error responses**: None explicitly handled (S3 errors propagate as 500).

---

### `POST /api/manage`
- **Auth required**: Yes (`401 Unauthorized`, plain text `"Unauthorized"` if not authenticated). `maxDuration = 60`.
- **Body (JSON)**: Must include `action` (`"mkdir"`, `"share"`, `"delete"`, or `"move"`).

#### Action: `mkdir`
- **Fields**:
  - `action`: `"mkdir"`
  - `space` (string): `"public"` or `"private"`
  - `path` (string, optional, defaults to `""`): Parent directory path
  - `name` (string): New folder name
- **Behavior**: Cleans `${b.space}/${b.path || ''}/${b.name}` with `cleanKey`. Uploads an empty marker object at `<key>/.keep` so empty folders appear in listings.
- **Success response**: `200 OK`, JSON `{ "ok": true }`
- **Error response**: `400 Bad Request`, JSON `{ "error": "Invalid folder name" }`

#### Action: `share`
- **Fields**:
  - `action`: `"share"`
  - `from` or `key` (string): Target file key (cleaned with `cleanKey(b.from || b.key)`).
  - `hours` (number, optional, defaults to `24`): Token lifetime in hours (`(b.hours || 24) * 3600` seconds).
- **Behavior**: Signs a share token `{ k: from }` and constructs `${origin}/f/${encodeURI(from)}?t=${t}` using the request URL's origin.
- **Success response**: `200 OK`, JSON `{ "link": "https://.../f/..." }`
- **Error response**: `400 Bad Request`, JSON `{ "error": "Invalid path" }` if `from` fails `cleanKey`.

#### Action: `delete`
- **Fields**:
  - `action`: `"delete"`
  - `from` or `key` (string): Target key (cleaned with `cleanKey(b.from || b.key)`).
  - `folder` (boolean, optional): If truthy, lists all objects with prefix `from + '/'` and deletes each one. Otherwise deletes the single object `from`.
- **Success response**: `200 OK`, JSON `{ "ok": true }`
- **Error response**: `400 Bad Request`, JSON `{ "error": "Invalid path" }` if `from` fails `cleanKey`.

#### Action: `move`
- **Fields**:
  - `action`: `"move"`
  - `from` or `key` (string): Source key (cleaned with `cleanKey(b.from || b.key)`).
  - `to` (string): Destination key (cleaned with `cleanKey(b.to)`).
  - `folder` (boolean, optional): If truthy, moves all objects under `from + '/'` to `to + key.slice(from.length)`. Otherwise moves the single object `from` to `to`.
- **Behavior**:
  - If `to === from`, returns `{ "ok": true }` immediately.
  - If `folder` is truthy and `to.startsWith(from + '/')`, returns `400`.
  - Move is implemented as `CopyObjectCommand` followed by `DeleteObjectCommand`.
- **Success response**: `200 OK`, JSON `{ "ok": true }`
- **Error responses**:
  - `400 Bad Request`, JSON `{ "error": "Invalid path" }` (invalid `from`)
  - `400 Bad Request`, JSON `{ "error": "Invalid destination" }` (invalid `to`)
  - `400 Bad Request`, JSON `{ "error": "A folder cannot be moved into itself" }`

#### Unknown action
- **Error response**: `400 Bad Request`, JSON `{ "error": "Unknown action" }`

---

### `POST /api/upload-url`
- **Auth required**: Yes (`401 Unauthorized`, plain text `"Unauthorized"` if not authenticated).
- **Body (JSON)**:
  - `space` (string): `"public"` or `"private"`
  - `path` (string, optional, defaults to `""`): Target folder path
  - `name` (string): File name
  - `type` (string, optional): MIME type; defaults to `"application/octet-stream"` when falsy.
- **Behavior**:
  - Cleans `${space}/${path}/${name}` with `cleanKey`.
  - Generates a presigned S3/B2 `PutObjectCommand` URL valid for `600` seconds (10 minutes) with `ContentType: type || 'application/octet-stream'`.
  - **Important**: The client's `PUT` request to the returned presigned `url` **must** send the exact same `Content-Type` header that was passed in `type` (or `"application/octet-stream"` if omitted/empty), because `Content-Type` is signed into the URL.
- **Success response**:
  - `200 OK`, JSON: `{ "url": "https://..." }`
- **Error responses**:
  - `401 Unauthorized`, plain text `"Unauthorized"`
  - `400 Bad Request`, JSON `{ "error": "Invalid name" }`

---

### `GET /f/[...key]`
- **Auth required**: Depends on path prefix and query token.
- **Path parameter**:
  - `key`: Catch-all path segments, each decoded with `decodeURIComponent` and joined with `'/'`. Must match `/^(public|private)\//`.
- **Query parameters**:
  - `t` (string, optional): Share token for `private/` files. Verified with `verify(q.get('t') || '')`.
  - `inline` (presence flag, e.g. `?inline`): If present, sets `ResponseContentDisposition` on the presigned `GetObjectCommand` to `'inline'`; otherwise `'attachment'`.
- **Access rules**:
  - If `key` does not start with `public/` or `private/`: returns `404 Not found`.
  - **Public files (`public/...`)**: No authentication required.
  - **Private files (`private/...`)**: Allowed if `await authed()` is `true` **OR** `share?.k === key` (valid, unexpired share token whose `k` matches `key` exactly). Otherwise returns `403 Forbidden`.
- **Success response**:
  - `302 Found` redirect to a presigned S3/B2 `GetObjectCommand` URL valid for `60` seconds.
- **Error responses**:
  - `404 Not Found`, plain text `"Not found"`
  - `403 Forbidden`, plain text `"Forbidden"`
