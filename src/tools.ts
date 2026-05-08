import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod/v4";
import { jsonResult } from "./format.js";
import { SteamStoreClient } from "./steam-store.js";
import { SteamWebClient } from "./steam-web.js";

const appidSchema = z.number().int().positive().describe("Steam app ID.");
const steamidSchema = z
  .string()
  .regex(/^\d{17}$/, "Expected a 17-digit SteamID64.")
  .describe("SteamID64.");
const countrySchema = z
  .string()
  .min(2)
  .max(2)
  .optional()
  .describe("Two-letter country code, such as us, cn, jp, or de.");
const languageSchema = z
  .string()
  .min(2)
  .optional()
  .describe("Steam language code, such as english, schinese, japanese.");
const forceRefreshSchema = z
  .boolean()
  .optional()
  .describe("Bypass the in-memory cache for this request.");

export function registerSteamTools(
  server: McpServer,
  store: SteamStoreClient,
  web: SteamWebClient,
): void {
  registerStoreTools(server, store);
  registerWebTools(server, web);
}

function registerStoreTools(server: McpServer, store: SteamStoreClient): void {
  server.registerTool(
    "steam_store_get_app_details",
    {
      title: "Steam Store App Details",
      description:
        "Get Steam Store details for one or more app IDs, including price overview, metadata, screenshots, release data, and categories when available.",
      inputSchema: {
        appids: z.array(appidSchema).min(1).max(50),
        country: countrySchema,
        language: languageSchema,
        filters: z
          .array(z.string().min(1))
          .max(30)
          .optional()
          .describe("Optional appdetails filters, such as basic, price_overview, platforms, screenshots."),
        forceRefresh: forceRefreshSchema,
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ appids, country, language, filters, forceRefresh }) =>
      jsonResult(
        await store.getAppDetails({
          appids,
          country,
          language,
          filters,
          forceRefresh,
        }),
      ),
  );

  server.registerTool(
    "steam_store_search_apps",
    {
      title: "Steam Store App Search",
      description: "Search Steam Store apps by text query.",
      inputSchema: {
        term: z.string().min(1).describe("Search text."),
        country: countrySchema,
        language: languageSchema,
        limit: z.number().int().min(1).max(100).optional().describe("Maximum returned items."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ term, country, language, limit }) =>
      jsonResult(
        await store.searchApps({
          term,
          country,
          language,
          limit,
        }),
      ),
  );

  server.registerTool(
    "steam_store_get_featured_categories",
    {
      title: "Steam Store Featured Categories",
      description: "Get featured Steam Store categories for a country and language.",
      inputSchema: {
        country: countrySchema,
        language: languageSchema,
        forceRefresh: forceRefreshSchema,
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ country, language, forceRefresh }) =>
      jsonResult(
        await store.getFeaturedCategories({
          country,
          language,
          forceRefresh,
        }),
      ),
  );

  server.registerTool(
    "steam_store_get_app_reviews",
    {
      title: "Steam Store App Reviews",
      description: "Get public Steam user reviews and review summary for an app.",
      inputSchema: {
        appid: appidSchema,
        language: z.string().min(2).optional().describe("Review language, or all."),
        filter: z.enum(["recent", "updated", "all"]).optional(),
        reviewType: z.enum(["all", "positive", "negative"]).optional(),
        purchaseType: z.enum(["all", "steam", "non_steam_purchase"]).optional(),
        numPerPage: z.number().int().min(0).max(100).optional(),
        cursor: z.string().optional().describe("Pagination cursor returned by Steam."),
        dayRange: z.number().int().positive().optional(),
        forceRefresh: forceRefreshSchema,
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({
      appid,
      language,
      filter,
      reviewType,
      purchaseType,
      numPerPage,
      cursor,
      dayRange,
      forceRefresh,
    }) =>
      jsonResult(
        await store.getAppReviews({
          appid,
          language,
          filter,
          reviewType,
          purchaseType,
          numPerPage,
          cursor,
          dayRange,
          forceRefresh,
        }),
      ),
  );
}

function registerWebTools(server: McpServer, web: SteamWebClient): void {
  server.registerTool(
    "steam_web_resolve_vanity_url",
    {
      title: "Steam Web Resolve Vanity URL",
      description: "Resolve a Steam vanity profile URL name to a SteamID64.",
      inputSchema: {
        vanityUrl: z.string().min(1).describe("Vanity name from steamcommunity.com/id/{name}."),
        urlType: z
          .union([z.literal(1), z.literal(2), z.literal(3)])
          .optional()
          .describe("Steam URL type. Use 1 for individual profile vanity URLs."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ vanityUrl, urlType }) =>
      jsonResult(await web.resolveVanityUrl({ vanityUrl, urlType })),
  );

  server.registerTool(
    "steam_web_get_player_summaries",
    {
      title: "Steam Web Player Summaries",
      description: "Get public Steam profile summaries for one or more SteamID64 values.",
      inputSchema: {
        steamids: z.array(steamidSchema).min(1).max(100),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ steamids }) => jsonResult(await web.getPlayerSummaries({ steamids })),
  );

  server.registerTool(
    "steam_web_get_friend_list",
    {
      title: "Steam Web Friend List",
      description:
        "Get a Steam user's friend list. Visibility depends on the user's privacy settings.",
      inputSchema: {
        steamid: steamidSchema,
        relationship: z.enum(["all", "friend"]).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ steamid, relationship }) =>
      jsonResult(await web.getFriendList({ steamid, relationship })),
  );

  server.registerTool(
    "steam_web_get_player_bans",
    {
      title: "Steam Web Player Bans",
      description: "Get VAC, community, economy, and game ban summaries for Steam users.",
      inputSchema: {
        steamids: z.array(steamidSchema).min(1).max(100),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ steamids }) => jsonResult(await web.getPlayerBans({ steamids })),
  );

  server.registerTool(
    "steam_web_get_owned_games",
    {
      title: "Steam Web Owned Games",
      description:
        "Get games owned by a Steam user. Visibility depends on the user's privacy settings.",
      inputSchema: {
        steamid: steamidSchema,
        includeAppInfo: z.boolean().optional(),
        includePlayedFreeGames: z.boolean().optional(),
        appidsFilter: z.array(appidSchema).min(1).max(100).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ steamid, includeAppInfo, includePlayedFreeGames, appidsFilter }) =>
      jsonResult(
        await web.getOwnedGames({
          steamid,
          includeAppInfo,
          includePlayedFreeGames,
          appidsFilter,
        }),
      ),
  );

  server.registerTool(
    "steam_web_get_recently_played_games",
    {
      title: "Steam Web Recently Played Games",
      description: "Get recently played games for a Steam user.",
      inputSchema: {
        steamid: steamidSchema,
        count: z.number().int().min(1).max(100).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ steamid, count }) =>
      jsonResult(await web.getRecentlyPlayedGames({ steamid, count })),
  );

  server.registerTool(
    "steam_web_get_player_achievements",
    {
      title: "Steam Web Player Achievements",
      description: "Get a user's achievements for a Steam app.",
      inputSchema: {
        steamid: steamidSchema,
        appid: appidSchema,
        language: languageSchema,
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ steamid, appid, language }) =>
      jsonResult(await web.getPlayerAchievements({ steamid, appid, language })),
  );

  server.registerTool(
    "steam_web_get_app_list",
    {
      title: "Steam Web App List",
      description:
        "Get the public Steam app list from ISteamApps/GetAppList and return a filtered subset.",
      inputSchema: {
        nameContains: z.string().min(1).optional(),
        appidMin: z.number().int().positive().optional(),
        appidMax: z.number().int().positive().optional(),
        limit: z.number().int().min(1).max(1000).optional(),
        forceRefresh: forceRefreshSchema,
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ nameContains, appidMin, appidMax, limit, forceRefresh }) =>
      jsonResult(
        await web.getAppList({
          nameContains,
          appidMin,
          appidMax,
          limit,
          forceRefresh,
        }),
      ),
  );

  server.registerTool(
    "steam_web_get_store_app_list",
    {
      title: "Steam Web Store App List",
      description:
        "Get Steam Store app list via official IStoreService/GetAppList. Requires STEAM_WEB_API_KEY.",
      inputSchema: {
        ifModifiedSince: z
          .number()
          .int()
          .nonnegative()
          .optional()
          .describe("Unix timestamp. Return only apps modified since this time."),
        haveDescriptionLanguage: languageSchema,
        includeGames: z.boolean().optional(),
        includeDlc: z.boolean().optional(),
        includeSoftware: z.boolean().optional(),
        includeVideos: z.boolean().optional(),
        includeHardware: z.boolean().optional(),
        lastAppid: z.number().int().nonnegative().optional(),
        maxResults: z.number().int().min(1).max(50_000).optional(),
        forceRefresh: forceRefreshSchema,
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({
      ifModifiedSince,
      haveDescriptionLanguage,
      includeGames,
      includeDlc,
      includeSoftware,
      includeVideos,
      includeHardware,
      lastAppid,
      maxResults,
      forceRefresh,
    }) =>
      jsonResult(
        await web.getStoreAppList({
          ifModifiedSince,
          haveDescriptionLanguage,
          includeGames,
          includeDlc,
          includeSoftware,
          includeVideos,
          includeHardware,
          lastAppid,
          maxResults,
          forceRefresh,
        }),
      ),
  );

  server.registerTool(
    "steam_web_get_news_for_app",
    {
      title: "Steam Web News For App",
      description: "Get Steam news entries for an app.",
      inputSchema: {
        appid: appidSchema,
        count: z.number().int().min(1).max(20).optional(),
        maxlength: z.number().int().min(1).max(10_000).optional(),
        enddate: z.number().int().nonnegative().optional().describe("Unix timestamp."),
        feeds: z.array(z.string().min(1)).max(20).optional(),
        tags: z.array(z.string().min(1)).max(20).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ appid, count, maxlength, enddate, feeds, tags }) =>
      jsonResult(await web.getNewsForApp({ appid, count, maxlength, enddate, feeds, tags })),
  );
}
