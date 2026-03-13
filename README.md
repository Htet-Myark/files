# SHRTNR — URL Shortener



A terminal-aesthetic URL shortener with a real Node.js/Express backend.
Short links **actually redirect** via HTTP 301.


URL records are stored in a flat db.json file with no indexing. This is intentional — the service is designed for low traffic, so the simplicity of a single file outweighs the overhead of a database setup.
URL codes are 3 characters long, drawn from a 64-character alphabet (a–z, A–Z, 0–9, -, _), giving 262,144 unique codes. Once that space fills up, the system automatically upgrades to 4-character codes, unlocking an additional 16,777,216 combinations.

## Setup

```bash
# Install dependencies
npm install

# Start the server
npm start
```

Then open http://localhost:3000 in your browser.

## Features

- Real HTTP 301 redirects — short links work in any browser

- Data stored in `db.json` (no database needed)

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/shorten` | Create a short link |
| GET | `/api/links` | List all links |
| DELETE | `/api/links/:code` | Delete a link |
| GET | `/:code` | Redirect to original URL |

### POST /api/shorten

```json
{ "url": "https://example.com/long/url", "alias": "optional-alias" }
```

## Deploying

To run on a real domain (e.g. `yourdomain.com`), deploy to any Node.js host:

- **Railway**: `railway up`
- **Render**: connect your repo, set start command to `npm start`,   
- **VPS**: run with `pm2 start server.js`

Change `localhost:3000` references in the frontend to your domain.



