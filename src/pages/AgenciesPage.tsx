// Agency Partner Program page, /agencies (Steve, 2026-11-28: the email to advertising agencies in the
// Philippines and Indonesia must be "as professional as possible", with "a video explainer for all
// agencies to watch and learn about our app" and the company information).
//
// Public (no account), shown on its own without the site's menu and sidebar (LandingSwitch in App.tsx),
// and NOT linked from any member navigation: agencies reach it from the outreach email.
// English by default; Bahasa Indonesia when the browser's language is Indonesian or ?lang=id.
// The offer wording and the company block are fixed (Steve) — change them only on his word.
// The company block deliberately has NO street address, phone or tax ID (registered office = his home;
// the EIN goes privately to signed partners only).
import { useEffect, useMemo, useState } from "react";
import { post } from "../lib/api";
import "./AgenciesPage.css";

type Lang = "en" | "id";
const MAIL = "mailto:steve@binggbongg.com?subject=Agency%20partner";
const PLAY = "https://play.google.com/store/apps/details?id=com.apps.binggbongg";
const APPSTORE = "https://apps.apple.com/app/bingg-bongg/id1616509409";
const S3 = "https://binggbongg.s3.amazonaws.com/uploads/agencies/";
const VIDEO: Record<Lang, { src: string; poster: string }> = {
  en: { src: S3 + "agency-partner-en-v1.mp4", poster: S3 + "agency-partner-en-v1.jpg" },
  id: { src: S3 + "agency-partner-id-v1.mp4", poster: S3 + "agency-partner-id-v1.jpg" },
};

const TX = {
  en: {
    eyebrow: "Agency Partner Program",
    title: "Partner with Bingg Bongg",
    sub: "A simple, long-term bonus commission for advertising agencies in the Philippines and Indonesia.",
    watch: "Watch the 2-minute overview", watchIn: "Video language",
    cta: "Become a partner", ctaNote: "Reply to our email or write to steve@binggbongg.com",
    offerLabel: "Our offer to every advertising agency",
    offer: <>Every agency gets a <b>5% bonus commission</b> on everything each member they sign up earns on Bingg Bongg — <b>no limit per member</b> — up to <b>$1,000,000 USD</b> in total.</>,
    chips: ["No cost to join", "No minimum", "Your own sign-up link"],
    howTitle: "How it works",
    how: [
      ["Contact us", "Reply to our email or write to steve@binggbongg.com, and we set up your agency account."],
      ["Get your own sign-up link", "Your agency gets its own link. Every member who joins through it is counted for your agency."],
      ["Earn a 5% bonus", "On everything each member you sign up earns on Bingg Bongg — for as long as they are active, up to $1,000,000 USD in total."],
    ],
    whyTitle: "Why agencies win",
    why: [
      ["Your audiences", "You already reach the right people."],
      ["Your creative", "Your campaigns, your creators, your style."],
      ["Long-term reward", "The bonus keeps growing while your members are active."],
    ],
    appTitle: "What is Bingg Bongg?",
    appSub: "A new social media app for live video, battles, games and creators.",
    app: [
      ["live", "Live video", "Members go live from their phones, watch each other, chat and send gifts."],
      ["battle", "20+ battle modes", "From one-on-one to Country Battles every hour."],
      ["games", "100+ tap games", "Inside live rooms, plus our own Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1,000 pieces that pop up anywhere in the app."],
      ["sing", "Singing Contest", "Every month, members sing live and fans vote."],
      ["gifts", "Creator earnings", "Creators earn from every gift their fans send."],
    ],
    stats: (n: string) => [[n, "members"], ["Philippines & Indonesia", "launch markets"], ["Google Play & App Store", "available now"]],
    companyTitle: "The company",
    footer: "Terms of Use", privacy: "Privacy Policy",
  },
  id: {
    eyebrow: "Program Mitra Agensi",
    title: "Bermitra dengan Bingg Bongg",
    sub: "Bonus komisi jangka panjang yang sederhana untuk agensi periklanan di Filipina dan Indonesia.",
    watch: "Tonton ringkasan 2 menit", watchIn: "Bahasa video",
    cta: "Jadi mitra kami", ctaNote: "Balas email kami atau tulis ke steve@binggbongg.com",
    offerLabel: "Penawaran kami untuk setiap agensi periklanan",
    offer: <>Setiap agensi mendapat <b>bonus komisi 5%</b> dari semua penghasilan setiap member yang mendaftar melalui agensi tersebut di Bingg Bongg — <b>tanpa batas per member</b> — hingga total <b>US$1.000.000</b>.</>,
    chips: ["Tanpa biaya bergabung", "Tanpa minimum", "Link pendaftaran khusus"],
    howTitle: "Cara kerjanya",
    how: [
      ["Hubungi kami", "Balas email kami atau tulis ke steve@binggbongg.com, dan kami menyiapkan akun agensi Anda."],
      ["Dapatkan link pendaftaran khusus", "Agensi Anda mendapat link sendiri. Setiap member yang bergabung lewat link itu tercatat untuk agensi Anda."],
      ["Dapat bonus 5%", "Dari semua penghasilan setiap member yang Anda daftarkan di Bingg Bongg — selama mereka aktif, hingga total US$1.000.000."],
    ],
    whyTitle: "Mengapa agensi untung",
    why: [
      ["Audiens Anda", "Anda sudah menjangkau orang yang tepat."],
      ["Kreatif Anda", "Kampanye Anda, kreator Anda, gaya Anda."],
      ["Imbalan jangka panjang", "Bonus terus bertambah selama member Anda aktif."],
    ],
    appTitle: "Apa itu Bingg Bongg?",
    appSub: "Aplikasi media sosial baru untuk video live, battle, game, dan kreator.",
    app: [
      ["live", "Video live", "Member live dari ponsel, saling menonton, mengobrol, dan kirim hadiah."],
      ["battle", "20+ mode battle", "Dari satu lawan satu sampai Country Battle setiap jam."],
      ["games", "100+ tap game", "Di dalam ruang live, plus game kami sendiri, Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1.000 kepingan yang muncul di mana saja di aplikasi."],
      ["sing", "Singing Contest", "Setiap bulan, member bernyanyi live dan penggemar memilih."],
      ["gifts", "Penghasilan kreator", "Kreator mendapat penghasilan dari setiap hadiah penggemar."],
    ],
    stats: (n: string) => [[n, "member"], ["Filipina & Indonesia", "pasar peluncuran"], ["Google Play & App Store", "sudah tersedia"]],
    companyTitle: "Perusahaan",
    footer: "Ketentuan Penggunaan", privacy: "Kebijakan Privasi",
  },
} as const;

function startLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "id" || q === "en") return q;
  } catch { /* old browser */ }
  const langs = (navigator.languages?.length ? navigator.languages : [navigator.language || ""]).map((l) => l.toLowerCase());
  return langs[0]?.startsWith("id") || langs[0]?.startsWith("in") ? "id" : "en";
}

/** "Over 5,500" style: the real member count, rounded DOWN to the hundred below (500s once past 5,000). */
function roundDown(n: number, lang: Lang): string {
  const step = n >= 5000 ? 500 : 100;
  const v = Math.floor(n / step) * step;
  return v.toLocaleString(lang === "id" ? "id-ID" : "en-US") + "+";
}

export function AgenciesPage() {
  const [lang, setLang] = useState<Lang>(startLang);
  const [members, setMembers] = useState<number>(5500);
  const t = TX[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "id" ? "Program Mitra Agensi – Bingg Bongg" : "Agency Partner Program – Bingg Bongg";
  }, [lang]);

  useEffect(() => {
    let alive = true;
    post("fetchMemberCount", { platform: "web" }).then((r) => {
      const total = Number((r as unknown as { total?: number }).total);
      if (alive && r.status && Number.isFinite(total) && total > 0) setMembers(total);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  function pick(l: Lang) {
    setLang(l);
    try {
      const u = new URL(window.location.href);
      if (l === "id") u.searchParams.set("lang", "id"); else u.searchParams.delete("lang");
      window.history.replaceState(null, "", u.pathname + u.search);
    } catch { /* ignore */ }
  }

  const stats = useMemo(() => t.stats(roundDown(members, lang)), [t, members, lang]);
  const v = VIDEO[lang];

  return (
    <div className="ag">
      <header className="ag-top">
        <a className="ag-brand" href="/agencies">
          <img src="/logo_round.png" alt="" width={44} height={44} />
          <span><b>Bingg Bongg</b><small>{t.eyebrow}</small></span>
        </a>
        <div className="ag-langs" role="group" aria-label="Language">
          <button type="button" className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => pick("en")}>English</button>
          <button type="button" className={lang === "id" ? "on" : ""} aria-pressed={lang === "id"} onClick={() => pick("id")}>Bahasa Indonesia</button>
        </div>
      </header>

      <main className="ag-main">
        <section className="ag-hero">
          <div className="ag-hero-text">
            <span className="ag-eyebrow">{t.eyebrow}</span>
            <h1>{t.title}</h1>
            <p>{t.sub}</p>
            <a className="ag-btn" href={MAIL}>{t.cta}</a>
            <p className="ag-note">{t.ctaNote}</p>
          </div>
          <div className="ag-video">
            <video key={v.src} src={v.src} poster={v.poster} controls playsInline preload="metadata" aria-label={t.watch} />
            <div className="ag-video-cap">▶ {t.watch}</div>
          </div>
        </section>

        <section className="ag-offer" aria-labelledby="ag-offer-h">
          <div className="ag-offer-big">5%</div>
          <div>
            <h2 id="ag-offer-h">{t.offerLabel}</h2>
            <p>{t.offer}</p>
            <ul className="ag-chips">{t.chips.map((c) => <li key={c}>✓ {c}</li>)}</ul>
          </div>
        </section>

        <section className="ag-sec">
          <h2>{t.howTitle}</h2>
          <ol className="ag-steps">
            {t.how.map(([h, d], i) => (
              <li key={h}><span className="ag-num">{i + 1}</span><h3>{h}</h3><p>{d}</p></li>
            ))}
          </ol>
          <div className="ag-center"><a className="ag-btn" href={MAIL}>{t.cta}</a></div>
        </section>

        <section className="ag-sec">
          <h2>{t.whyTitle}</h2>
          <div className="ag-why">
            {t.why.map(([h, d]) => <div key={h}><h3>{h}</h3><p>{d}</p></div>)}
          </div>
        </section>

        <section className="ag-sec">
          <h2>{t.appTitle}</h2>
          <p className="ag-lead">{t.appSub}</p>
          <div className="ag-stats">
            {stats.map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}
          </div>
          <div className="ag-app">
            {t.app.map(([img, h, d]) => (
              <figure key={img}>
                <img src={`/agencies/${img}.webp`} alt="" loading="lazy" />
                <figcaption><h3>{h}</h3><p>{d}</p></figcaption>
              </figure>
            ))}
          </div>
          <div className="ag-stores">
            <a href={PLAY} target="_blank" rel="noopener"><img src="/agencies/google-play.png" alt="Get it on Google Play" height={52} /></a>
            <a href={APPSTORE} target="_blank" rel="noopener"><img src="/agencies/app-store.png" alt="Download on the App Store" height={52} /></a>
          </div>
        </section>

        <section className="ag-sec ag-company" aria-labelledby="ag-co-h">
          <h2 id="ag-co-h">{t.companyTitle}</h2>
          <address className="ag-co">
            <img src="/logo_round.png" alt="" width={84} height={84} />
            <div>
              <b>Bingg Bongg Inc.</b>
              <span>a Michigan corporation (USA)</span>
              <span>Sterling Heights, Michigan, USA</span>
              <span>D-U-N-S® 119210588</span>
              <a href="mailto:steve@binggbongg.com">steve@binggbongg.com</a>
              <a href="https://www.binggbongg.com">www.BinggBongg.com</a>
            </div>
          </address>
          <div className="ag-center"><a className="ag-btn" href={MAIL}>{t.cta}</a></div>
        </section>
      </main>

      <footer className="ag-foot">
        © Bingg Bongg Inc. · <a href="/settings/terms">{t.footer}</a> · <a href="/settings/privacy">{t.privacy}</a>
      </footer>
    </div>
  );
}
