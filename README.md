# SHRTNR — URL Shortener

A terminal-aesthetic URL shortener with a real Node.js/Express backend.
Short links **actually redirect** via HTTP 301.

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
- Custom aliases (e.g. `localhost:3000/my-link`)
- Click tracking per link
- Stats dashboard (total links, total clicks, added today)
- Delete individual links or purge all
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
- **Render**: connect your repo, set start command to `npm start`
- **VPS**: run with `pm2 start server.js`

Change `localhost:3000` references in the frontend to your domain.
