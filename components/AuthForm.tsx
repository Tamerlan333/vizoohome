"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { normalizePhone } from "@/lib/phone";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "register"; type Method = "email" | "phone";
const input = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none focus:border-navy focus:ring-2 focus:ring-amber/40 max-md:h-10 max-md:py-1.5 max-md:text-base max-md:placeholder:text-sm";
const primary = "w-full rounded-lg bg-amber px-4 py-3 font-semibold text-navy transition hover:brightness-95 active:scale-[.98] disabled:opacity-60 max-md:py-2.5 max-md:text-sm";

export default function AuthForm({ mode, initialError, next = "/profile" }: { mode: Mode; initialError?: boolean; next?: string }) {
  const { t } = useI18n(); const router = useRouter();
  const [method, setMethod] = useState<Method>("email");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(""); const [code, setCode] = useState(""); const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(initialError ? t("auth.err.generic") : ""); const [info, setInfo] = useState("");
  const reg = mode === "register";

  if (!supabaseConfigured) return <p role="status" className="rounded-lg border border-line bg-soft p-4 text-sm text-mute">{t("auth.notConfigured")}</p>;

  const fail = (m?: string) => { setErr(m ? t("auth.err.generic") + " (" + m + ")" : t("auth.err.generic")); setBusy(false); };
  const done = () => { if (reg) void fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "register" }), keepalive: true }).catch(() => {}); router.push(next); router.refresh(); }; // Telegram: server re-checks the user is new
  const cb = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const start = () => { setBusy(true); setErr(""); setInfo(""); return createClient(); };

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault(); const sb = start();
    if (reg) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: cb() } });
      if (error) return fail(error.message);
      if (!data.session) { setBusy(false); return setInfo(t("auth.checkEmail")); } // email confirmation is on
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { setBusy(false); return setErr(t("auth.err.credentials")); }
    }
    done();
  }
  async function sendCode(e: React.FormEvent) {
    e.preventDefault(); const p = normalizePhone(phone);
    if (!p) return setErr(t("auth.err.phone"));
    const sb = start();
    const { error } = await sb.auth.signInWithOtp({ phone: p, options: { shouldCreateUser: reg, data: reg ? { full_name: name.trim() } : undefined } });
    if (error) return fail(error.message);
    setPhone(p); setCodeSent(true); setBusy(false); setInfo(t("auth.codeSent"));
  }
  async function verifyCode(e: React.FormEvent) {
    e.preventDefault(); const sb = start();
    const { error } = await sb.auth.verifyOtp({ phone: normalizePhone(phone) ?? phone, token: code.trim(), type: "sms" });
    if (error) { setBusy(false); return setErr(t("auth.err.code")); }
    done();
  }
  async function google() {
    const sb = start();
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: cb() } });
    if (error) fail(error.message);
  }

  return (<div className="space-y-5 max-md:space-y-4">
    <button type="button" onClick={google} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-3 font-semibold text-ink transition hover:bg-soft disabled:opacity-60 max-md:py-2.5 max-md:text-sm">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
      {t("auth.google")}</button>
    <div className="flex items-center gap-3 text-xs text-mute"><span className="h-px flex-1 bg-line" />{t("auth.or")}<span className="h-px flex-1 bg-line" /></div>
    <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg bg-soft p-1 text-sm font-medium">
      {(["email", "phone"] as const).map((m) => <button key={m} type="button" role="tab" aria-selected={method === m} onClick={() => { setMethod(m); setErr(""); setInfo(""); }}
        className={`rounded-md py-2 transition ${method === m ? "bg-white text-navy shadow-sm" : "text-mute"}`}>{t(`auth.${m}`)}</button>)}
    </div>
    {method === "email" ? (
      <form onSubmit={submitEmail} className="space-y-4 max-md:space-y-3">
        {reg && <label className="block text-sm font-medium text-ink">{t("auth.name")}<input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} /></label>}
        <label className="block text-sm font-medium text-ink">{t("auth.email")}<input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
        <label className="block text-sm font-medium text-ink">{t("auth.password")}<input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={reg ? "new-password" : "current-password"} required minLength={reg ? 8 : 1} /></label>
        {reg && <p className="-mt-2 text-xs text-mute">{t("auth.passwordHint")}</p>}
        <button className={primary} disabled={busy}>{reg ? t("auth.register") : t("auth.login")}</button>
      </form>
    ) : !codeSent ? (
      <form onSubmit={sendCode} className="space-y-4 max-md:space-y-3">
        {reg && <label className="block text-sm font-medium text-ink">{t("auth.name")}<input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} /></label>}
        <label className="block text-sm font-medium text-ink">{t("auth.phone")}<input className={input} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="+994 50 123 45 67" required /></label>
        <button className={primary} disabled={busy}>{t("auth.sendCode")}</button>
      </form>
    ) : (
      <form onSubmit={verifyCode} className="space-y-4 max-md:space-y-3">
        <label className="block text-sm font-medium text-ink">{t("auth.code")}<input className={input} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={8} /></label>
        <button className={primary} disabled={busy}>{t("auth.verify")}</button>
        <button type="button" onClick={() => { setCodeSent(false); setCode(""); setInfo(""); }} className="w-full text-sm text-mute underline">{t("auth.changePhone")}</button>
      </form>
    )}
    {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
    {info && <p role="status" className="text-sm text-green-700">{info}</p>}
    <p className="text-center text-sm text-mute">{reg ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
      <Link href={`${reg ? "/login" : "/register"}${next !== "/profile" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-navy underline">{reg ? t("auth.login") : t("auth.register")}</Link></p>
  </div>);
}
