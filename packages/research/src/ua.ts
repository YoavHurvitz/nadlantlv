/**
 * Product user-agent for archive and library APIs.
 * Adapted from family-migration-story, which shipped a personal non-commercial UA.
 * This app identifies itself and does not claim that exception.
 */
const configuredUserAgent =
  typeof process === "undefined" ? "" : process.env.FAMILY_JOURNEY_USER_AGENT?.trim() || "";

export const APP_USER_AGENT =
  configuredUserAgent ||
  "FamilyJourney/0.1 (diaspora-to-israel family history; +https://github.com/YoavHurvitz/nadlantlv)";

export function userAgentHeaders(): Record<string, string> {
  return {
    "User-Agent": APP_USER_AGENT,
    Accept: "application/json",
  };
}
