# steam-mcp

MCP server for Steam APIs.

It exposes two groups of tools:

- Steam Web API tools for official `api.steampowered.com` endpoints.
- Steam Store API tools for unauthenticated `store.steampowered.com/api/*` storefront data.

## Install

```bash
npm install
npm run build
```

## Configuration

Copy `.env.example` if you want local shell configuration. MCP clients usually pass environment variables directly.

```bash
STEAM_WEB_API_KEY=your_key_here
STEAM_DEFAULT_COUNTRY=us
STEAM_DEFAULT_LANGUAGE=english
```

`STEAM_WEB_API_KEY` is optional at process startup, but tools that call protected Steam Web API methods will fail until a key is provided.

Transport defaults to `stdio`. For deployment, enable Streamable HTTP:

```bash
STEAM_MCP_TRANSPORT=http
HOST=0.0.0.0
PORT=3000
MCP_PATH=/mcp
```

HTTP mode also exposes `GET /health` for deployment health checks.

## Run

Default stdio mode:

```bash
npm run dev
```

or after build:

```bash
npm start
```

HTTP deployment mode:

```bash
STEAM_MCP_TRANSPORT=http HOST=0.0.0.0 PORT=3000 npm start
```

The MCP endpoint will be:

```text
http://<host>:<port>/mcp
```

## MCP Client Config

Local build example:

```json
{
  "mcpServers": {
    "steam": {
      "command": "node",
      "args": ["<absolute-path-to-steam-mcp>/dist/index.js"],
      "env": {
        "STEAM_WEB_API_KEY": "your_key_here",
        "STEAM_DEFAULT_COUNTRY": "us",
        "STEAM_DEFAULT_LANGUAGE": "english"
      }
    }
  }
}
```

After publishing to npm:

```json
{
  "mcpServers": {
    "steam": {
      "command": "npx",
      "args": ["-y", "@ocean-mcp/steam-mcp"],
      "env": {
        "STEAM_WEB_API_KEY": "your_key_here",
        "STEAM_DEFAULT_COUNTRY": "us",
        "STEAM_DEFAULT_LANGUAGE": "english"
      }
    }
  }
}
```

Streamable HTTP client example:

```json
{
  "mcpServers": {
    "steam": {
      "url": "https://your-domain.example/mcp"
    }
  }
}
```

## Tools

### Store API

- `steam_store_get_app_details` - Get Steam Store details for one or more app IDs.
- `steam_store_search_apps` - Search Store apps by term.
- `steam_store_get_featured_categories` - Get featured Store categories.
- `steam_store_get_app_reviews` - Get public app reviews.

### Web API

- `steam_web_resolve_vanity_url` - Resolve a Steam vanity URL name to SteamID64.
- `steam_web_get_player_summaries` - Get public player profile summaries.
- `steam_web_get_friend_list` - Get a user's friend list when visible.
- `steam_web_get_player_bans` - Get VAC, community, economy, and game ban summaries.
- `steam_web_get_owned_games` - Get games owned by a user.
- `steam_web_get_recently_played_games` - Get recently played games for a user.
- `steam_web_get_player_achievements` - Get player achievements for an app.
- `steam_web_get_app_list` - Get official Steam app list.
- `steam_web_get_store_app_list` - Get Store app list via `IStoreService`.
- `steam_web_get_news_for_app` - Get Steam news for an app.

## Notes

Store API endpoints are useful but less formally stable than Steam Web API endpoints. This server adds conservative request spacing and a small in-memory cache to reduce avoidable traffic.
