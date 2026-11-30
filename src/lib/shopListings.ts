// Bingg Bongg Shop — link listings (Steve, 2026-11-29: "Yes bring it back, seller keeps their own link").
// Bingg Bongg is only the host: a seller posts an item (video, up to 7 photos, description, price) with their OWN link
// to a big online store of their country. Shoppers tap "Buy on <store>" and buy there. Paid per day, up front, from the
// Cash Account: launch promotion $0.25/day, 30 days up front, no end date (Steve 2026-11-30); renewals the same. Nothing
// renews by itself. Server: ShopListingController. NOT the marketplace (lib/shop.ts, OFF).
import { useEffect, useState } from "react";
import { API_BASE, currentAuthHeaders, post } from "./api";

export interface ShopListingSettings {
  enabled: boolean;
  available_here: boolean;
  country_code: string;
  special_active: boolean;
  special_price_per_day: number;
  special_days: number;
  special_total: number;
  special_ends_at: string | null;
  standard_price_per_day: number;
  standard_days: number;
  standard_total: number;
  renew_price_per_day?: number;
  renew_days?: number;
  renew_total?: number;
  max_images: number;
  max_video_seconds: number;
  stores: { key: string; name: string }[];
}

export interface ShopListing {
  id: number;
  title: string;
  description: string;
  price: number | null;
  currency: string | null;
  store_key: string;
  store_name: string;
  link: string;
  video: string | null;
  images: string[];
  country_code: string;
  created_at: string | null;
  seller: { id: number; username: string; fullname: string; profile_image: string | null } | null;
  // Only on the seller's own items:
  status?: string;
  is_live?: boolean;
  plan?: "special" | "standard";
  locked?: boolean;
  ends_at?: string | null;
  days_left?: number;
  can_renew?: boolean;
  total_paid?: number;
  views?: number;
  clicks?: number;
  moderation_reason?: string | null;
}

let enabledCache: { v: boolean; at: number } | null = null;

export async function fetchShopListingSettings(myUserId?: number | null, country?: string | null): Promise<ShopListingSettings | null> {
  try {
    const r = await post<ShopListingSettings>("fetchShopListingSettings", { my_user_id: myUserId || undefined, country: country || undefined });
    if (r.status && r.data) {
      enabledCache = { v: !!r.data.enabled, at: Date.now() };
      return r.data;
    }
  } catch { /* shown as "not open" */ }
  return null;
}

/** The directory tile: shown only while the shop switch is on. */
export function useShopListingsEnabled(): boolean {
  const [on, setOn] = useState(enabledCache?.v ?? false);
  useEffect(() => {
    let live = true;
    if (enabledCache && Date.now() - enabledCache.at < 5 * 60_000) return;
    void fetchShopListingSettings().then((s) => { if (live) setOn(!!s?.enabled); });
    return () => { live = false; };
  }, []);
  return on;
}

export async function fetchShopListings(p: { myUserId?: number | null; country?: string | null; storeKey?: string; q?: string; sellerId?: number; start?: number }): Promise<ShopListing[]> {
  const r = await post<ShopListing[]>("fetchShopListings", {
    my_user_id: p.myUserId || undefined, country: p.country || undefined, store_key: p.storeKey || undefined,
    q: p.q || undefined, user_id: p.sellerId || undefined, start: p.start ?? 0, limit: 20,
  });
  return r.status && Array.isArray(r.data) ? r.data : [];
}

export async function fetchShopListing(id: number, myUserId?: number | null): Promise<ShopListing | null> {
  const r = await post<ShopListing>("fetchShopListing", { listing_id: id, my_user_id: myUserId || undefined });
  return r.status && r.data ? r.data : null;
}

export async function recordShopListingClick(id: number, myUserId?: number | null): Promise<string | null> {
  try {
    const r = await post<{ link: string }>("recordShopListingClick", { listing_id: id, my_user_id: myUserId || undefined });
    return r.status && r.data ? r.data.link : null;
  } catch { return null; }
}

export async function fetchMyShopListings(myUserId: number): Promise<{ items: ShopListing[]; cash: number }> {
  const r = await post<ShopListing[]>("fetchMyShopListings", { my_user_id: myUserId });
  const cash = Number((r as unknown as { cash_balance?: number }).cash_balance ?? 0);
  return { items: r.status && Array.isArray(r.data) ? r.data : [], cash };
}

export interface ShopResult { ok: boolean; message: string; reason?: string; item?: ShopListing }

export async function renewShopListing(myUserId: number, id: number): Promise<ShopResult> {
  const r = await post<ShopListing>("renewShopListing", { my_user_id: myUserId, listing_id: id });
  return { ok: !!r.status, message: r.message || "", reason: (r as unknown as { reason?: string }).reason, item: r.data ?? undefined };
}

export async function deleteShopListing(myUserId: number, id: number): Promise<ShopResult> {
  const r = await post("deleteShopListing", { my_user_id: myUserId, listing_id: id });
  return { ok: !!r.status, message: r.message || "" };
}

/** Multipart create with progress (XMLHttpRequest: fetch cannot report upload progress). */
export function createShopListing(
  fields: { myUserId: number; title: string; description: string; price?: string; currency?: string; storeKey: string; link: string },
  video: File,
  images: File[],
  onProgress?: (fraction: number) => void,
): Promise<ShopResult> {
  return new Promise((resolve) => {
    const form = new FormData();
    form.append("my_user_id", String(fields.myUserId));
    form.append("title", fields.title);
    form.append("description", fields.description);
    if (fields.price) form.append("price", fields.price);
    if (fields.currency) form.append("currency", fields.currency);
    form.append("store_key", fields.storeKey);
    form.append("link", fields.link);
    form.append("video", video);
    images.slice(0, 7).forEach((f, i) => form.append(`image_${i + 1}`, f));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", API_BASE + "createShopListing", true);
    for (const [k, v] of Object.entries(currentAuthHeaders())) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
    xhr.onload = () => {
      let body: { status?: boolean; message?: string; reason?: string; data?: ShopListing } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* status check below */ }
      if (xhr.status === 413) resolve({ ok: false, message: "The video is too big. Please use a shorter video (60 seconds or less)." });
      else resolve({ ok: !!body.status, message: body.message || (xhr.status >= 400 ? `Server error (${xhr.status})` : ""), reason: body.reason, item: body.data });
    };
    xhr.onerror = () => resolve({ ok: false, message: "The upload did not finish. Check your connection and try again." });
    xhr.send(form);
  });
}

/** Local currency by the seller's country, for the price field. */
export function currencyFor(cc: string): string {
  return ({ PH: "PHP", ID: "IDR", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD" } as Record<string, string>)[cc] || "USD";
}

export function formatItemPrice(price: number | null, currency: string | null): string {
  if (price === null || price === undefined) return "";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD", maximumFractionDigits: currency === "IDR" ? 0 : 2 }).format(price);
  } catch {
    return `${currency || ""} ${price}`;
  }
}

/** Duration of a picked video in seconds (0 when the browser can't tell). */
export function videoSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { const d = v.duration; URL.revokeObjectURL(url); resolve(Number.isFinite(d) ? d : 0); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
    v.src = url;
  });
}

/** Inside the Android/iOS app's own web view. Money goes into the Cash Account on the WEBSITE only (Steve,
 *  2026-11-29: "Members will have to deposit money from our website to their cash account"), so the apps show the
 *  words, never a payment link. */
export function inAppWebView(): boolean {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  return /; wv\)/.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));
}

/** Website only: opens the Cash Account deposit (same as Photos / Video Ads). */
export async function openCashDeposit(myUserId: number): Promise<string | null> {
  const r = await post<unknown>("startAdCashDepositSession", { my_user_id: myUserId }).catch(() => null);
  const url = (r as { url?: string } | null)?.url;
  if (url) { window.open(url, "_blank", "noopener"); return null; }
  return (r as { message?: string } | null)?.message || "The deposit page did not open. Please try again.";
}

/** The store's logo (public/shop-logos/<key>.png, 128 px). */
export function storeLogo(key: string): string {
  return `/shop-logos/${key}.png`;
}

/** Same rule as the server: no web address, short link or e-mail in the title/description — the one product link
 *  goes in the box next to the store logo (Steve, 2026-11-29: "do not allow any other links on Bingg Bongg"). */
export function textHasLink(t: string): boolean {
  if (!t) return false;
  if (/(https?:|ftp:|www\.|:\/\/)/i.test(t)) return true;
  return /\b[a-z0-9-]{2,}(\.[a-z0-9-]{2,})*\.(com|net|org|ph|id|co|uk|ca|au|us|io|to|ly|gl|me|shop|store|link|app|site|online|xyz|info|biz|page|gg|tv|cc|sg|my|th|vn)(\.[a-z]{2})?(\/|\b)/i.test(t);
}
