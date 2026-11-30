// Steve, 2026-11-30: "He can answer, Accept, Decline, Not Now, Maybe Later." A line sent from Search >
// Online Now ("Would you like to play chess?") shows up for the member it was sent to as a black-and-gold
// card with those 4 buttons. The answer goes back to the sender as a chat message and an instant push
// (server: OnlineLineController::answerOnlineLine). Checked on load, when the tab comes back, and every 45 s.
import { useCallback, useEffect, useState } from "react";
import { post, type UserSummary } from "../lib/api";
import { useSession } from "../lib/session";
import { useT, type StringKey } from "../lib/i18n";
import { Avatar } from "./Common";

interface PendingLine {
  id: number;
  line: string;
  note?: string | null;
  from: { id: number; fullname: string; username: string; profile_image: string | null; country: string };
}

const LINE_TEXT: Record<string, StringKey> = {
  battle: "online_line_battle", chat: "online_line_chat", chess: "online_line_chess", wordsearch: "online_line_wordsearch",
};
const ANSWERS: { key: string; label: StringKey }[] = [
  { key: "accept", label: "online_ans_accept" },
  { key: "decline", label: "online_ans_decline" },
  { key: "not_now", label: "online_ans_not_now" },
  { key: "maybe_later", label: "online_ans_maybe_later" },
];

export function OnlineLinePrompt() {
  const { t } = useT();
  const { user } = useSession();
  const [queue, setQueue] = useState<PendingLine[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!user) return;
    post<PendingLine[]>("fetchPendingOnlineLines", { my_user_id: user.id })
      .then((r) => { if (Array.isArray(r.data)) setQueue(r.data); })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) { setQueue([]); return; }
    load();
    const every = setInterval(load, 45000);
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(every); document.removeEventListener("visibilitychange", onVis); };
  }, [user, load]);

  // Dev-only look at the card without signing in: ?olpdemo
  const demo = import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("olpdemo");
  const item = demo && !queue.length ? { id: -1, line: "chess", from: { id: 6, fullname: "Steve Dickow", username: "thegoodjudge", profile_image: null, country: "" } } : queue[0];
  if ((!user && !demo) || !item) return null;

  async function answer(a: string) {
    if (busy || !user || !item) return;
    setBusy(true);
    try { await post("answerOnlineLine", { my_user_id: user.id, line_id: item.id, answer: a }); } catch { /* shown again next check */ }
    setQueue((q) => q.filter((x) => x.id !== item.id));
    setBusy(false);
  }

  const name = item.from.fullname || item.from.username;
  return (
    <div className="ol-prompt-back" role="dialog" aria-modal="true" aria-label={name}>
      <div className="ol-prompt">
        <div className="ol-prompt-who">
          <Avatar user={{ id: item.from.id, fullname: item.from.fullname, username: item.from.username, profile_image: item.from.profile_image } as Partial<UserSummary>} />
          <div style={{ minWidth: 0 }}>
            <div className="ol-prompt-name">{name}</div>
            <div className="ol-prompt-user">@{item.from.username}</div>
          </div>
        </div>
        <div className="ol-prompt-line">{item.line === "custom" ? (item.note ?? "") : t(LINE_TEXT[item.line] ?? "online_line_battle")}</div>
        <div className="ol-prompt-btns">
          {ANSWERS.map((a) => (
            <button key={a.key} type="button" className={"ol-prompt-btn" + (a.key === "accept" ? " main" : "")}
              disabled={busy} onClick={() => void answer(a.key)}>{t(a.label)}</button>
          ))}
        </div>
        {/* Steve, 2026-11-30: "stop his messages ... for the rest of the day". */}
        <button type="button" className="ol-prompt-stop" disabled={busy} onClick={() => void answer("stop")}>🚫 {t("online_ans_stop")}</button>
      </div>
    </div>
  );
}
