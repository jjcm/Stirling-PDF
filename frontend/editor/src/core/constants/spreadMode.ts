import type { SpreadMode } from "@embedpdf/plugin-spread/react";

// Local mirror of SpreadMode.None. Importing the enum as a *value* from
// @embedpdf would pull the entire @embedpdf vendor chunk into the eager boot
// graph (ViewerContext loads on every page). The annotation keeps this in
// sync: if the library ever changes the member's value, this stops compiling.
export const SPREAD_MODE_NONE = "none" as SpreadMode.None;
