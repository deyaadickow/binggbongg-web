// The new-member first screen (Steve, 2026-11-30: "change the first screen"). Replaces the Feature Videos page as
// the first landing: people first — Bingg Bongg Night (if on), who is live right now, go live yourself, and the
// feature videos one tap away.
import { Link, useNavigate } from "react-router-dom";
import { useT } from "../lib/i18n";
import { hostName, localTime, untilText, useCommunityNight } from "../lib/community";
import { inviteUrlFor } from "../lib/invite";
import { useSession } from "../lib/session";
import { useState } from "react";
import { PageTitle } from "../components/PageTitle";

export function WelcomePage() {
  const { t } = useT();
  const nav = useNavigate();
  const { night, now } = useCommunityNight();
  const { user } = useSession();
  const link = inviteUrlFor(user?.username);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (!link) return;
    const text = t("wl_bring_share_text");
    try {
      if (navigator.share) { await navigator.share({ title: "Bingg Bongg", text, url: link }); return; }
    } catch { return; /* closed the share sheet */ }
    try { await navigator.clipboard.writeText(`${text} ${link}`); setCopied(true); } catch { /* shown below */ }
  };
  const nightOn = !!night?.night_enabled && !!night.starts_at;
  const nightLive = nightOn && !!night?.is_live && !!night?.room_name;
  const liveCount = night?.live_count ?? 0;
  return (
    <div className="page welcome-page">
      {/* Steve, 2026-11-30: a back arrow and an "OK" to go back to what he was doing. */}
      <PageTitle backTo="/">{""}</PageTitle>
      <h1 className="welcome-title">{t("wl_title")}</h1>
      <p className="welcome-sub">{t("wl_sub")}</p>

      {nightOn && night && (
        <div className="prelaunch-card welcome-night">
          <div className="big">{"🎉 "}{t("wl_night_title", localTime(night.starts_at))}</div>
          <div>{t("wl_night_body")}</div>
          {nightLive ? (
            <button className="btn gold" onClick={() => nav(`/live/${encodeURIComponent(night.room_name!)}`)}>{"🔴 "}{t("wl_night_live", hostName(night))}</button>
          ) : (
            <div className="welcome-count">{night.is_now ? t("cn_starting_now") : t("cn_starts_in", untilText(night.starts_at, now))}</div>
          )}
        </div>
      )}

      <div className="prelaunch-card">
        <div className="big">{"🔴 "}{liveCount > 0 ? t("wl_live_count", liveCount) : t("wl_live_none")}</div>
        <div className="welcome-btns">
          {liveCount > 0 && <Link to="/live" className="btn gold">{t("wl_see_live")}</Link>}
          <Link to="/go-live" className="btn">{t("wl_go_live")}</Link>
        </div>
        <div className="welcome-note">{t("wl_go_live_note")}</div>
      </div>

      {/* Steve, 2026-11-30: "Tell them to bring all their follower from other social media platforms to support you." */}
      <div className="prelaunch-card">
        <div className="big">{"📣 "}{t("wl_bring_title")}</div>
        <div>{t("wl_bring_body")}</div>
        {link && (
          <div className="welcome-btns">
            <button className="btn gold" onClick={share}>{t("wl_bring_share")}</button>
            {copied && <span className="welcome-note">{t("wl_bring_copied")}</span>}
          </div>
        )}
      </div>

      <div className="welcome-btns welcome-bottom">
        <Link to="/feature-videos" className="btn">{t("wl_how")}</Link>
        <Link to="/" className="btn gold">{t("wl_start")}</Link>
      </div>
      <div className="welcome-btns welcome-bottom">
        <button type="button" className="btn gold" style={{ minWidth: 140 }}
          onClick={() => (window.history.length > 1 ? nav(-1) : nav("/"))}>OK</button>
      </div>
    </div>
  );
}
