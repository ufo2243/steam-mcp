export class SteamMcpError extends Error {
  constructor(
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "SteamMcpError";
  }
}

export class MissingSteamApiKeyError extends SteamMcpError {
  constructor(toolName: string) {
    super(`${toolName} requires STEAM_WEB_API_KEY to be configured.`);
    this.name = "MissingSteamApiKeyError";
  }
}
