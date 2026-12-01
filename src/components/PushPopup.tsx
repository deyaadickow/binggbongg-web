import { useEffect, useState } from "react";
import { post } from "../lib/api";
import { useSession } from "../lib/session";

/**
 * Steve, 2026-12-01: "When sending this notification do not let it disappear, Please add an X on the bottom right so they
 * can close it after they read it." The phone's own banner can't be kept or given an X, so the server saves each Bingg
 * Bongg Night push and this shows it inside the site until the member taps the X (bottom right).
 */
interface Popup { id: number; title: string; body: string }

export function PushPopup() {
  const { user } = useSession();
  const [p, setP] = useState<Popup | null>(null);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      post<Popup | null>("fetchPushPopup", { my_user_id: user.id })
        .then((r) => { if (alive && r.status && r.data && r.data.id) setP(r.data); })
        .catch(() => undefined);
    };
    const first = window.setTimeout(load, 2500);
    const every = window.setInterval(load, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", load);
    return () => { alive = false; window.clearTimeout(first); window.clearInterval(every); document.removeEventListener("visibilitychange", load); };
  }, [user?.id]);
  if (!p || !user) return null;
  const close = () => {
    void post("closePushPopup", { my_user_id: user.id, popup_id: p.id }).catch(() => undefined);
    setP(null);
  };
  return (
    <div className="pp-back" role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="pp-card">
        <div className="pp-head">
          <img src="/logo_round.png" alt="" className="pp-logo" />
          <span className="pp-title">{p.title}</span>
        </div>
        <div className="pp-body">{p.body}</div>
        <div className="pp-foot">
          <button type="button" className="pp-x" onClick={close} aria-label="Close">✕</button>
        </div>
      </div>
    </div>
  );
}
