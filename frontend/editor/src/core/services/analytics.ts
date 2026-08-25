import { getLoadedPosthog } from "@app/services/posthogLoader";
import type { PostHog } from "posthog-js";

const DEV = process.env.NODE_ENV === "development";

function capturablePosthog(): PostHog | null {
  if (typeof window === "undefined") return null;
  // Not loaded yet means not initialised, which was already a no-op before
  // posthog-js became lazily loaded.
  const posthog = getLoadedPosthog();
  if (!posthog) return null;
  const ph = posthog as unknown as {
    __loaded?: boolean;
    has_opted_in_capturing?: () => boolean;
  };
  if (!ph.__loaded) return null;
  const optedIn =
    typeof ph.has_opted_in_capturing !== "function" ||
    ph.has_opted_in_capturing();
  return optedIn ? posthog : null;
}

export function trackPdfUploaded(files: File[]): void {
  try {
    const posthog = capturablePosthog();
    if (!posthog || !files) return;
    for (let i = 0; i < files.length; i++) {
      posthog.capture("editor_pdf_uploaded", { source: "editor" });
    }
  } catch (error) {
    if (DEV) console.warn("[analytics] trackPdfUploaded failed", error);
  }
}

export function trackEditorOperation(toolId: string, fileCount: number): void {
  try {
    const posthog = capturablePosthog();
    if (!posthog) return;
    posthog.capture("editor_operation", {
      source: "editor",
      tool: toolId,
      file_count: fileCount,
    });
  } catch (error) {
    if (DEV) console.warn("[analytics] trackEditorOperation failed", error);
  }
}
