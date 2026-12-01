// Bingg Bongg web — API client. Same backend the iOS/Android apps use (admin.binggbongg.com/api),
// same static apiKey header those apps ship with, plus AUTHTOKEN/USERID once signed in.
// DEV ONLY: VITE_API_BASE points a local dev server at a local backend (puzzle tests, 2026-11-28). Never set in a build.
export const API_BASE = (import.meta.env.DEV && import.meta.env.VITE_API_BASE) || "https://admin.binggbongg.com/api/";
export const WEB_BASE = "https://admin.binggbongg.com/";
export const UPLOAD_BASE = "https://d32kgcvh9dqf5h.cloudfront.net/";
export const TOKEN_SERVER = "https://binggbongg-livekit-token.onrender.com/";
import { onVerifyEmailResponse } from "./verifyEmail";
import { payWithHeaders } from "./payWith";

const API_KEY = "123";

export type ApiResponse<T> = { status: boolean; message?: string; data?: T } & Record<string, unknown>;

export function mediaUrl(path?: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  return UPLOAD_BASE + path.replace(/^\/+/, "");
}

let authHeaders: Record<string, string> = {};
export function setAuthHeaders(token: string | null, userId: number | null) {
  authHeaders = token && userId ? { AUTHTOKEN: token, USERID: String(userId) } : {};
}

/** The signed-in member's id as the request headers carry it (null when signed out). */
export function currentUserId(): number | null {
  const id = Number(authHeaders.USERID ?? 0);
  return id > 0 ? id : null;
}

/** The headers every authorised call sends, for the two uploads that must build their own
 *  request (multipart / progress) instead of going through post(). */
export function currentAuthHeaders(): Record<string, string> {
  return { apikey: API_KEY, ...authHeaders, ...payWithHeaders() };
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** `keepalive` lets a request outlive the page (a tab closed mid-send still delivers it). Only
 *  for small bodies — browsers cap all keepalive requests in flight at 64 KB together. Used by
 *  the page-history tracker so the last views before a tab closes are not lost. */
export async function post<T = unknown>(endpoint: string, params: Record<string, unknown> = {}, opts: { keepalive?: boolean } = {}): Promise<ApiResponse<T>> {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) v.forEach((item) => body.append(`${k}[]`, String(item)));
    else body.append(k, String(v));
  }
  const res = await fetch(API_BASE + endpoint, {
    method: "POST",
    // X-Pay-With: bb while the member picked "Pay with: BBs" (lib/payWith.ts, 2026-11-10).
    headers: { apikey: API_KEY, ...authHeaders, ...payWithHeaders(), "Content-Type": "application/x-www-form-urlencoded" },
    body,
    ...(opts.keepalive ? { keepalive: true } : {}),
  });
  if (res.status === 401) throw new ApiError(401, "Please sign in again.");
  // Suspended or blocked (2026-10-09). The server answers 403 with the sentence meant to be
  // shown — "Your account has been suspended until December 25th." Without this the member
  // just sees "Server error (403)" on every click and has no idea what happened or when it ends.
  if (res.status === 403) {
    const body = await res.clone().json().catch(() => null);
    if (body && (body.suspended === true || body.blocked === true)) {
      const message = typeof body.message === "string" && body.message
        ? body.message
        : "Your account has been suspended.";
      showSuspendedOverlay(message);
      throw new ApiError(403, message);
    }
  }
  if (!res.ok) throw new ApiError(res.status, `Server error (${res.status})`);
  const json = (await res.json()) as ApiResponse<T>;
  // Browse first, verify before doing anything (2026-11-05). The server refuses a "doing" call
  // from a member who has not tapped the email link yet. The Verify card (VerifyEmailModal)
  // explains it, so the caller gets a plain failure with NO message — no second error toast.
  if (json && json.status === false && json.reason === "verify_email") {
    if (onVerifyEmailResponse(endpoint, json as { email?: unknown })) return { ...json, message: "" };
  }
  // Bingg Bongg Bonus (2026-11-07): the recipient just crossed a bonus — every gift path goes
  // through here, so it is published once, centrally (lib/binggBonus). Loaded on demand.
  if (endpoint === "sendCoinsToUser" && json && json.status && json.bingg_bonus) {
    const bonus = json.bingg_bonus;
    void import("./binggBonus").then((m) => m.publishBinggBonus(bonus, params)).catch(() => undefined);
  }
  // Gold Digger (2026-11-17): "when you give gifts you might see gold." Every gift path — live
  // rooms, battles, games, the feed — sends through one of these two, so the extra chance is
  // asked for once, here. The server throttles rolls; a no-op when signed out.
  if ((endpoint === "sendCoinsToUser" || endpoint === "sendCoinsToPost") && json && json.status) {
    void import("./goldDigger").then((m) => m.rollGoldNow("gift")).catch(() => undefined);
  }
  return json;
}

/**
 * The one screen a suspended member sees.
 *
 * Built straight onto the document rather than as a React component on purpose: a suspension can
 * land on any call from any page, including ones with no error UI of their own, and every one of
 * those would otherwise fail silently. It is also deliberately not dismissable — there is nothing
 * useful behind it until the suspension ends.
 */
let suspendedOverlayShown = false;
function showSuspendedOverlay(message: string) {
  if (suspendedOverlayShown || typeof document === "undefined") return;
  suspendedOverlayShown = true;

  const overlay = document.createElement("div");
  overlay.setAttribute("role", "alertdialog");
  overlay.setAttribute("aria-live", "assertive");
  overlay.style.cssText = [
    "position:fixed", "inset:0", "z-index:99999",
    "background:rgba(0,0,0,0.94)",
    "display:flex", "align-items:center", "justify-content:center",
    "padding:24px",
    "font-family:inherit",
  ].join(";");

  const card = document.createElement("div");
  card.style.cssText = [
    "max-width:420px", "width:100%",
    "background:#0d0d0d", "border:2px solid #D4AF37", "border-radius:18px",
    "padding:28px 24px", "text-align:center", "color:#fff",
  ].join(";");

  const title = document.createElement("div");
  title.textContent = "Account Suspended";
  title.style.cssText = "color:#FFD54A;font-size:20px;font-weight:700;margin-bottom:12px";

  const text = document.createElement("div");
  text.textContent = message;
  text.style.cssText = "font-size:15px;line-height:1.5";

  const help = document.createElement("div");
  help.textContent = "If you think this is a mistake, contact support.";
  help.style.cssText = "margin-top:14px;font-size:13px;color:#C8C8C8";

  card.append(title, text, help);
  overlay.append(card);
  document.body.append(overlay);
}

/** LiveKit token server: same AUTHTOKEN/USERID headers, JSON bodies. */
export async function tokenServer<T = unknown>(path: string, init: { method?: string; query?: Record<string, string>; body?: unknown } = {}): Promise<T> {
  const url = new URL(TOKEN_SERVER + path);
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url.toString(), {
    method: init.method ?? "GET",
    headers: { ...authHeaders, ...(init.body ? { "Content-Type": "application/json" } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(res.status, json.error ?? `Token server error (${res.status})`);
  return json;
}

// ---- shapes we actually read (everything else in the payloads is ignored)
export interface UserSummary {
  id: number;
  /** Own row only (2026-11-05): an email/password member who has not tapped the link yet. They
   *  browse freely; doing anything needs the email verified (lib/verifyEmail.ts). */
  needs_email_verification?: boolean;
  /** Steve, 2026-10-05: "(BBBB) Bingg Bongg Battle Badge" — battles completed, counted one by
   *  one ("just add the battles in real time… just count up one by one"). 0 = no badge yet. */
  battle_badge?: number;
  /** Steve, 2026-10-05: days battled in a row, and the flames (free days) banked with them —
   *  one flame for every 30 days kept. Server-computed; see Users::extendStreak. */
  battle_streak?: number;
  battle_flames?: number;
  /** Steve, 2026-10-29: a VIP Referral Member wears the gold "👑 VIP Referrer" pill on their
   *  profile. 0/1, "0"/"1" or a boolean — read it with isVipReferrer() (lib/referral.ts). */
  is_vip_referrer?: number | string | boolean;
  /** Partnership Program (2026-11-27): an active partner or partner's member, inside their dates, while the
   *  program is on. fetchUserDetails / fetchMyUserDetails; older servers omit it (= false). isBbPartner(). */
  is_bb_partner?: boolean | number | string;
  fullname?: string;
  username?: string;
  profile_image?: string;
  /** Steve, 2026-10-11 (direct messages): the chat identity string the phones key every
   *  Firestore conversation off. Returned by the API for any member — it is NOT one of the
   *  self-only hidden fields — and is what lib/dm.ts builds conversationId from. */
  identity?: string;
  is_verified?: number;
  /** Steve, 2026-11-08: 1 when the member was active in the last 15 minutes. The backend
   *  appends it to every user object; Avatar (components/Common.tsx) draws the green dot. */
  is_online?: number;
  /** fetchOnlineNowMembers: live right now, and the room (Steve, 2026-11-08 Live box). */
  is_live?: number;
  live_room_name?: string | null;
  country_flag?: string;
  /** IANA zone for this member's local time on the feed's hold menu (Steve, 2026-10-25): the
   *  zone their device reported, else their profile country's. */
  local_timezone?: string;
  bio?: string;
  country?: string;
  /** "Country you're from" (2026-11-23): null/missing = the same as where they live. */
  from_country?: string | null;
  total_followers?: number;
  total_followings?: number;
  total_likes?: number;
  coin_wallet?: number;
  no_redeem_wallet?: number;
  /** FBBs (free BBs = the dead coins), own row only (part of no_redeem_wallet). */
  test_coins?: number;
  /** BBs the member bought (no_redeem_wallet - dead - points), own row only. The Wallet shows
   *  BBs and FBBs as two lines (Steve, 2026-11-10); absent => no_redeem_wallet - test_coins. */
  paid_coins?: number;
  redeem_wallet?: number;
  cash_wallet?: number;
  is_following?: boolean | number;
  /** The category ids this member marked as favourites, comma separated — the same CSV the
   *  phones read off their own row (CategoryFragment.initFav). Only ever set on your own user. */
  fav_cats?: string;
  auth_token?: string;
  /** Country Battle v2 (Steve, 2026-11-03): the member's DAILY 1st/2nd/3rd badges newest first
   *  (max 10) and their lifetime counts; on the signed-in member's own row only, whether they may
   *  see test battles and whether the 7:55 PM reminder is on. `country_battle_id` is always null
   *  now (the v1 bullseye is gone). */
  country_battle_id?: number | null;
  country_battle_badges?: { place: number; country?: string; date?: string; date_label?: string; day_id?: number; month_label?: string; battle_id?: number }[] | null;
  country_battle_badge_counts?: { first: number; second: number; third: number } | null;
  country_battle_tester?: boolean | number;
  country_battle_reminders?: boolean | number;
}

export interface Post {
  id: number;
  user_id: number;
  video?: string;
  thumbnail?: string;
  description?: string;
  hashtags?: string;
  likes?: number;
  views?: number;
  total_comments?: number;
  vote_count?: number;
  is_post_liked?: boolean | number;
  created_at?: string;
  /** Where the video was uploaded from — a name, or on some older posts a 2-letter code. */
  country?: string | null;
  user?: UserSummary;
  /** Steve, 2026-10-13: what the (C) button copies for this video. */
  share_url?: string;
  /** Non-null only when the poster pasted a link onto this video — drives the "Link" tab.
   *  The server also sends null when the linked video has since been deleted, so a tab is
   *  never drawn for something that would open nothing. */
  linked_video?: { id: number; thumbnail?: string; user_name?: string; url?: string } | null;
  /** The song on this video. fetchPosts has always eager-loaded it. `sound` is the audio file,
   *  `title` the name members see. (This was typed `sound_title` until 2026-11-16 — that is only
   *  the uploadPost PARAM name; tbl_sound's column is `title`, so the turning-record row always
   *  searched for nothing.) */
  sound?: Sound | null;
  sound_id?: number | null;
  /** Duet / Stitch (Steve, 2026-11-16). `can_duet` existed before; a missing `can_stitch` counts
   *  as allowed. `remix_of` is set on a duet or stitch and names the original. */
  can_duet?: number | null;
  can_stitch?: number | null;
  remix_type?: "duet" | "stitch" | null;
  remix_post_id?: number | null;
  remix_of?: { type: "duet" | "stitch"; id: number; user_id: number; user_name?: string; thumbnail?: string } | null;
  /** Automatic captions (Steve, 2026-11-16). `auto_captions` is a JSON STRING of
   *  [{"s":1.02,"e":3.25,"t":"words"}] in seconds; missing fields mean no captions. Not the same
   *  thing as the creator's own typed coloured `captions`. */
  auto_captions?: string | null;
  /** "Search · <topic>" under the video (2026-11-20): a 2-5 word search phrase the server writes once per video; null = no bar. */
  search_topic?: string | null;
  auto_captions_status?: "queued" | "working" | "done" | "none" | "failed" | "off" | null;
  auto_captions_lang?: string | null;
  auto_captions_on?: number | null;
  /** "video" (default) | "text" | "slideshow" — the last two are rendered to an mp4 on the device. */
  post_kind?: string | null;
  /** 1-10 heart rating (Steve, 2026-11-16). All three can be missing on an older server, and
   *  `rating_avg` arrives as a STRING from raw-row endpoints — always read it through Number().
   *  `my_rating` 0 = not rated by the caller. */
  rating_avg?: number | string | null;
  rating_count?: number | string | null;
  my_rating?: number | string | null;
  /** 0 = the creator turned reposting off (the Repost row is hidden). */
  allow_repost?: number | null;
  /** Creators and money (Steve, 2026-11-17): set when the viewer may not watch this post yet —
   *  `video` is then "" and must never be played (show the locked card). */
  locked?: PostLock | null;
  /** Set on any episode of a paid video series. */
  /** Steve, 2026-12-01: the room this video's creator is live in right now, or null. */
  creator_live_room?: string | null;
  series_info?: { id: number; title: string; episode_no: number; episodes_count: number } | null;
}

export type PostLock =
  | { reason: "subscribers"; creator_id: number; sub_price_bbs: number }
  | { reason: "series"; creator_id: number; episode_no?: number; series: {
      id: number; title: string; pricing: "series" | "episode" | "both" | "free"; series_price_bbs?: number | null;
      episode_price_bbs?: number | null; first_episode_free?: number; free_for_subscribers?: number; episodes_count?: number } };

/** The like's 1-10 rating (Steve, 2026-11-16). Sending again changes it; unliking (dislikePost)
 *  deletes it on the server. Returns the post's new average, or null on ANY failure — callers
 *  ignore that silently, because until the backend is deployed the route does not exist and the
 *  like itself must still work. */
export async function ratePost(userId: number, postId: number, rating: number): Promise<{ my_rating: number; rating_avg: number; rating_count: number } | null> {
  try {
    const res = await post<{ post_id?: number; my_rating?: number | string; rating_avg?: number | string; rating_count?: number | string }>(
      "ratePost", { user_id: userId, post_id: postId, rating });
    if (!res.status || !res.data) return null;
    const d = res.data;
    return { my_rating: Number(d.my_rating ?? rating) || rating, rating_avg: Number(d.rating_avg ?? 0) || 0, rating_count: Number(d.rating_count ?? 0) || 0 };
  } catch {
    return null;
  }
}

/** A row of tbl_sound: an admin library song, or a member's "Original sound by ...". */
export interface Sound {
  id?: number;
  title?: string | null;
  sound?: string | null;
  singer?: string | null;
  image?: string | null;
  duration?: string | null;
  video_count?: number | null;
}

/** The posts that use one sound, newest first, and the sound itself. */
export async function fetchPostsBySound(soundId: number, start: number, count: number, myUserId?: number | null): Promise<{ sound: Sound | null; posts: Post[] }> {
  const res = await post<Post[]>("fetchPostsBySound", { sound_id: soundId, start, count, ...(myUserId ? { my_user_id: myUserId } : {}) });
  if (!res.status) throw new Error(res.message || "That sound isn't available.");
  return { sound: (res.sound as Sound | undefined) ?? null, posts: Array.isArray(res.data) ? res.data : [] };
}

/** Is Duet / Stitch allowed on this post? A missing flag means yes. */
export function remixAllowed(p: Post | null | undefined, type: "duet" | "stitch"): boolean {
  if (!p) return false;
  const v = type === "duet" ? p.can_duet : p.can_stitch;
  return v === undefined || v === null || Number(v) !== 0;
}

export interface LiveStream {
  room_name: string;
  started_at?: string;
  host_user_id: number;
  host_fullname?: string;
  host_username?: string;
  host_profile_image?: string;
  viewers?: number;
  watching_count?: number;
  /** Steve, 2026-10-07: favourites sort to the top of Live Now and the heart filters to them.
   *  The server sends this on every row. */
  is_favourite?: boolean;
  /** Daily Live Badge (Steve, 2026-10-16). 0 none, 1 Bronze, 2 Silver, 3 Gold, 4 Diamond —
   *  today's badge for THIS broadcaster, earned by hosting a live with real viewers in it.
   *  The server also uses it to lift the row up this same list. */
  live_badge_tier?: number;
  live_badge_tier_name?: string;
  live_badge_minutes?: number;
  /** Bingg Bongg Podcast (2026-11-10): this room is a podcast — a "🎙 PODCAST" badge on the card. */
  is_podcast?: boolean | number;
  /** Bingg Bongg Speed Dating (2026-11-28): the room is a speed dating live. */
  is_speed_dating?: boolean | number;
  podcast_id?: number | null;
  podcast_kind?: string | null;
  podcast_title?: string | null;
}

/** Live Section Videos (Steve, 2026-11-12): admin-uploaded videos from @thegoodjudge's account,
 *  listed AFTER every real live on Live Now with a gold FEATURED pill so the section is never
 *  empty. Not a live room: no LiveKit, no gifts (gifts_enabled is always false). */
export interface FeaturedLiveVideo {
  id: number;
  title?: string | null;
  video?: string | null;
  video_url?: string | null;
  thumbnail?: string | null;
  thumbnail_url?: string | null;
  host_user_id: number;
  host_username?: string | null;
  host_fullname?: string | null;
  host_profile_image?: string | null;
  is_featured?: boolean;
  gifts_enabled?: boolean;
  /** Steve, 2026-11-12: the admin can tag a video with one country; the server lists the viewer's own
   *  country's videos first and marks them. */
  country?: string | null;
  for_your_country?: boolean;
}

/** Any failure (including the 404 before the backend deploy) is an empty list — this must never
 *  break Live Now. */
export async function fetchFeaturedLiveVideos(): Promise<FeaturedLiveVideo[]> {
  try {
    const res = await post<FeaturedLiveVideo[]>("fetchFeaturedLiveVideos");
    if (!res.status || !Array.isArray(res.data)) return [];
    return res.data.filter((v) => v && (v.video_url || v.video));
  } catch {
    return [];
  }
}

export interface Gift {
  id: number;
  name?: string;
  image?: string;
  /** The gift's own animation (admin "View Video"). Plays full screen in a live room when sent. */
  video?: string | null;
  /** tbl_gifts stores the price as `votes`; the battle ledgers call it coin_price. */
  votes?: number;
  coin_price?: number;
  /** Set by the client after a send: what the server says was spent ("FBBs gift" / "BBs gift"). */
  paid_with?: "pbb" | "bb" | "mixed" | null;
  /** Eddie, 2026-09-19: "the gift will appear 100 times one after another" — an admin flag on
   *  individual gifts. A 100-coin TapTap gift bursts 100 copies of its own icon instead of one. */
  is_taptap?: boolean;
  /** Rainfall — the same burst falling instead of rising. Mutually exclusive with is_taptap. */
  is_rainfall?: boolean;
  /** Left Hander / Right Hander — the NAME is the side they come FROM, so a Left Hander
   *  travels rightwards. All four effects are mutually exclusive. */
  is_left_hander?: boolean;
  is_right_hander?: boolean;
  /** Surprise — pops batches of 5-10 all over the screen for 5 seconds. The ONE effect whose
   *  count is not the gift's coin price. */
  is_surprise?: boolean;
  /** Universal — each gift picks one of the four sides, so a quarter arrive from each. */
  is_universal?: boolean;
  /** Steve, 2026-10-19: Spot — many at once, each holding one place for 3-5 seconds. */
  is_spot?: boolean;
}
export function giftPrice(g: Gift): number {
  return Number(g.coin_price ?? g.votes ?? 0);
}

export interface CoinPlan {
  id: number;
  coin_amount?: number;
  coins?: number;
  price?: number;
  amount?: number;
  currency?: string;
}

export function displayName(u?: Partial<UserSummary> | null): string {
  if (!u) return "Member";
  return (u.fullname && u.fullname.trim()) || (u.username && u.username.trim()) || "Member";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ------------------------------------------------------------------------- *
 * My Live/Battle Schedule (Steve, 2026-10-06)
 *
 * starts_at is UTC from the server, always. Render it with toLocaleString() and never with a
 * hand-rolled format — members are in every timezone the app sells ads in.
 * ------------------------------------------------------------------------- */

export type ScheduleKind = "live" | "battle";

export interface ScheduleItem {
  id: number;
  user_id: number;
  kind: ScheduleKind;
  battle_type?: string | null;
  note?: string | null;
  /** UTC. */
  starts_at: string;
  opponent_user_id?: number | null;
  /** An accepted battle request is ONE battle written as TWO rows, one per member, sharing this. */
  battle_request_id?: number | null;
  user?: UserSummary | null;
  opponent?: UserSummary | null;
  /** "Remind me" (Steve, 2026-11-03): the signed-in caller has a reminder on this entry. Read it
   *  with isReminded() — a raw row can send it as 0/1 or "1". Absent before the backend deploy. */
  i_reminded?: boolean | number | string;
  /** How many members have a reminder on it. Same on both halves of an accepted battle. */
  reminder_count?: number | string;
}

/** One row of fetchMyScheduleReminders: the full entry plus its owner flattened as `host`. */
export interface ReminderItem extends ScheduleItem {
  host?: {
    id: number;
    username?: string | null;
    fullname?: string | null;
    profile_image?: string | null;
    profile_image_url?: string | null;
    is_live?: boolean | number | string;
    room_name?: string | null;
  } | null;
  reminder_notified?: boolean | number | string;
}

export interface BattleRequestItem {
  id: number;
  from_user_id: number;
  to_user_id: number;
  battle_type: string;
  note?: string | null;
  /** UTC. */
  starts_at: string;
  status: "pending" | "accepted" | "denied";
  from_user?: UserSummary | null;
  to_user?: UserSummary | null;
}

/** The nine battle engines, as the apps name them. */
export const BATTLE_TYPES = [
  "1v1", "2v2", "5-5-5", "Marathon", "Best Out Of", "Virtual", "Hide & Seek", "Solo", "PK Battle",
] as const;

/** A datetime-local input gives local time with no zone; the server wants UTC. */
export function localInputToUtc(value: string): string {
  return new Date(value).toISOString();
}

/** UTC from the server -> the viewer's own local time, in their own locale. */
export function formatScheduleTime(utc: string): string {
  const d = new Date(utc);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
}

/**
 * Lucky numbers + daily horoscope (Steve, 2026-10-09): "for entertainment only so we can bring
 * members to the app on a daily bases."
 *
 * The numbers are STRINGS and must stay strings: "048" is a three digit number and 48 is not,
 * and roughly one draw in ten starts with a zero. Never Number() them.
 *
 * Pass `dateOfBirth` only to set or correct the member's own — the server stores it on the same
 * column the age check reads, so there is nothing else to save.
 */
export type DailyFortune = {
  status: boolean;
  message?: string;
  date?: string;
  lucky_numbers?: Record<string, string>;
  sign?: string | null;
  date_of_birth?: string | null;
  age?: number | null;
  horoscope?: string | null;
  /** Which language the reading actually came back in — "en" when translation was unavailable. */
  horoscope_language?: string;
  disclaimer?: string;
};

export async function fetchDailyFortune(userId: number, dateOfBirth?: string): Promise<DailyFortune> {
  // This endpoint answers at the TOP level rather than nesting under `data`, so the response
  // is read as a whole rather than via res.data.
  //
  // The web has no app-wide language setting — the UI is English only — so the READING is
  // asked for in the BROWSER's language (Steve, 2026-10-10: translate the reading too). "fr-FR"
  // becomes "fr"; Google wants the base code. If the server has no translate key it returns
  // English and says so in horoscope_language.
  const browserLanguage = (navigator.language || "en").split("-")[0].toLowerCase();
  const res = await post("fetchDailyFortune", {
    user_id: userId,
    language: browserLanguage,
    ...(dateOfBirth ? { date_of_birth: dateOfBirth } : {}),
  });
  return res as unknown as DailyFortune;
}

export async function fetchUserSchedule(userId: number, myId?: number) {
  const res = await post<ScheduleItem[]>("fetchUserSchedule", {
    user_id: userId,
    ...(myId ? { my_user_id: myId } : {}),
  });
  return res.data ?? [];
}

export async function fetchUpcomingSchedules(myId: number, kind?: ScheduleKind) {
  const res = await post<ScheduleItem[]>("fetchUpcomingSchedules", {
    my_user_id: myId,
    user_id: myId,
    ...(kind ? { kind } : {}),
  });
  return res.data ?? [];
}

export async function addSchedule(input: {
  myId: number;
  kind: ScheduleKind;
  startsAtUtc: string;
  battleType?: string;
  note?: string;
}) {
  return post("addSchedule", {
    user_id: input.myId,
    my_user_id: input.myId,
    kind: input.kind,
    starts_at: input.startsAtUtc,
    battle_type: input.battleType,
    note: input.note,
  });
}

export async function deleteSchedule(myId: number, scheduleId: number) {
  return post("deleteSchedule", { my_user_id: myId, user_id: myId, schedule_id: scheduleId });
}

/* "Remind me" on scheduled lives and battles (Steve, 2026-11-03: "a one click button reminder for
 * the person who clicked the reminder button and add it to his account. Then he needs to be
 * reminded a few minutes before the battle"). The caller is always the signed-in member (from
 * the headers); my_user_id is sent anyway so the POST body is never empty (the WAF 403s those). */

/** true / 1 / "1" — a raw Eloquent row can send a boolean any of those ways. */
export function apiTrue(v: unknown): boolean {
  return v === true || v === 1 || v === "1" || v === "true";
}
export const isReminded = (item: ScheduleItem) => apiTrue(item.i_reminded);
export const reminderCount = (item: ScheduleItem) => Number(item.reminder_count ?? 0) || 0;

/** The button shows only on someone else's entry that has not started yet. */
export function canRemind(item: ScheduleItem, myId?: number | null): boolean {
  if (myId != null && (Number(item.user_id) === myId || Number(item.opponent_user_id) === myId)) return false;
  const t = new Date(item.starts_at).getTime();
  return Number.isFinite(t) && t > Date.now();
}

export interface ReminderResult { schedule_id: number; reminded: boolean; reminder_count: number }

export async function setScheduleReminder(myId: number, scheduleId: number, on: boolean) {
  return post<ReminderResult>("setScheduleReminder", {
    my_user_id: myId, schedule_id: scheduleId, on: on ? 1 : 0,
  });
}

export async function fetchMyScheduleReminders(myId: number) {
  const res = await post<ReminderItem[]>("fetchMyScheduleReminders", { my_user_id: myId });
  return res.data ?? [];
}

export async function sendBattleRequest(input: {
  myId: number;
  toUserId: number;
  battleType: string;
  startsAtUtc: string;
  note?: string;
}) {
  return post("sendBattleRequest", {
    my_user_id: input.myId,
    to_user_id: input.toUserId,
    battle_type: input.battleType,
    starts_at: input.startsAtUtc,
    note: input.note,
  });
}

export async function fetchMyBattleRequests(myId: number) {
  const res = await post<BattleRequestItem[]>("fetchMyBattleRequests", {
    my_user_id: myId, user_id: myId,
  });
  return { incoming: res.data ?? [], sent: ((res as unknown as { sent?: BattleRequestItem[] }).sent) ?? [] };
}

export async function respondToBattleRequest(myId: number, requestId: number, accept: boolean) {
  return post("respondToBattleRequest", {
    my_user_id: myId, user_id: myId, battle_request_id: requestId, accept: accept ? 1 : 0,
  });
}

// --- Birthday Page (Steve, 2026-10-20) --------------------------------------------------

export type BirthdayMember = {
  user_id: number;
  fullname?: string;
  username?: string;
  profile_image?: string;
  is_me?: boolean;
  already_wished?: boolean;
};

export type BirthdayList = {
  date?: string;
  flower_coins?: number;
  invite_text?: string;
  /** The member's OWN birthday, or null when they have not saved one. */
  my_birthday?: string | null;
  members?: BirthdayMember[];
};

export type BirthdayWish = {
  id: number;
  /** "wish" (free) or "flower" (100 coins). */
  kind?: string;
  coins?: number;
  sender_user_id?: number;
  fullname?: string;
  username?: string;
  profile_image?: string;
};

export type BirthdayWishes = {
  total_wishes?: number;
  total_flowers?: number;
  total_coins?: number;
  wishes?: BirthdayWish[];
};

export async function fetchTodaysBirthdays(myId: number) {
  const res = await post<BirthdayList>("fetchTodaysBirthdays", { my_user_id: myId });
  return res.data ?? null;
}

/** Free, once per sender per birthday. The server enforces the once — this only reports. */
export async function sendBirthdayWish(myId: number, recipientUserId: number) {
  return post("sendBirthdayWish", { my_user_id: myId, recipient_user_id: recipientUserId });
}

/** 100 coins, uncapped — a member may send flowers as often as they want to pay for. */
export async function sendBirthdayFlowers(myId: number, recipientUserId: number) {
  return post("sendBirthdayFlowers", { my_user_id: myId, recipient_user_id: recipientUserId });
}

/**
 * Who wished ME, and what they sent.
 *
 * markSeen is deliberately left off by the page: it must keep showing everything for ever.
 * Only the (not yet built) login pop-ups should stamp them seen.
 */
export async function fetchMyBirthdayWishes(myId: number) {
  const res = await post<BirthdayWishes>("fetchMyBirthdayWishes", {
    my_user_id: myId,
    unseen_only: 0,
    mark_seen: 0,
  });
  return res.data ?? null;
}

// --- Reporting (Steve, 2026-10-20) --------------------------------------------------------

export type ReportReason = { id: number; reason: string };

/**
 * The reason list an admin maintains, straight off the settings payload the phones already
 * read. Fetched rather than hardcoded so a reason added in the admin panel appears on the web
 * without a deploy.
 */
export async function fetchReportReasons(): Promise<ReportReason[]> {
  try {
    const res = await post<unknown>("fetchSettings", {});
    const data = (res as { data?: { report_reasons?: ReportReason[] } }).data;
    return data?.report_reasons ?? [];
  } catch {
    return [];
  }
}

/**
 * Report a member.
 *
 * `user_id` is the person being REPORTED — not the reporter. The web previously sent the
 * signed-in member's own id here and the reported member as `to_user_id`, which the endpoint
 * does not read at all, so every web report was filed against the person who clicked Report.
 * It also sent no description, which the server requires, so the report was rejected and the
 * member thanked anyway. Both fixed 2026-10-20.
 *
 * `post_id` is optional and names the video the complaint is about, so an admin can watch the
 * thing being complained about instead of guessing.
 */
export async function reportUser(input: {
  reportedUserId: number;
  reason: string;
  description: string;
  postId?: number;
  /** Bingg Bongg Podcast (2026-11-10): the episode the complaint is about. */
  podcastEpisodeId?: number;
}) {
  return post("reportUser", {
    user_id: input.reportedUserId,
    reason: input.reason,
    description: input.description,
    ...(input.postId ? { post_id: input.postId } : {}),
    ...(input.podcastEpisodeId ? { podcast_episode_id: input.podcastEpisodeId } : {}),
  });
}

/**
 * Report a VIDEO.
 *
 * A post report, the same kind both phones file when a member reports from the feed — the
 * reported clip is recorded against the report itself, so an admin watches the actual video
 * rather than guessing. The web had no way to report a video at all until 2026-10-20; only a
 * profile could be reported.
 */
export async function reportPost(input: { postId: number; reason: string; description: string }) {
  return post("reportPost", {
    post_id: input.postId,
    reason: input.reason,
    description: input.description,
  });
}

// ---- Comments on a video (Steve, 2026-10-21) --------------------------------------------------
// The web had no comments at all until now — no list, no box, nothing on a video — while both
// phones have had them since the app shipped. Added here together with spoken comments ("Yes add
// the web too"), so the three platforms finally show the same thing under a video.
//
// A comment row is a row of tbl_comments, which the server serialises with the SAME shape it uses
// for a post (see FetchPosts.Data on Android — one class for both). Only the fields a comment
// actually carries are typed here.
export interface VideoComment {
  id: number;
  post_id?: number;
  user_id?: number;
  comment?: string;
  created_at?: string;
  user?: UserSummary;
  /** A sticker comment: the row carries a sticker instead of (or beside) text. */
  sticker_url?: string | null;
  /** Steve, 2026-10-21: "build the text to speech comments" — set when the member picked a
   *  voice and the server spoke their typed text with Google TTS. Already an absolute URL
   *  (Comments::getVoiceUrlAttribute), so it is played as-is rather than through mediaUrl. */
  voice_url?: string | null;
  voice_type?: string | null;
  /** Steve, 2026-11-16: a photo, video or recorded voice message attached to the comment.
   *  media_url / media_thumbnail_url are already absolute. A voice message ALSO fills voice_url
   *  (voice_type "recorded") for older phones; show it once, as the voice-message player. */
  /** Steve, 2026-11-17: the creator's one pinned comment (0/1). fetchPostComments sends it first. */
  is_pinned?: number | null;
  media_type?: "photo" | "video" | "voice" | null;
  media_url?: string | null;
  media_thumbnail_url?: string | null;
  media_duration?: number | null;
  media_width?: number | null;
  media_height?: number | null;
}

/** The four voices a comment can be spoken in — the same presets Text to Voice ships, so a
 *  member who has used that recognises them. `null` is "don't speak it", which is the default. */
export const COMMENT_VOICES: { key: string; label: string }[] = [
  { key: "male_deep", label: "🗣️ Man" },
  { key: "female_soft", label: "🗣️ Woman" },
  { key: "robot", label: "🤖 Robot" },
  { key: "chipmunk", label: "🐿️ Chipmunk" },
];

export async function fetchPostComments(postId: number, start = 0, count = 20, myId?: number) {
  const res = await post<VideoComment[]>("fetchPostComments", {
    post_id: postId,
    start,
    count,
    my_user_id: myId,
  });
  return Array.isArray(res.data) ? res.data : [];
}

/**
 * Add a comment. With `voiceType` set the server runs the typed text through Google TTS and
 * stores the mp3 alongside it, and the row comes back with a voice_url to play.
 *
 * `language` is the viewer's own app language as a BARE code ("en", "id", "fil") — the server
 * resolves it to a full locale. Sending a region-qualified code instead makes it miss the voice
 * table and fall back to an English voice, silently.
 *
 * The caller gets the whole response, not just the row: when the server refuses to SPEAK a
 * comment (a banned word, or too long to read out) it answers status:false with the sentence
 * meant to be shown, and the comment is not saved.
 */
export async function addCommentOnPost(input: {
  postId: number;
  userId: number;
  comment: string;
  voiceType?: string | null;
  language?: string;
  /** Steve, 2026-10-21: "Add the sticker picker to the web." The picked sticker's stored path,
   *  sent raw exactly as the phones send it. The server takes a comment with text, a sticker, or
   *  both (`comment` is required_without:sticker_url), and a sticker has nothing to speak, so a
   *  voice never rides along with one. */
  stickerUrl?: string | null;
  /** A photo / video / voice message already uploaded (lib/commentMedia uploadPending). */
  media?: {
    media_type: string;
    media_path: string;
    media_thumbnail?: string;
    media_duration?: number;
    media_width?: number;
    media_height?: number;
  } | null;
}) {
  const voiceType = input.media?.media_type === "voice" ? null : input.voiceType;
  return post<VideoComment>("addCommentOnPost", {
    post_id: input.postId,
    user_id: input.userId,
    comment: input.comment || undefined,
    sticker_url: input.stickerUrl || undefined,
    voice_type: voiceType || undefined,
    language: voiceType ? input.language || "en" : undefined,
    ...(input.media ?? {}),
  });
}

export async function deleteComment(myId: number, commentId: number) {
  return post("deleteComment", { user_id: myId, comment_id: commentId });
}
