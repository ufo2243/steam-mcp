import { SteamMcpError } from "./errors.js";

type CacheEntry = {
  expiresAt: number;
  value: unknown;
};

export type FetchJsonOptions = {
  cache?: boolean;
  timeoutMs?: number;
};

export class SteamHttpClient {
  private readonly cache = new Map<string, CacheEntry>();
  private lastRequestAt = 0;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly timeoutMs: number,
    private readonly minRequestIntervalMs: number,
    private readonly cacheTtlSeconds: number,
  ) {}

  async fetchJson<T>(url: URL, options: FetchJsonOptions = {}): Promise<T> {
    const cacheEnabled = options.cache ?? true;
    const cacheKey = url.toString();

    if (cacheEnabled && this.cacheTtlSeconds > 0) {
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.value as T;
      }
    }

    await this.waitForTurn();

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? this.timeoutMs,
    );

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          accept: "application/json",
          "user-agent": "steam-mcp/0.1.0",
        },
      });

      const text = await response.text();
      if (!response.ok) {
        throw new SteamMcpError(`Steam request failed with HTTP ${response.status}.`, {
          url: redactUrl(url),
          status: response.status,
          body: text.slice(0, 500),
        });
      }

      const parsed = parseJson(text, url);
      if (cacheEnabled && this.cacheTtlSeconds > 0) {
        this.cache.set(cacheKey, {
          expiresAt: Date.now() + this.cacheTtlSeconds * 1000,
          value: parsed,
        });
      }

      return parsed as T;
    } catch (error) {
      if (error instanceof SteamMcpError) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        throw new SteamMcpError("Steam request timed out.", {
          url: redactUrl(url),
          timeoutMs: options.timeoutMs ?? this.timeoutMs,
        });
      }

      throw new SteamMcpError("Steam request failed.", {
        url: redactUrl(url),
        cause: error instanceof Error ? error.message : String(error),
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private async waitForTurn(): Promise<void> {
    const previous = this.queue;
    let release!: () => void;
    this.queue = new Promise<void>((resolve) => {
      release = resolve;
    });

    await previous;

    const elapsed = Date.now() - this.lastRequestAt;
    const waitMs = Math.max(0, this.minRequestIntervalMs - elapsed);
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }

    this.lastRequestAt = Date.now();
    release();
  }
}

export function appendParams(url: URL, params: Record<string, unknown>): URL {
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (item !== undefined && item !== null && item !== "") {
          url.searchParams.set(`${key}[${index}]`, String(item));
        }
      });
      continue;
    }

    if (typeof value === "boolean") {
      url.searchParams.set(key, value ? "1" : "0");
      continue;
    }

    url.searchParams.set(key, String(value));
  }

  return url;
}

function parseJson(text: string, url: URL): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new SteamMcpError("Steam returned invalid JSON.", {
      url: redactUrl(url),
      body: text.slice(0, 500),
      cause: error instanceof Error ? error.message : String(error),
    });
  }
}

function redactUrl(url: URL): string {
  const copy = new URL(url.toString());
  if (copy.searchParams.has("key")) {
    copy.searchParams.set("key", "[redacted]");
  }
  return copy.toString();
}
