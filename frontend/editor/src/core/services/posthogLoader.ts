import type { PostHog } from "posthog-js";

// posthog-js is imported dynamically so the analytics SDK stays off the eager
// boot path; capture calls made before the SDK is initialised were already
// no-ops (guarded by __loaded), so lazy loading preserves behaviour.
let instance: PostHog | null = null;

export async function loadPosthog(): Promise<PostHog> {
  if (!instance) {
    instance = (await import("posthog-js")).default;
  }
  return instance;
}

/** The SDK if it has been loaded, else null. Never triggers a load. */
export function getLoadedPosthog(): PostHog | null {
  return instance;
}
