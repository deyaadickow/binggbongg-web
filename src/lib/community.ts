// Bingg Bongg Night + the new-member Welcome page (Steve, 2026-11-30: "Yes, change the first screen and add the
// banner"). Server: CommunityActivity::nightInfo via fetchCommunityNight (public). night_enabled false = no banner.
import { useEffect, useState } from "react";
import { post } from "./api";

export interface CommunityNight {
  night_enabled: boolean;
  starts_at: string | null;
  ends_at: string | null;
  is_now: boolean;
  is_live: boolean;
  room_name: string | null;
  host: { id: number; username: string; fullname: string; profile_image: string | null } | null;
  live_count: number;
}

let cache: { v: CommunityNight; at: number } | null = null;

export async function fetchCommunityNight(): Promise<CommunityNight | null> {
  try {
    const r = await post<CommunityNight>("fetchCommunityNight", {});
    if (r.status && r.data) { cache = { v: r.data, at: Date.now() }; return r.data; }
  } catch { /* nothing shown */ }
  return null;
}

/** Re-asks every minute; the countdown ticks every 30 s from the same answer. */
export function useCommunityNight(): { night: CommunityNight | null; now: number } {
  const [night, setNight] = useState<CommunityNight | null>(cache?.v ?? null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let live = true;
    const load = () => { void fetchCommunityNight().then((n) => { if (live && n) setNight(n); }); };
    if (!cache || Date.now() - cache.at > 30_000) load();
    const a = window.setInterval(load, 60_000);
    const b = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => { live = false; window.clearInterval(a); window.clearInterval(b); };
  }, []);
  return { night, now };
}

/** "8:00 PM" in the viewer's own time. */
export function localTime(iso: string | null): string {
  if (!iso) return "";
  try { return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); } catch { return ""; }
}

/** "2h 14m" / "9m" until iso. */
export function untilText(iso: string | null, now: number): string {
  if (!iso) return "";
  const m = Math.max(0, Math.round((new Date(iso).getTime() - now) / 60_000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
}

export function hostName(n: CommunityNight): string {
  return n.host ? (n.host.fullname || n.host.username || "") : "";
}
