// Bingg Bongg Night banner, top of the For You feed (Steve, 2026-11-30). Before: the time in the member's own
// clock + a countdown, tap = /welcome (what it is). While a Night host is live: "LIVE NOW", tap = the live.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../lib/i18n";
import { hostName, localTime, untilText, useCommunityNight } from "../lib/community";

export function NightBanner() {
  const { t } = useT();
  const nav = useNavigate();
  const { night, now } = useCommunityNight();
  // Steve, 2026-11-30: "there is nothing to make it go away" — ✕ hides it for the rest of the day.
  const today = new Date().toLocaleDateString("en-CA");
  const [closed, setClosed] = useState(() => { try { return localStorage.getItem("bb_night_closed_on") === today; } catch { return false; } });
  if (closed) return null;
  if (!night || !night.night_enabled || !night.starts_at) return null;
  const liveNow = night.is_live && !!night.room_name;
  const open = () => nav(liveNow ? `/live/${encodeURIComponent(night.room_name!)}` : "/welcome");
  const close = () => { try { localStorage.setItem("bb_night_closed_on", today); } catch { /* still hidden now */ } setClosed(true); };
  return (
    <div className="night-banner-wrap">
    <button type="button" onClick={open} className={`prelaunch-banner night-banner${liveNow ? " is-live" : ""}`}>
      <span className="pl-ico" aria-hidden>{liveNow ? "🔴" : "🎉"}</span>
      <span className="pl-text">
        <b>{t("cn_banner_title")}</b>
        {liveNow ? t("cn_live_now", hostName(night)) : t("cn_banner_daily", localTime(night.starts_at))}
        {!liveNow && <span className="pl-more">{night.is_now ? t("cn_starting_now") : t("cn_starts_in", untilText(night.starts_at, now))}</span>}
      </span>
      <span className="pl-chev" aria-hidden>{liveNow ? t("cn_join") : "›"}</span>
    </button>
    <button type="button" className="night-banner-x" aria-label="Close" onClick={close}>✕</button>
    </div>
  );
}
