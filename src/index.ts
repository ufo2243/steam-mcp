#!/usr/bin/env node
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { Request, Response } from "express";
import { loadConfig } from "./config.js";
import { createSteamHttpClient, createSteamMcpServer } from "./server.js";

async function main(): Promise<void> {
  const config = loadConfig();
  if (config.transport === "http") {
    await startHttpServer(config);
    return;
  }

  const server = createSteamMcpServer(config);
  await server.connect(new StdioServerTransport());
}

async function startHttpServer(config: ReturnType<typeof loadConfig>): Promise<void> {
  const steamHttp = createSteamHttpClient(config);
  const app = createMcpExpressApp({
    host: config.host,
    allowedHosts: config.allowedHosts,
  });

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      name: "steam-mcp",
      transport: "http",
    });
  });

  app.post(config.mcpPath, async (req: Request, res: Response) => {
    const server = createSteamMcpServer(config, steamHttp);

    try {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });

      await server.connect(transport);
      const cleanup = () => {
        void transport.close();
        void server.close();
      };

      res.once("close", cleanup);
      res.once("finish", cleanup);

      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("Error handling MCP request:", error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: {
            code: -32603,
            message: "Internal server error",
          },
          id: null,
        });
      }
    }
  });

  app.get(config.mcpPath, (_req: Request, res: Response) => {
    res.status(405).json({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Method not allowed.",
      },
      id: null,
    });
  });

  app.delete(config.mcpPath, (_req: Request, res: Response) => {
    res.status(405).json({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Method not allowed.",
      },
      id: null,
    });
  });

  await new Promise<void>((resolve, reject) => {
    const httpServer = app.listen(config.port, config.host, () => {
      console.error(
        `steam-mcp listening on http://${config.host}:${config.port}${config.mcpPath}`,
      );
      resolve();
    });

    httpServer.on("error", reject);

    const shutdown = () => {
      httpServer.close(() => process.exit(0));
    };

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  });
}

main().catch((error) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exit(1);
});
