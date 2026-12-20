/** Server-only config. EPOINT_PRIVATE_KEY must never get a NEXT_PUBLIC_ prefix. */
export const epointConfig = () => ({
  publicKey: process.env.EPOINT_PUBLIC_KEY || "", privateKey: process.env.EPOINT_PRIVATE_KEY || "",
  apiUrl: (process.env.EPOINT_API_URL || "https://epoint.az/api/1").replace(/\/$/, ""),
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
});
export const epointConfigured = (): boolean => { const c = epointConfig(); return Boolean(c.publicKey && c.privateKey); };
