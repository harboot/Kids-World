# Character Lab generation service

The service accepts versioned JSON over HTTPS and uses the OpenAI Responses API. It requires PHP 8.1+ with cURL and outbound HTTPS access to `api.openai.com`. It uses a private filesystem directory for quotas.

## Deploy on Plesk

1. Create an HTTPS API subdomain with PHP-FPM and cURL enabled. Use a separate document root for the endpoint.
2. Copy the repository's `character-lab/` directory to a private path outside the document root, such as `/var/www/vhosts/example.org/private/character-lab`. Keep `backend/`, `humanoid.json`, `ai-limits.json`, `schemas/` and `samples/` in their original relative locations. Keep the private runtime files readable by the subscription's PHP user and update this copy with each Character Lab release.
3. Copy only `backend/generate.php` into the public document root. Set `CHARACTER_LAB_PRIVATE_DIR` to the absolute path to the private copy's `backend/` directory. If the subscription uses `open_basedir`, allow the private path as well as the public document root.
4. Create a state directory outside the public document root, with mode `0700` and owned by the PHP-FPM subscription user. Use `CHARACTER_LAB_STATE_DIR` to point to it, or create `.character-lab-state/` inside the private Character Lab directory. Keep this directory on a local filesystem with flock support. The quotas are shared by workers using the same directory and reset daily at midnight UTC.
5. Set the private environment variables through the hosting configuration for the PHP-FPM pool. Ensure PHP sees the `Authorization` header as `HTTP_AUTHORIZATION` and that the proxy and PHP-FPM allow at least the configured OpenAI timeout plus a small margin. Configure the proxy body limit to match `requestBytes` in `ai-limits.json`. Check that OPTIONS preflight reaches the endpoint. Keep PHP error display off in the hosting configuration.
6. In GitHub, open **Settings → Secrets and variables → Actions → Variables** and set the repository variable `CHARACTER_LAB_API_URL` to the full endpoint, such as `https://character-api.example.org/generate.php`. Run **Generate area statistics and publish release** from the Actions tab to refresh the Pages artifact. The public deployment file contains only the endpoint URL. Without the variable, the studio remains available and generation is disabled.
7. Open `move.html`, open Settings (gear beside Reset), and enter and save the shared testing token. The token is stored in browser LocalStorage and reused after reload; clear it through Settings. A reload clears all generated assets, not the token. Use a trusted browser because LocalStorage is not encrypted.

## Private environment

| Variable | Requirement or default |
| --- | --- |
| `OPENAI_API_KEY` | Required server credential. |
| `CHARACTER_LAB_ACCESS_TOKEN` | Required shared testing token. Use a random secret of at least 24 printable, non-space ASCII characters. |
| `CHARACTER_LAB_ALLOWED_ORIGINS` | Required comma-separated exact origins, such as `https://harboot.github.io`. Use scheme and host, with a port when needed. Omit repository paths and trailing slashes. |
| `CHARACTER_LAB_PRIVATE_DIR` | Required for the split public and private Plesk layout. Points to private `backend/`. |
| `CHARACTER_LAB_STATE_DIR` | Defaults to `.character-lab-state/` inside the private Character Lab directory. The directory must already exist. |
| `OPENAI_MODEL` | `gpt-6-luna`. Use a Responses API model available to the project with JSON-mode and reasoning-effort support. |
| `OPENAI_REASONING_EFFORT` | `low`. |
| `OPENAI_MAX_OUTPUT_TOKENS` | `6000`. |
| `OPENAI_TIMEOUT` | `90` seconds. |
| `OPENAI_STORE` | `false`. Sending `true` enables provider-side response storage. |
| `CHARACTER_LAB_RATE_LIMIT` | `6` generation attempts per rolling minute. |
| `CHARACTER_LAB_DAILY_LIMIT` | `50` generation attempts per UTC day. |

The browser sends the testing token as a bearer credential. The API checks it independently of the CORS allowlist. Share the token through a private channel. Keep both credentials in private hosting configuration. The backend directory is excluded from GitHub Pages artifacts and from PWA release inventory.

`ai-limits.json` configures the per-session asset and resource limits, prompt and request byte limits, and browser timeout. Deploy the matching file on the frontend and backend. When raising `OPENAI_TIMEOUT`, keep `clientTimeoutSeconds` above it. Each accepted request consumes one quota reservation, including provider failures and requests canceled after submission. Reset aborts the browser request and discards late results. An upstream call already accepted by the provider may still finish and incur cost.

For local use, serve the frontend and PHP endpoint over HTTP on loopback and set the frontend's local `ai-deployment.json` to the loopback endpoint. Add the exact frontend origin (including its port) to the backend allowlist. Keep local tokens, credentials, and configuration out of commits. Run `node --test` with PHP CLI on PATH for the mocked backend tests. A paid OpenAI call is unnecessary.
