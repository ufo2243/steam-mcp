export type SteamMcpConfig = {
  webApiKey?: string;
  defaultCountry: string;
  defaultLanguage: string;
  requestTimeoutMs: number;
  minRequestIntervalMs: number;
  cacheTtlSeconds: number;
  transport: "stdio" | "http";
  host: string;
  port: number;
  mcpPath: string;
  allowedHosts?: string[];
};

function readIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function loadConfig(): SteamMcpConfig {
  const transport = parseTransport(process.env.STEAM_MCP_TRANSPORT ?? process.env.MCP_TRANSPORT);

  return {
    webApiKey: process.env.STEAM_WEB_API_KEY || undefined,
    defaultCountry: process.env.STEAM_DEFAULT_COUNTRY || "us",
    defaultLanguage: process.env.STEAM_DEFAULT_LANGUAGE || "english",
    requestTimeoutMs: readIntEnv("STEAM_REQUEST_TIMEOUT_MS", 10_000),
    minRequestIntervalMs: readIntEnv("STEAM_MIN_REQUEST_INTERVAL_MS", 250),
    cacheTtlSeconds: readIntEnv("STEAM_CACHE_TTL_SECONDS", 300),
    transport,
    host: process.env.HOST || process.env.STEAM_MCP_HOST || "127.0.0.1",
    port: readIntEnv("PORT", readIntEnv("STEAM_MCP_PORT", 3000)),
    mcpPath: normalizePath(process.env.MCP_PATH || process.env.STEAM_MCP_PATH || "/mcp"),
    allowedHosts: parseCsv(process.env.STEAM_MCP_ALLOWED_HOSTS),
  };
}

function parseTransport(value?: string): "stdio" | "http" {
  const normalized = value?.trim().toLowerCase();
  if (!normalized || normalized === "stdio") {
    return "stdio";
  }

  if (normalized === "http" || normalized === "streamable-http") {
    return "http";
  }

  throw new Error(`Unsupported STEAM_MCP_TRANSPORT value: ${value}`);
}

function normalizePath(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "/mcp";
  }

  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function parseCsv(value?: string): string[] | undefined {
  const values = value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return values && values.length > 0 ? values : undefined;
}
