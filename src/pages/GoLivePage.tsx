import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { post } from "../lib/api";
import { useSession } from "../lib/session";
import { Notice, seesPresence } from "../components/Common";
import { tt, useT } from "../lib/i18n";
import { PageTitle } from "../components/PageTitle";
import { requireVerified } from "../lib/verifyEmail";
import { StartPodcastLink } from "./PodcastPages";
import { SingingRecorder } from "../components/SingingRecorder";
import { scDemo } from "../lib/singingContest";
import { SD_MODE, saveSpeedDatingBirthday, sdReasonText, useSpeedDatingEnabled } from "../lib/speedDating";
import { SpeedDatingBirthdaySheet, SpeedDatingToggle } from "../components/SpeedDating";
import { MemberCountBox } from "../components/MemberCountBox";
import { FeaturesBox } from "./SettingsPages";

/** Steve, 2026-11-25: the Bingg Bongg button's page IS the Information Center now — "add all the links
 *  from the information center on this page and delete the information center link". Every box is the
 *  Information Center's gold box with a red star each side, All Country Battles included (no longer
 *  blue), plus a new "Features" box that opens Settings at its Features list. Country VS Country is back
 *  (2026-11-25, Philippines vs Indonesia only): the "Indonesia VS Philippines" box is its entry here. */
// Steve, 2026-11-30: "When you click the Bingg Bongg Information on main page, Put Total members count on top, Then, I
// want the three boxes with go live below the members count, then all the features below the three boxes. and remove
// the feature section from settings." The Features list (FeaturesBox, was Settings > Features) is on this page now.
/** Steve, 2026-11-26: "We forgot the buttons for uploading videos and photos on the bingg bongg information
 *  button." Upload Video, right under it Upload Photos (his 09-17 order), then Singing Contest, above Go Live — the same pages the
 *  sidebar's Upload Video / Upload Photos open. Same gold box with red stars as the links below. */
function UploadButtons({ onGoLive, busy }: { onGoLive?: () => void; busy?: boolean }) {
  const { t } = useT();
  return (
    <div className="ic-list" style={{ margin: "12px 0" }}>
      {onGoLive && (
        <button type="button" className="ic-btn" onClick={onGoLive} disabled={busy}>
          <span className="ic-star" aria-hidden>★</span>
          <span className="ic-label">{busy ? "…" : t("go_live")}</span>
          <span className="ic-star" aria-hidden>★</span>
        </button>
      )}
      <Link to="/upload" className="ic-btn">
        <span className="ic-star" aria-hidden>★</span>
        <span className="ic-label">🎬 {t("upload_video")}</span>
        <span className="ic-star" aria-hidden>★</span>
      </Link>
      <Link to="/upload-photos" className="ic-btn">
        <span className="ic-star" aria-hidden>★</span>
        <span className="ic-label">📷 {t("upload_photos_2")}</span>
        <span className="ic-star" aria-hidden>★</span>
      </Link>
      {/* Steve, 2026-12-01: "add a link to this page [Search, all members], under Upload Photos and call it All Member". */}
      <Link to="/search?show=online" className="ic-btn">
        <span className="ic-star" aria-hidden>★</span>
        <span className="ic-label">👥 {t("info_all_member")}</span>
        <span className="ic-star" aria-hidden>★</span>
      </Link>
    </div>
  );
}

/** Steve, 2026-11-30: a Members box under Upload Photos — "Online" (green dot) and "Live" (red dot); each opens the
 *  Online Now list on the Search page at that filter. */
function MembersBox() {
  const { t } = useT();
  return (
    <div className="bb-members-box">
      <span className="ic-star" aria-hidden>★</span>
      <div className="bb-members-mid">
        <div className="bb-members-title">{t("online_members_box")}</div>
        <div className="bb-members-btns">
          <Link to="/search?show=online" className="bb-members-pill"><span className="online-live-dot" style={{ background: "#2ECC40" }} />{t("online_dot")}</Link>
          <Link to="/search?show=live" className="bb-members-pill"><span className="online-live-dot" style={{ background: "#FF2D2D" }} />{t("online_live")}</Link>
        </div>
      </div>
      <span className="ic-star" aria-hidden>★</span>
    </div>
  );
}

/** Camera preview + one button — same startLive endpoint the phones call, then the room page as host. */
export function GoLivePage() {
  const { t, tn } = useT();
  const { user, isLoggedIn } = useSession();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Singing Contest (2026-11-26): /go-live?singing=1 from the contest page = a SOLO live titled "🎤 Singing Contest";
  // the live room records it (?singing=1 carried on). DEV ONLY ?scdemo=rec shows the REC pill right here.
  const [search] = useSearchParams();
  const singing = search.get("singing") === "1";
  // Online Now battle (2026-11-30): "Go Battle" lands here with ?challenge=<id> and goes live at once.
  const challenge = Number(search.get("challenge") ?? 0) || 0;
  const recDemo = import.meta.env.DEV && singing && scDemo() === "rec";
  // Multi-live 24 (2026-11-05): the host picks how many are on camera, him included (4 = today).
  // Bingg Bongg Speed Dating (Steve, 2026-11-28): the gold choice, only while the admin switch is on;
  // /go-live?speed_dating=1 (the directory tile) turns it on. 18+: a host with no birthday gives it once.
  const sdEnabled = useSpeedDatingEnabled();
  const [speedDating, setSpeedDating] = useState(search.get("speed_dating") === "1");
  const [sdBirthday, setSdBirthday] = useState(false);
  const sdOn = sdEnabled && speedDating && !singing;

  useEffect(() => {
    if (!isLoggedIn && !recDemo) return;
    if (!singing) return; // 2026-11-30: no camera preview on the Bingg Bongg page; the live room opens the camera
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" }, audio: true })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch((e) => setPreviewError(`Camera or microphone not available: ${(e as Error).message}`));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [isLoggedIn, recDemo, singing]);

  async function goLive() {
    if (!user) return;
    if (!requireVerified()) return; // browse first, verify before doing anything (2026-11-05)
    setBusy(true);
    setError(null);
    try {
      // Steve, 2026-11-11: no room size any more — every room holds 24 and the server switches it
      // to the big grid when a 5th person comes in.
      // startLive takes no title today; the Singing Contest title rides along (ignored by an older server) and
      // the room shows it from ?singing=1.
      const res = await post<unknown>("startLive", singing ? { user_id: user.id, title: tt("sc_live_tag") }
        : sdOn ? { user_id: user.id, live_mode: SD_MODE } : { user_id: user.id });
      const roomName = (res as { room_name?: string }).room_name;
      const reason = (res as unknown as { reason?: string }).reason ?? null;
      if (!res.status && sdOn && reason === "need_birthday") { setSdBirthday(true); setBusy(false); return; }
      if (!res.status && sdOn && reason) throw new Error(sdReasonText(reason, res.message ?? null));
      if (!res.status || !roomName) throw new Error(res.message ?? tt("couldn_t_start_the_stream"));
      streamRef.current?.getTracks().forEach((t) => t.stop()); // the room takes the camera over
      navigate(`/live/${encodeURIComponent(roomName)}?host=1${singing ? "&singing=1" : ""}${challenge ? `&challenge=${challenge}` : ""}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const challengeStarted = useRef(false);
  useEffect(() => {
    if (!challenge || !user || challengeStarted.current) return;
    challengeStarted.current = true;
    void goLive();
  }, [challenge, user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Signed out: the banner and the links still show (the main page no longer has an Information
  // Center button), with the sign-in note where the camera would be.
  if (recDemo) return (
    <div className="page" style={{ maxWidth: 560 }}>
      <PageTitle>{t("sc_live_tag")}</PageTitle>
      <div className="card" style={{ aspectRatio: "9 / 12", background: "#000", display: "grid", placeItems: "center", position: "relative" }}>
        {previewError ? <p className="muted center" style={{ padding: 20 }}>{previewError}</p> : <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      </div>
      <SingingRecorder myId={99001} roomName="bb-live-99001-1" ready />
    </div>
  );

  if (!isLoggedIn) return (
    <div className="page" style={{ maxWidth: 560 }}>
      <PageTitle>Bingg Bongg</PageTitle>
      <MemberCountBox />
      <Notice>{tn("sign_in_to_go_live", <Link to="/login">{t("sign_in")}</Link>)}</Notice>
      <UploadButtons />
      {seesPresence(user) && <MembersBox />}
      <FeaturesBox />
    </div>
  );

  const sdSheet = sdBirthday && (
    <SpeedDatingBirthdaySheet onClose={() => setSdBirthday(false)} onSave={async (dob) => {
      if (!user) return null;
      const r = await saveSpeedDatingBirthday(user.id, dob);
      if (!r.ok) return sdReasonText(r.reason, r.message);
      setSdBirthday(false);
      void goLive();
      return null;
    }} />
  );

  // The Bingg Bongg Information page (Steve, 2026-11-30): Total Members on top, then Go Live / Upload Videos / Upload
  // Photos, then every feature.
  if (!singing) return (
    <div className="page" style={{ maxWidth: 560 }}>
      <PageTitle>Bingg Bongg</PageTitle>
      <MemberCountBox />
      <UploadButtons onGoLive={goLive} busy={busy} />
      {seesPresence(user) && <MembersBox />}
      {sdEnabled && <SpeedDatingToggle on={speedDating} onChange={setSpeedDating} />}
      {error && <div style={{ margin: "12px 0" }}><Notice error>{error}</Notice></div>}
      {sdSheet}
      <StartPodcastLink />
      <FeaturesBox />
      <p className="center" style={{ fontSize: 13, marginTop: 14 }}>
        {tn("playing_a_game_on_your_computer", <Link to="/go-live/computer">{t("go_live_from_your_pc_with_obs")}</Link>)}
      </p>
    </div>
  );

  return (
    <div className="page" style={{ maxWidth: 560 }}>
      <PageTitle>{t("go_live")}</PageTitle>
      <div style={{ margin: "10px 0", padding: "12px 14px", border: "2px solid #F0C420", borderRadius: 14, background: "#000", color: "#F0C420", fontWeight: 700, textAlign: "center" }}>
        <div style={{ fontSize: 18, fontWeight: 900 }}>{t("sc_live_tag")}</div>
        <div style={{ fontSize: 14, marginTop: 4 }}>{t("sc_golive_note")}</div>
      </div>
      <div className="card" style={{ aspectRatio: "9 / 12", background: "#000", display: "grid", placeItems: "center" }}>
        {previewError ? <p className="muted center" style={{ padding: 20 }}>{previewError}</p> : <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      </div>
      {error && <div style={{ marginTop: 12 }}><Notice error>{error}</Notice></div>}
      <button className="btn block" style={{ marginTop: 14, minHeight: 52, fontSize: 17 }} onClick={goLive} disabled={busy}>
        {busy ? "Starting…" : "Go Live"}
      </button>
      {previewError && <p className="muted center" style={{ fontSize: 13, marginTop: 8 }}>{t("you_can_still_go_live_and_turn_the_camer")}</p>}
      <p className="muted center" style={{ fontSize: 13, marginTop: 8 }}>{t("your_followers_see_you_in_live_now_the_m")}</p>
      {/* Steve, 2026-10-03 — the gamers' route in. Someone with a capture card and OBS is not
          going to find this under Settings, so it sits next to the camera button they came for. */}
      <p className="center" style={{ fontSize: 13, marginTop: 14 }}>
        {tn("playing_a_game_on_your_computer", <Link to="/go-live/computer">{t("go_live_from_your_pc_with_obs")}</Link>)}
      </p>
    </div>
  );
}
