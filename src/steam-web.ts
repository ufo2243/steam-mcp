import { SteamMcpConfig } from "./config.js";
import { MissingSteamApiKeyError } from "./errors.js";
import { appendParams, SteamHttpClient } from "./http.js";

export type PlayerSummariesArgs = {
  steamids: string[];
};

export type ResolveVanityUrlArgs = {
  vanityUrl: string;
  urlType?: 1 | 2 | 3;
};

export type FriendListArgs = {
  steamid: string;
  relationship?: "all" | "friend";
};

export type PlayerBansArgs = {
  steamids: string[];
};

export type OwnedGamesArgs = {
  steamid: string;
  includeAppInfo?: boolean;
  includePlayedFreeGames?: boolean;
  appidsFilter?: number[];
};

export type RecentlyPlayedGamesArgs = {
  steamid: string;
  count?: number;
};

export type PlayerAchievementsArgs = {
  steamid: string;
  appid: number;
  language?: string;
};

export type AppListArgs = {
  nameContains?: string;
  appidMin?: number;
  appidMax?: number;
  limit?: number;
  forceRefresh?: boolean;
};

export type StoreWebAppListArgs = {
  ifModifiedSince?: number;
  haveDescriptionLanguage?: string;
  includeGames?: boolean;
  includeDlc?: boolean;
  includeSoftware?: boolean;
  includeVideos?: boolean;
  includeHardware?: boolean;
  lastAppid?: number;
  maxResults?: number;
  forceRefresh?: boolean;
};

export type NewsForAppArgs = {
  appid: number;
  count?: number;
  maxlength?: number;
  enddate?: number;
  feeds?: string[];
  tags?: string[];
};

export class SteamWebClient {
  constructor(
    private readonly http: SteamHttpClient,
    private readonly config: SteamMcpConfig,
  ) {}

  getPlayerSummaries(args: PlayerSummariesArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamUser", "GetPlayerSummaries", "v2");
    appendParams(url, {
      key: this.requireKey("steam_web_get_player_summaries"),
      steamids: args.steamids.join(","),
    });

    return this.http.fetchJson(url);
  }

  resolveVanityUrl(args: ResolveVanityUrlArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamUser", "ResolveVanityURL", "v1");
    appendParams(url, {
      key: this.requireKey("steam_web_resolve_vanity_url"),
      vanityurl: args.vanityUrl,
      url_type: args.urlType ?? 1,
    });

    return this.http.fetchJson(url);
  }

  getFriendList(args: FriendListArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamUser", "GetFriendList", "v1");
    appendParams(url, {
      key: this.requireKey("steam_web_get_friend_list"),
      steamid: args.steamid,
      relationship: args.relationship ?? "friend",
    });

    return this.http.fetchJson(url);
  }

  getPlayerBans(args: PlayerBansArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamUser", "GetPlayerBans", "v1");
    appendParams(url, {
      key: this.requireKey("steam_web_get_player_bans"),
      steamids: args.steamids.join(","),
    });

    return this.http.fetchJson(url);
  }

  getOwnedGames(args: OwnedGamesArgs): Promise<unknown> {
    const url = this.webApiUrl("IPlayerService", "GetOwnedGames", "v1");
    appendParams(url, {
      key: this.requireKey("steam_web_get_owned_games"),
      steamid: args.steamid,
      include_appinfo: args.includeAppInfo ?? true,
      include_played_free_games: args.includePlayedFreeGames ?? true,
      appids_filter: args.appidsFilter,
    });

    return this.http.fetchJson(url);
  }

  getRecentlyPlayedGames(args: RecentlyPlayedGamesArgs): Promise<unknown> {
    const url = this.webApiUrl("IPlayerService", "GetRecentlyPlayedGames", "v1");
    appendParams(url, {
      key: this.requireKey("steam_web_get_recently_played_games"),
      steamid: args.steamid,
      count: args.count,
    });

    return this.http.fetchJson(url);
  }

  getPlayerAchievements(args: PlayerAchievementsArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamUserStats", "GetPlayerAchievements", "v1");
    appendParams(url, {
      key: this.requireKey("steam_web_get_player_achievements"),
      steamid: args.steamid,
      appid: args.appid,
      l: args.language ?? this.config.defaultLanguage,
    });

    return this.http.fetchJson(url);
  }

  async getAppList(args: AppListArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamApps", "GetAppList", "v2");
    const result = await this.http.fetchJson<WebAppListResponse>(url, {
      cache: !args.forceRefresh,
    });

    const apps = result.applist?.apps ?? [];
    const nameNeedle = args.nameContains?.trim().toLowerCase();
    const limit = args.limit ?? 100;

    const filtered = apps.filter((app) => {
      if (nameNeedle && !app.name.toLowerCase().includes(nameNeedle)) {
        return false;
      }
      if (args.appidMin !== undefined && app.appid < args.appidMin) {
        return false;
      }
      if (args.appidMax !== undefined && app.appid > args.appidMax) {
        return false;
      }
      return true;
    });

    return {
      total: apps.length,
      matched: filtered.length,
      returned: filtered.slice(0, limit).length,
      apps: filtered.slice(0, limit),
    };
  }

  getStoreAppList(args: StoreWebAppListArgs): Promise<unknown> {
    const url = new URL("https://partner.steam-api.com/IStoreService/GetAppList/v1/");
    appendParams(url, {
      key: this.requireKey("steam_web_get_store_app_list"),
      if_modified_since: args.ifModifiedSince,
      have_description_language: args.haveDescriptionLanguage,
      include_games: args.includeGames ?? true,
      include_dlc: args.includeDlc,
      include_software: args.includeSoftware,
      include_videos: args.includeVideos,
      include_hardware: args.includeHardware,
      last_appid: args.lastAppid,
      max_results: args.maxResults ?? 1000,
    });

    return this.http.fetchJson(url, { cache: !args.forceRefresh });
  }

  getNewsForApp(args: NewsForAppArgs): Promise<unknown> {
    const url = this.webApiUrl("ISteamNews", "GetNewsForApp", "v2");
    appendParams(url, {
      appid: args.appid,
      count: args.count ?? 3,
      maxlength: args.maxlength,
      enddate: args.enddate,
      feeds: args.feeds?.join(","),
      tags: args.tags?.join(","),
      format: "json",
    });

    return this.http.fetchJson(url);
  }

  private webApiUrl(interfaceName: string, method: string, version: string): URL {
    return new URL(`https://api.steampowered.com/${interfaceName}/${method}/${version}/`);
  }

  private requireKey(toolName: string): string {
    if (!this.config.webApiKey) {
      throw new MissingSteamApiKeyError(toolName);
    }

    return this.config.webApiKey;
  }
}

type WebAppListResponse = {
  applist?: {
    apps?: Array<{
      appid: number;
      name: string;
    }>;
  };
};
