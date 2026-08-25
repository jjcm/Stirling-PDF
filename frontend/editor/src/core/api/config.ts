import apiClient from "@app/services/apiClient";
import { getSimulatedAppConfig } from "@app/testing/serverExperienceSimulations";
import type { AppConfig } from "@app/types/appConfig";
import type { EndpointAvailabilityDetails } from "@app/types/endpointAvailability";

/** Unauthenticated and unreachable both mean "assume login is on". */
export const DEFAULT_APP_CONFIG: AppConfig = { enableLogin: true };

function requestAppConfig() {
  return apiClient.get<AppConfig>("/api/v1/config/app-config", {
    suppressErrorToast: true,
    skipAuthRedirect: true,
  });
}

function requestEndpointsAvailability() {
  return apiClient.get<EndpointAvailabilityMap>(
    "/api/v1/config/endpoints-availability",
    { suppressErrorToast: true, skipAuthRedirect: true },
  );
}

// Boot prefetch: fire the two render-gating config requests as soon as this
// module is evaluated instead of waiting for React to mount and the query
// hooks to run — that puts the server round trips in parallel with the rest
// of app startup. Each promise is consumed at most once by the fetchers
// below; any rejection falls back to a fresh request there, so retry/401
// semantics are unchanged (a rejected boot response is never reused, which
// also keeps the post-sign-in refetch on auth pages correct).
let bootAppConfig: ReturnType<typeof requestAppConfig> | null = null;
let bootEndpoints: ReturnType<typeof requestEndpointsAvailability> | null =
  null;

if (typeof window !== "undefined" && process.env.NODE_ENV !== "test") {
  bootAppConfig = requestAppConfig();
  bootEndpoints = requestEndpointsAvailability();
  // Consumers handle errors; this just silences unhandled-rejection noise.
  bootAppConfig.catch(() => {});
  bootEndpoints.catch(() => {});
}

export async function fetchAppConfig(): Promise<AppConfig> {
  const simulated = getSimulatedAppConfig();
  if (simulated) return simulated;

  const boot = bootAppConfig;
  bootAppConfig = null;
  try {
    const response = boot
      ? await boot.catch(() => requestAppConfig())
      : await requestAppConfig();
    return response.data;
  } catch (error) {
    // 401 is an answer, not a failure: the app runs unauthenticated.
    if ((error as { response?: { status?: number } })?.response?.status === 401)
      return DEFAULT_APP_CONFIG;
    throw error;
  }
}

export type EndpointAvailabilityMap = Record<
  string,
  EndpointAvailabilityDetails
>;

/**
 * Fires on app load before auth settles, so a 401 must not trigger the global
 * login redirect. Callers treat a failure as "assume enabled".
 */
export async function fetchEndpointsAvailability(): Promise<EndpointAvailabilityMap> {
  const boot = bootEndpoints;
  bootEndpoints = null;
  const response = boot
    ? await boot.catch(() => requestEndpointsAvailability())
    : await requestEndpointsAvailability();
  return Object.fromEntries(
    Object.entries(response.data).map(([name, detail]) => [
      name,
      { enabled: detail?.enabled ?? true, reason: detail?.reason ?? null },
    ]),
  );
}

export async function fetchEndpointEnabled(endpoint: string): Promise<boolean> {
  const response = await apiClient.get<boolean>(
    `/api/v1/config/endpoint-enabled?endpoint=${encodeURIComponent(endpoint)}`,
  );
  return response.data;
}

export interface FooterInfo {
  analyticsEnabled?: boolean;
  termsAndConditions?: string;
  privacyPolicy?: string;
  accessibilityStatement?: string;
  cookiePolicy?: string;
  impressum?: string;
}

/** Public — no authentication required. */
export async function fetchFooterInfo(): Promise<FooterInfo> {
  try {
    const response = await apiClient.get<FooterInfo>(
      "/api/v1/ui-data/footer-info",
      { suppressErrorToast: true },
    );
    return response.data;
  } catch (error) {
    // Toasts are suppressed here, so the failure would otherwise be silent.
    console.error("[api/config] footer-info failed:", error);
    throw error;
  }
}

export async function fetchGroupEnabled(group: string): Promise<boolean> {
  const response = await apiClient.get<boolean>(
    `/api/v1/config/group-enabled?group=${encodeURIComponent(group)}`,
  );
  return response.data;
}
