import { SteamMcpConfig } from "./config.js";
import { appendParams, SteamHttpClient } from "./http.js";

export type StoreAppDetailsArgs = {
  appids: number[];
  country?: string;
  language?: string;
  filters?: string[];
  forceRefresh?: boolean;
};

export type StoreSearchAppsArgs = {
  term: string;
  country?: string;
  language?: string;
  limit?: number;
};

export type StoreFeaturedCategoriesArgs = {
  country?: string;
  language?: string;
  forceRefresh?: boolean;
};

export type StoreReviewsArgs = {
  appid: number;
  language?: string;
  filter?: "recent" | "updated" | "all";
  reviewType?: "all" | "positive" | "negative";
  purchaseType?: "all" | "steam" | "non_steam_purchase";
  numPerPage?: number;
  cursor?: string;
  dayRange?: number;
  forceRefresh?: boolean;
};

export class SteamStoreClient {
  constructor(
    private readonly http: SteamHttpClient,
    private readonly config: SteamMcpConfig,
  ) {}

  getAppDetails(args: StoreAppDetailsArgs): Promise<unknown> {
    const url = new URL("https://store.steampowered.com/api/appdetails");
    appendParams(url, {
      appids: args.appids.join(","),
      cc: normalizeCountry(args.country ?? this.config.defaultCountry),
      l: args.language ?? this.config.defaultLanguage,
      filters: args.filters?.join(","),
    });

    return this.http.fetchJson(url, { cache: !args.forceRefresh });
  }

  async searchApps(args: StoreSearchAppsArgs): Promise<unknown> {
    const url = new URL("https://store.steampowered.com/api/storesearch/");
    appendParams(url, {
      term: args.term,
      cc: normalizeCountry(args.country ?? this.config.defaultCountry),
      l: args.language ?? this.config.defaultLanguage,
    });

    const result = await this.http.fetchJson<StoreSearchResponse>(url);
    if (!args.limit || !Array.isArray(result.items)) {
      return result;
    }

    return {
      ...result,
      items: result.items.slice(0, args.limit),
    };
  }

  getFeaturedCategories(args: StoreFeaturedCategoriesArgs): Promise<unknown> {
    const url = new URL("https://store.steampowered.com/api/featuredcategories");
    appendParams(url, {
      cc: normalizeCountry(args.country ?? this.config.defaultCountry),
      l: args.language ?? this.config.defaultLanguage,
    });

    return this.http.fetchJson(url, { cache: !args.forceRefresh });
  }

  getAppReviews(args: StoreReviewsArgs): Promise<unknown> {
    const url = new URL(`https://store.steampowered.com/appreviews/${args.appid}`);
    appendParams(url, {
      json: 1,
      language: args.language ?? "all",
      filter: args.filter ?? "all",
      review_type: args.reviewType ?? "all",
      purchase_type: args.purchaseType ?? "all",
      num_per_page: args.numPerPage ?? 20,
      cursor: args.cursor ?? "*",
      day_range: args.dayRange,
    });

    return this.http.fetchJson(url, { cache: !args.forceRefresh });
  }
}

type StoreSearchResponse = {
  total?: number;
  items?: unknown[];
  [key: string]: unknown;
};

function normalizeCountry(country: string): string {
  return country.trim().toLowerCase();
}
