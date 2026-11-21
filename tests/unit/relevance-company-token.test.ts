import { describe, it, expect, vi } from "vitest";
import { withCompanyToken } from "../../src/relevance/company-token";
import { HubspotApiError } from "../../src/services/hubspot-contacts.service";

/**
 * HubSpot service keys can be scoped to the Services object only: Signal CRUD and
 * the Signal→Company association work, company search does not (403). Company-side
 * calls must then fall back to the OAuth grant (token = undefined).
 */
describe("withCompanyToken", () => {
  it("uses the stored token when it works", async () => {
    const fn = vi.fn(async (t?: string) => t);
    await expect(withCompanyToken("svc-key", fn)).resolves.toBe("svc-key");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries on the OAuth grant when the stored token gets a 403", async () => {
    const fn = vi.fn(async (t?: string) => {
      if (t) throw new HubspotApiError("missing scopes", 403);
      return "oauth";
    });
    await expect(withCompanyToken("svc-key", fn)).resolves.toBe("oauth");
    expect(fn.mock.calls.map((c) => c[0])).toEqual(["svc-key", undefined]);
  });

  it("does not retry on other errors", async () => {
    const fn = vi.fn(async () => {
      throw new HubspotApiError("bad filter", 400);
    });
    await expect(withCompanyToken("svc-key", fn)).rejects.toThrow("bad filter");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("goes straight to OAuth when no token is stored", async () => {
    const fn = vi.fn(async (t?: string) => t);
    await expect(withCompanyToken(undefined, fn)).resolves.toBeUndefined();
  });
});
