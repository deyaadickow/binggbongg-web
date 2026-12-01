// Bingg Bongg Night popup (Steve, 2026-11-30): "Bingg Bongg Night Banner appears and disappears before i can read it.
// If you can put an "Ok" on it that will be good, That will mean they have to read it and they will have click ok to
// delete it." A popup over the whole app that stays until OK — once a day before the Night, and once more if a Night
// host goes live later that day (then with Join). Draws nothing unless the Community switch is on.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../lib/i18n";
import { useSession } from "../lib/session";
import { hostName, localTime, untilText, useCommunityNight } from "../lib/community";

const KEY = "bb_night_popup_ok";

export function NightBanner() {
  const { t } = useT();
  const nav = useNavigate();
  const { user } = useSession();
  const { night, now } = useCommunityNight();
  const today = new Date().toLocaleDateString("en-CA");
  const [ok, setOk] = useState(() => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } });
  if (!user) return null;
  if (!night || !night.night_enabled || !night.starts_at) return null;
  const liveNow = night.is_live && !!night.room_name;
  const key = `${today}|${liveNow ? "live" : "pre"}`;
  if (ok === key || ok === `${today}|live`) return null;
  const done = () => { try { localStorage.setItem(KEY, key); } catch { /* hidden for this visit anyway */ } setOk(key); };
  const join = () => { done(); nav(`/live/${encodeURIComponent(night.room_name!)}`); };
  return (
    <div className="night-pop-backdrop" role="dialog" aria-modal="true" aria-label={t("cn_banner_title")}>
      <div className={`night-pop${liveNow ? " is-live" : ""}`}>
        <div className="night-pop-ico" aria-hidden>{liveNow ? "🔴" : "🎉"}</div>
        <div className="night-pop-title">{t("cn_banner_title")}</div>
        <div className="night-pop-text">{liveNow ? t("cn_live_now", hostName(night)) : t("cn_banner_daily", localTime(night.starts_at))}</div>
        {!liveNow && <div className="night-pop-more">{night.is_now ? t("cn_starting_now") : t("cn_starts_in", untilText(night.starts_at, now))}</div>}
        <div className="night-pop-btns">
          {liveNow && <button type="button" className="night-pop-join" onClick={join}>{t("cn_join")}</button>}
          <button type="button" className={liveNow ? "night-pop-ok ghost" : "night-pop-ok"} onClick={done} autoFocus>OK</button>
        </div>
      </div>
    </div>
  );
}
