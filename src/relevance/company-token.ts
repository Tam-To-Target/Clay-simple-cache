import { HubspotApiError } from "../services/hubspot-contacts.service";

/**
 * Run a COMPANY-side HubSpot call with the client's stored token, falling back to
 * the provisioner OAuth grant when that token is refused with 403.
 *
 * HubSpot replaced legacy private apps with "service keys" (2026-11), and those
 * can be scoped to the Services object alone. Such a key can create and update
 * Signal records AND create the Signal→Company association (verified live on
 * CyberNut 45274441, 2026-11-21), but cannot read or search companies. The OAuth
 * grant has the opposite shape: companies yes, Signal records never. So company
 * lookups try the stored token first (keeps older all-scope private apps working
 * unchanged) and retry on the OAuth grant only on a scope refusal.
 */
export async function withCompanyToken<T>(
  token: string | undefined,
  fn: (token: string | undefined) => Promise<T>
): Promise<T> {
  if (!token) return fn(undefined);
  try {
    return await fn(token);
  } catch (e) {
    if (e instanceof HubspotApiError && e.status === 403) return fn(undefined);
    throw e;
  }
}
