import "server-only";
/** Telegram admin notifications. SERVER ONLY. Never throws and never blocks the user's action for long:
 *  with TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing it silently does nothing. */
const esc = (s: unknown) => String(s ?? "—").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export interface NotifyOptions { title: string; emoji?: string; fields?: Record<string, unknown>; link?: string }
/** Builds the HTML message (exported for tests). */
export function formatMessage({ title, emoji = "🔔", fields = {}, link }: NotifyOptions): string {
  const lines = [`${emoji} <b>${esc(title)}</b>`, ...Object.entries(fields).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${esc(k)}: ${esc(v)}`)];
  if (link) lines.push(link.startsWith("/") ? `${site()}${link}` : link);
  return lines.join("\n").slice(0, 4000);
}
export async function notify(o: NotifyOptions): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN, chats = (process.env.TELEGRAM_CHAT_ID ?? "").split(",").map((c) => c.trim()).filter(Boolean);
  if (!token || !chats.length) return;
  const text = formatMessage(o);
  await Promise.all(chats.map(async (chat_id) => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id, text, parse_mode: "HTML", disable_web_page_preview: true }), signal: AbortSignal.timeout(4000) });
      if (!res.ok) console.warn("[telegram] send failed", res.status);
    } catch (e) { console.warn("[telegram] send error", e instanceof Error ? e.message : e); }
  }));
}
/** Convenience: who is this user (name + email/phone) for a message. */
export const who = (u: { id?: string; email?: string | null; phone?: string | null; user_metadata?: Record<string, unknown> } | null | undefined) =>
  u ? [u.user_metadata?.full_name, u.email, u.phone].filter(Boolean).join(" · ") || u.id : undefined;

/** Registrations can be reported from several places (email, phone, Google, email confirmation): report each user once per server instance. */
const seen = new Set<string>();
export const firstTime = (key: string) => { if (seen.has(key)) return false; if (seen.size > 5000) seen.clear(); seen.add(key); return true; };
export const FRESH_MS = 15 * 60 * 1000;
export const isFreshUser = (createdAt?: string) => Boolean(createdAt) && Date.now() - new Date(createdAt!).getTime() < FRESH_MS;
