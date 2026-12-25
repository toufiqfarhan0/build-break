/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ask from "../ask.js";
import type * as assemblyai from "../assemblyai.js";
import type * as context from "../context.js";
import type * as folders from "../folders.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_link from "../lib/link.js";
import type * as lib_quoteVerify from "../lib/quoteVerify.js";
import type * as meetings from "../meetings.js";
import type * as notes from "../notes.js";
import type * as probe from "../probe.js";
import type * as reporting from "../reporting.js";
import type * as seed from "../seed.js";
import type * as staticHosting from "../staticHosting.js";
import type * as transcript from "../transcript.js";
import type * as usage from "../usage.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ask: typeof ask;
  assemblyai: typeof assemblyai;
  context: typeof context;
  folders: typeof folders;
  "lib/limits": typeof lib_limits;
  "lib/link": typeof lib_link;
  "lib/quoteVerify": typeof lib_quoteVerify;
  meetings: typeof meetings;
  notes: typeof notes;
  probe: typeof probe;
  reporting: typeof reporting;
  seed: typeof seed;
  staticHosting: typeof staticHosting;
  transcript: typeof transcript;
  usage: typeof usage;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
