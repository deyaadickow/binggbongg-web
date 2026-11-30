// Steve, 2026-11-30: "He can answer, Accept, Decline, Not Now, Maybe Later." A line sent from Search >
// Online Now ("Would you like to play chess?") shows up for the member it was sent to as a black-and-gold
// card with those 4 buttons. The answer goes back to the sender as a chat message and an instant push
// (server: OnlineLineController::answerOnlineLine). Checked on load, when the tab comes back, and every 45 s.
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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

interface ReadyBattle { line_id: number; line?: string; seconds_left: number; opponent: { id: number; fullname: string; username: string } }

const emojiFor = (line: string) => (line === "chess" ? "♟️" : line === "wordsearch" ? "🔤" : "⚔️");

export function OnlineLinePrompt() {
  const { t } = useT();
  const { user } = useSession();
  const navigate = useNavigate();
  const [queue, setQueue] = useState<PendingLine[]>([]);
  const [busy, setBusy] = useState(false);
  // Steve, 2026-11-30: "When i click accept ... both of us should be in the live battle room ready to battle."
  const [ready, setReady] = useState<ReadyBattle | null>(null);        // sender: Go Battle card
  const [waiting, setWaiting] = useState<{ lineId: number; host: string; line: string } | null>(null); // accepter
  const [waitLeft, setWaitLeft] = useState<number | null>(null);
  const [waitFailed, setWaitFailed] = useState(false);
  const skipped = useRef<Set<number>>(new Set());

  const load = useCallback(() => {
    if (!user) return;
    post<PendingLine[]>("fetchPendingOnlineLines", { my_user_id: user.id })
      .then((r) => {
        if (Array.isArray(r.data)) setQueue(r.data);
        const br = (r as unknown as { battles_ready?: ReadyBattle[] }).battles_ready ?? [];
        setReady(br.find((b) => !skipped.current.has(b.line_id)) ?? null);
      })
      .catch(() => {});
  }, [user]);

  // Sender's countdown.
  useEffect(() => {
    if (!ready) return;
    const tm = setInterval(() => setReady((r) => {
      if (!r) return r;
      if (r.seconds_left <= 1) { skipped.current.add(r.line_id); return null; }
      return { ...r, seconds_left: r.seconds_left - 1 };
    }), 1000);
    return () => clearInterval(tm);
  }, [ready?.line_id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Accepter: wait for the sender's room, then go in as their opponent (the room page joins on camera
  // by itself once the host's invite has approved me).
  useEffect(() => {
    if (!waiting || !user || waitFailed) return;
    let alive = true;
    const tick = async () => {
      const r = await post<{ state: string; room_name: string | null; seconds_left: number | null }>("fetchOnlineBattle",
        { my_user_id: user.id, line_id: waiting.lineId }).catch(() => null);
      if (!alive || !r?.data) return;
      if (r.data.seconds_left !== null) setWaitLeft(r.data.seconds_left);
      if ((r.data.state === "room" || r.data.state === "started") && r.data.room_name) {
        setWaiting(null);
        navigate(`/live/${encodeURIComponent(r.data.room_name)}`);
      } else if (r.data.state === "expired" || r.data.state === "") setWaitFailed(true);
    };
    void tick();
    const tm = setInterval(() => void tick(), 2000);
    return () => { alive = false; clearInterval(tm); };
  }, [waiting, user, waitFailed, navigate]);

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
  if (user && waiting) return (
    <div className="ol-prompt-back" role="dialog" aria-modal="true">
      <div className="ol-prompt" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40 }}>{emojiFor(waiting.line)}</div>
        <div className="ol-prompt-line" style={{ color: "var(--gold)" }}>
          {waitFailed ? t("online_not_available", waiting.host) : t("online_waiting_for", waiting.host)}
        </div>
        {!waitFailed && waitLeft !== null && <div style={{ fontSize: 30, fontWeight: 800, color: "#fff" }}>{waitLeft}</div>}
        {waitFailed && <button type="button" className="ol-prompt-btn main" onClick={() => { setWaiting(null); setWaitFailed(false); setWaitLeft(null); }}>OK</button>}
      </div>
    </div>
  );

  if (user && ready) return (
    <div className="ol-prompt-back" role="dialog" aria-modal="true">
      <div className="ol-prompt" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40 }}>{emojiFor(ready.line ?? "battle")}</div>
        {(ready.line ?? "battle") === "battle" ? (
          <div className="ol-prompt-line" style={{ color: "var(--gold)" }}>{t("online_accepted_battle", ready.opponent.fullname || ready.opponent.username).replace("⚔️", "").trim()}</div>
        ) : (
          // Chess / Word search (2026-11-30): the name, the line, and Go Live.
          <>
            <div className="ol-prompt-line" style={{ color: "var(--gold)" }}>{ready.opponent.fullname || ready.opponent.username}</div>
            <div style={{ color: "#fff", fontSize: 17 }}>✅ {t(LINE_TEXT[ready.line ?? ""] ?? "online_line_battle")}</div>
          </>
        )}
        <div style={{ fontSize: 30, fontWeight: 800, color: "#fff" }}>{ready.seconds_left}</div>
        <button type="button" className="ol-prompt-btn main" disabled={busy} onClick={async () => {
          const b = ready; skipped.current.add(b.line_id); setReady(null); setBusy(true);
          const r = await post<unknown>("startOnlineBattle", { my_user_id: user.id, line_id: b.line_id }).catch(() => null);
          setBusy(false);
          if (r?.status) navigate(`/go-live?challenge=${b.opponent.id}`);
        }}>{(ready.line ?? "battle") === "battle" ? t("online_go_battle") : t("go_live")}</button>
        <button type="button" className="ol-prompt-btn" onClick={() => { skipped.current.add(ready.line_id); setReady(null); }}>{t("online_ans_not_now")}</button>
      </div>
    </div>
  );

  const item = demo && !queue.length ? { id: -1, line: "chess", from: { id: 6, fullname: "Steve Dickow", username: "thegoodjudge", profile_image: null, country: "" } } : queue[0];
  if ((!user && !demo) || !item) return null;

  async function answer(a: string) {
    if (busy || !user || !item) return;
    setBusy(true);
    try {
      const r = await post<unknown>("answerOnlineLine", { my_user_id: user.id, line_id: item.id, answer: a });
      if ((r as unknown as { battle?: boolean }).battle) {
        setWaitFailed(false); setWaitLeft(null);
        setWaiting({ lineId: item.id, host: item.from.fullname || item.from.username, line: item.line });
      }
    } catch { /* shown again next check */ }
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
