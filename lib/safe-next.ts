/** Post-login redirect target: only same-site paths (no open redirect). */
export const safeNext = (v: unknown): string => (typeof v === "string" && /^\/(?![/\\])[\w\-/.?=&%]*$/.test(v) ? v : "/profile");
