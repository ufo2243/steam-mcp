import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SteamMcpConfig } from "./config.js";
import { SteamHttpClient } from "./http.js";
import { SteamStoreClient } from "./steam-store.js";
import { SteamWebClient } from "./steam-web.js";
import { registerSteamTools } from "./tools.js";

export function createSteamHttpClient(config: SteamMcpConfig): SteamHttpClient {
  return new SteamHttpClient(
    config.requestTimeoutMs,
    config.minRequestIntervalMs,
    config.cacheTtlSeconds,
  );
}

export function createSteamMcpServer(
  config: SteamMcpConfig,
  http = createSteamHttpClient(config),
): McpServer {
  const server = new McpServer(
    {
      name: "steam-mcp",
      version: "0.1.0",
    },
    {
      capabilities: {
        tools: {},
      },
    },
  );

  registerSteamTools(
    server,
    new SteamStoreClient(http, config),
    new SteamWebClient(http, config),
  );

  return server;
}
