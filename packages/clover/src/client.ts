import type {
  CloverAppCredentials,
  CloverConnection,
  CloverTokenPair,
} from "./config";
import {
  isCloverAccessTokenExpired,
  refreshCloverTokens,
} from "./oauth";
import { httpsOrigin, resolveCloverHosts } from "./urls";

export type CloverApiClientOptions = {
  /** Required for OAuth mode (token refresh). Omit in API-token mode. */
  credentials?: CloverAppCredentials;
  connection: CloverConnection;
  /**
   * Called when tokens are rotated so the app can persist them.
   * Required for long-lived server usage; omit only for one-shot calls.
   */
  onTokensRefreshed?: (tokens: CloverTokenPair) => Promise<void> | void;
  fetchImpl?: typeof fetch;
};

/**
 * Thin authenticated Platform + Ecommerce API client.
 * Auth and merchant lookup.
 *
 * Two auth modes, both carried on the connection. OAuth: one access token
 * covers both API surfaces, refreshed on expiry. API token: two separate
 * non-expiring bearer tokens, because Platform (v3) and Ecommerce (v1) are
 * genuinely different Clover credentials — the single OAuth token happening
 * to work for both is what hides that.
 */
export class CloverApiClient {
  private credentials?: CloverAppCredentials;
  private connection: CloverConnection;
  private onTokensRefreshed?: CloverApiClientOptions["onTokensRefreshed"];
  private fetchImpl: typeof fetch;
  private refreshPromise: Promise<CloverTokenPair> | null = null;

  constructor(opts: CloverApiClientOptions) {
    this.credentials = opts.credentials;
    this.connection = opts.connection;
    this.onTokensRefreshed = opts.onTokensRefreshed;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  get merchantId(): string {
    const id = this.connection.merchantId;
    if (!id) throw new Error("Clover is not connected (missing merchantId)");
    return id;
  }

  private hosts() {
    return resolveCloverHosts(
      this.connection.environment ?? this.credentials?.environment ?? "sandbox",
      this.connection.region ?? this.credentials?.region ?? "na",
    );
  }

  platformOrigin(): string {
    return httpsOrigin(this.hosts().apiHost);
  }

  ecommerceOrigin(): string {
    return httpsOrigin(this.hosts().ecommerceHost);
  }

  async getAccessToken(): Promise<string> {
    if (this.connection.authMode === "apiToken") {
      const apiToken = this.connection.apiToken;
      if (!apiToken) throw new Error("Clover is not connected (missing API token)");
      return apiToken;
    }

    const tokens = this.connection.tokens;
    if (!tokens) throw new Error("Clover is not connected (missing tokens)");
    if (!isCloverAccessTokenExpired(tokens)) return tokens.accessToken;

    const credentials = this.credentials;
    if (!credentials) {
      throw new Error("Clover access token expired and no app credentials to refresh with");
    }

    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        const next = await refreshCloverTokens({
          credentials,
          refreshToken: tokens.refreshToken,
        });
        this.connection = { ...this.connection, tokens: next, connected: true };
        await this.onTokensRefreshed?.(next);
        return next;
      })().finally(() => {
        this.refreshPromise = null;
      });
    }
    const next = await this.refreshPromise;
    return next.accessToken;
  }

  /**
   * Bearer token for a request, routed by URL. OAuth mode: the single shared
   * access token, for either surface. API-token mode: the Ecommerce private
   * token for Ecommerce-origin URLs, the Platform merchant token otherwise —
   * these are two distinct Clover credentials, not interchangeable.
   */
  private async bearerFor(url: string): Promise<string> {
    if (this.connection.authMode !== "apiToken") return this.getAccessToken();
    if (!url.startsWith(this.ecommerceOrigin())) return this.getAccessToken();
    const ecommerceToken = this.connection.ecommercePrivateToken;
    if (!ecommerceToken) {
      throw new Error(
        "Clover Ecommerce API token is not configured (required for checkout in API-token mode)",
      );
    }
    return ecommerceToken;
  }

  async request<T = unknown>(
    path: string,
    init: RequestInit & { json?: unknown } = {},
  ): Promise<T> {
    const url = path.startsWith("http") ? path : `${this.platformOrigin()}${path}`;
    const token = await this.bearerFor(url);
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    headers.set("Accept", "application/json");
    let body = init.body;
    if (init.json !== undefined) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(init.json);
    }
    const { json: _json, ...rest } = init;
    const res = await this.fetchImpl(url, { ...rest, headers, body });
    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!res.ok) {
      const msg =
        typeof data === "object" && data && "message" in data
          ? String((data as { message: unknown }).message)
          : typeof data === "string"
            ? data.slice(0, 200)
            : res.statusText;
      throw new Error(`Clover API ${res.status}: ${msg}`);
    }
    return data as T;
  }

  get<T = unknown>(path: string): Promise<T> {
    return this.request<T>(path, { method: "GET" });
  }

  merchantPath(suffix: string): string {
    const s = suffix.startsWith("/") ? suffix : `/${suffix}`;
    return `/v3/merchants/${encodeURIComponent(this.merchantId)}${s}`;
  }

  async getMerchant(): Promise<CloverMerchantSummary> {
    const data = await this.get<{ id?: string; name?: string }>(this.merchantPath(""));
    return {
      id: typeof data.id === "string" && data.id ? data.id : this.merchantId,
      name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : this.merchantId,
    };
  }
}

export type CloverMerchantSummary = {
  id: string;
  name: string;
};
