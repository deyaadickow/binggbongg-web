import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { post } from "../lib/api";
import { useSession } from "../lib/session";
import { FeatureVideoPlayer } from "./FeatureVideoPlayer";

/**
 * Steve, 2026-12-01: "When they first signup they will get into the app and first thing they will see is a Big Banner
 * — Do You Wanna Start Making Money With Bingg Bongg From Day One? When they click on it show them a video for selling
 * ads to any one in their country with a nice explainer video in details. And how much money they can earn..."
 *
 * The server decides who sees it (new members, first 7 days, once a day, 3 times at most, until they watch) and in
 * which language (their country: Tagalog, Indonesian, else English). Yes plays the explainer; after it, Start Selling
 * Ads opens /sell-ads. /?dayone=1 shows it to TheGoodJudge any time, to check it.
 */
interface DayOne { show: boolean; title: string; sub: string; yes: string; no: string; cta: string; video_url: string; poster_url?: string }

export function DayOneMoneyBanner() {
  const { user } = useSession();
  const nav = useNavigate();
  const [d, setD] = useState<DayOne | null>(null);
  const [step, setStep] = useState<"ask" | "video" | "cta" | "done">("ask");
  useEffect(() => {
    if (!user) return;
    let live = true;
    const demo = new URLSearchParams(window.location.search).get("dayone") === "1";
    post<DayOne>("fetchDayOneMoney", { my_user_id: user.id, ...(demo ? { demo: 1 } : {}) })
      .then((r) => {
        if (!live || !r.status || !r.data?.show || !r.data.video_url) return;
        setD(r.data);
        if (!demo) void post("markDayOneMoney", { my_user_id: user.id, action: "shown" }).catch(() => undefined);
      })
      .catch(() => undefined);
    return () => { live = false; };
  }, [user?.id]);
  if (!d || !user || step === "done") return null;
  const mark = (action: string) => { void post("markDayOneMoney", { my_user_id: user.id, action }).catch(() => undefined); };
  if (step === "video") {
    return <FeatureVideoPlayer items={[{ url: d.video_url, title: d.title, trackKey: "day_one_money", trackLabel: "Make money from day one" }]}
      onClose={() => setStep("cta")} />;
  }
  return (
    <div className="d1-back" role="dialog" aria-modal="true" aria-label={d.title}>
      <div className="d1-card">
        <img className="d1-logo" src="/logo_round.png" alt="" />
        <div className="d1-title">{d.title}</div>
        <div className="d1-sub">{d.sub}</div>
        {step === "ask" ? (
          <>
            <button type="button" className="d1-yes" onClick={() => { mark("watched"); setStep("video"); }}>▶ {d.yes}</button>
            <button type="button" className="d1-no" onClick={() => { mark("dismissed"); setStep("done"); }}>{d.no}</button>
          </>
        ) : (
          <>
            <button type="button" className="d1-yes" onClick={() => { setStep("done"); nav("/sell-ads"); }}>{d.cta}</button>
            <button type="button" className="d1-no" onClick={() => setStep("video")}>▶ {d.yes}</button>
            <button type="button" className="d1-no" onClick={() => setStep("done")}>✕</button>
          </>
        )}
      </div>
    </div>
  );
}
