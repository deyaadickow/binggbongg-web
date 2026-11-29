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

type Lang = "en" | "id" | "tl";
const MAIL = "mailto:steve@binggbongg.com?subject=Agency%20partner";
const PLAY = "https://play.google.com/store/apps/details?id=com.apps.binggbongg";
const APPSTORE = "https://apps.apple.com/app/bingg-bongg/id1616509409";
const S3 = "https://binggbongg.s3.amazonaws.com/uploads/agencies/";
const VIDEO: Record<Lang, { src: string; poster: string }> = {
  en: { src: S3 + "agency-partner-en-v2.mp4", poster: S3 + "agency-partner-en-v2.jpg" },
  id: { src: S3 + "agency-partner-id-v2.mp4", poster: S3 + "agency-partner-id-v2.jpg" },
  tl: { src: S3 + "agency-partner-tl-v2.mp4", poster: S3 + "agency-partner-tl-v2.jpg" },
};

const TX = {
  en: {
    eyebrow: "Agency Partner Program",
    title: "Partner with Bingg Bongg",
    sub: "A simple, long-term bonus commission for advertising agencies in the Philippines and Indonesia.",
    watch: "Watch the overview video", watchIn: "Video language",
    cta: "Become a partner", ctaNote: "Reply to our email or write to steve@binggbongg.com",
    offerLabel: "Our offer to every advertising agency",
    offer: <>Every agency gets a <b>5% bonus commission</b> on everything each member they sign up earns on Bingg Bongg — <b>no limit per member</b> — up to <b>$1,000,000 USD</b> in total.</>,
    chips: ["No cost to join", "No minimum", "Your own sign-up link"],
    inflTitle: "A big bonus for your influencers",
    inflSub: "When you bring your influencers to Bingg Bongg, tell them: once they sign up, they can sign up their own followers too — and earn the same 5%, up to $1,000,000 USD.",
    infl: [
      ["Your agency", "Signs up your influencers with your agency link."],
      ["Your influencers", "Sign up their own followers with their own link."],
      ["They earn 5% too", "On everything each follower earns — up to $1,000,000 USD, the same as you."],
    ],
    advTitle: "Bring advertisers — from any country",
    advSub: "When an advertiser you bring places an ad on Bingg Bongg, you earn a one-time commission on every ad, for each location the ad runs in.",
    advCols: ["Philippines, Indonesia & most countries", "USA, Europe & top markets"],
    advRows: [["City", "$25", "$100"], ["State / province", "$100", "$500"], ["Whole country", "$250", "$1,000"]],
    earlyTitle: "Join early — the early bird gets the worm",
    earlyBig: "A brand-new social media company, built to compete with TikTok.",
    earlyBody: "Partners who join now grow with us from day one.",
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
      ["battle", "20+ battle modes", "From one-on-one to big group battles."],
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
    watch: "Tonton video ringkasan", watchIn: "Bahasa video",
    cta: "Jadi mitra kami", ctaNote: "Balas email kami atau tulis ke steve@binggbongg.com",
    offerLabel: "Penawaran kami untuk setiap agensi periklanan",
    offer: <>Setiap agensi mendapat <b>bonus komisi 5%</b> dari semua penghasilan setiap member yang mendaftar melalui agensi tersebut di Bingg Bongg — <b>tanpa batas per member</b> — hingga total <b>US$1.000.000</b>.</>,
    chips: ["Tanpa biaya bergabung", "Tanpa minimum", "Link pendaftaran khusus"],
    inflTitle: "Bonus besar untuk influencer Anda",
    inflSub: "Saat Anda mengajak influencer ke Bingg Bongg, sampaikan kepada mereka: setelah mendaftar, mereka juga bisa mendaftarkan pengikut mereka sendiri — dan mendapat 5% yang sama, hingga US$1.000.000.",
    infl: [
      ["Agensi Anda", "Mendaftarkan influencer Anda dengan link agensi Anda."],
      ["Influencer Anda", "Mendaftarkan pengikut mereka dengan link mereka sendiri."],
      ["Mereka juga dapat 5%", "Dari semua penghasilan setiap pengikut — hingga US$1.000.000, sama seperti Anda."],
    ],
    advTitle: "Ajak pengiklan — dari negara mana pun",
    advSub: "Saat pengiklan yang Anda ajak memasang iklan di Bingg Bongg, Anda mendapat komisi satu kali untuk setiap iklan, untuk setiap lokasi tayang iklan.",
    advCols: ["Filipina, Indonesia & sebagian besar negara", "AS, Eropa & pasar utama"],
    advRows: [["Kota", "$25", "$100"], ["Provinsi / negara bagian", "$100", "$500"], ["Satu negara", "$250", "$1.000"]],
    earlyTitle: "Bergabung lebih awal — siapa cepat, dia dapat",
    earlyBig: "Perusahaan media sosial yang benar-benar baru, dibangun untuk bersaing dengan TikTok.",
    earlyBody: "Mitra yang bergabung sekarang tumbuh bersama kami sejak hari pertama.",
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
      ["battle", "20+ mode battle", "Dari satu lawan satu sampai battle grup besar."],
      ["games", "100+ tap game", "Di dalam ruang live, plus game kami sendiri, Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1.000 kepingan yang muncul di mana saja di aplikasi."],
      ["sing", "Singing Contest", "Setiap bulan, member bernyanyi live dan penggemar memilih."],
      ["gifts", "Penghasilan kreator", "Kreator mendapat penghasilan dari setiap hadiah penggemar."],
    ],
    stats: (n: string) => [[n, "member"], ["Filipina & Indonesia", "pasar peluncuran"], ["Google Play & App Store", "sudah tersedia"]],
    companyTitle: "Perusahaan",
    footer: "Ketentuan Penggunaan", privacy: "Kebijakan Privasi",
  },
  tl: {
    eyebrow: "Agency Partner Program",
    title: "Maging partner ng Bingg Bongg",
    sub: "Simple at pangmatagalang bonus commission para sa mga advertising agency sa Pilipinas at Indonesia.",
    watch: "Panoorin ang overview video", watchIn: "Wika ng video",
    cta: "Maging partner", ctaNote: "Sagutin ang aming email o sumulat sa steve@binggbongg.com",
    offerLabel: "Ang aming offer sa bawat advertising agency",
    offer: <>Bawat agency ay makakakuha ng <b>5% bonus commission</b> sa lahat ng kinikita ng bawat member na kanilang ini-sign up sa Bingg Bongg — <b>walang limit bawat member</b> — hanggang <b>$1,000,000 USD</b> sa kabuuan.</>,
    chips: ["Walang bayad sumali", "Walang minimum", "Sariling sign-up link"],
    inflTitle: "Malaking bonus para sa inyong mga influencer",
    inflSub: "Kapag dinala ninyo ang inyong mga influencer sa Bingg Bongg, sabihin sa kanila: pag nag-sign up sila, puwede rin nilang i-sign up ang sarili nilang followers — at kumita ng parehong 5%, hanggang $1,000,000 USD.",
    infl: [
      ["Inyong agency", "Ini-sign up ang inyong mga influencer gamit ang link ng inyong agency."],
      ["Inyong mga influencer", "Ini-sign up ang sarili nilang followers gamit ang sarili nilang link."],
      ["Kikita rin sila ng 5%", "Sa lahat ng kinikita ng bawat follower — hanggang $1,000,000 USD, gaya ninyo."],
    ],
    advTitle: "Magdala ng advertisers — kahit anong bansa",
    advSub: "Kapag naglagay ng ad sa Bingg Bongg ang advertiser na dinala ninyo, kikita kayo ng one-time commission sa bawat ad, para sa bawat lugar kung saan tatakbo ang ad.",
    advCols: ["Pilipinas, Indonesia & karamihan ng bansa", "USA, Europe & top markets"],
    advRows: [["Lungsod", "$25", "$100"], ["Probinsya / state", "$100", "$500"], ["Buong bansa", "$250", "$1,000"]],
    earlyTitle: "Sumali nang maaga — ang maagang ibon ang nakakahuli ng uod",
    earlyBig: "Isang bagong-bagong social media company, ginawa para makipagsabayan sa TikTok.",
    earlyBody: "Ang mga partner na sasali ngayon ay lalago kasama namin mula sa unang araw.",
    howTitle: "Paano ito gumagana",
    how: [
      ["Kontakin kami", "Sagutin ang aming email o sumulat sa steve@binggbongg.com, at ise-set up namin ang inyong agency account."],
      ["Kunin ang sariling sign-up link", "May sariling link ang inyong agency. Bawat member na sumali gamit ito ay mabibilang para sa inyong agency."],
      ["Kumita ng 5% bonus", "Sa lahat ng kinikita ng bawat member na ini-sign up ninyo sa Bingg Bongg — habang aktibo sila, hanggang $1,000,000 USD sa kabuuan."],
    ],
    whyTitle: "Bakit panalo ang mga agency",
    why: [
      ["Inyong audience", "Naaabot na ninyo ang tamang mga tao."],
      ["Inyong creative", "Inyong campaigns, inyong creators, inyong istilo."],
      ["Pangmatagalang gantimpala", "Patuloy na lumalaki ang bonus habang aktibo ang inyong mga member."],
    ],
    appTitle: "Ano ang Bingg Bongg?",
    appSub: "Isang bagong social media app para sa live video, battles, games at creators.",
    app: [
      ["live", "Live video", "Nag-go live ang mga member mula sa phone, nanonood, nakikipag-chat at nagpapadala ng gifts."],
      ["battle", "20+ battle modes", "Mula one-on-one hanggang malalaking group battles."],
      ["games", "100+ tap games", "Sa loob ng live rooms, plus ang sarili naming Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1,000 piraso na lumalabas kahit saan sa app."],
      ["sing", "Singing Contest", "Buwan-buwan, kumakanta nang live ang mga member at bumoboto ang fans."],
      ["gifts", "Kita ng creators", "Kumikita ang creators sa bawat gift ng kanilang fans."],
    ],
    stats: (n: string) => [[n, "members"], ["Pilipinas & Indonesia", "launch markets"], ["Google Play & App Store", "available na"]],
    companyTitle: "Ang kumpanya",
    footer: "Terms of Use", privacy: "Privacy Policy",
  },
} as const;

function startLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "id" || q === "en" || q === "tl") return q;
    if (q === "fil") return "tl";
  } catch { /* old browser */ }
  const langs = (navigator.languages?.length ? navigator.languages : [navigator.language || ""]).map((l) => l.toLowerCase());
  if (langs[0]?.startsWith("fil") || langs[0]?.startsWith("tl")) return "tl";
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
    document.documentElement.lang = lang === "tl" ? "fil" : lang;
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
      if (l !== "en") u.searchParams.set("lang", l); else u.searchParams.delete("lang");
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
          <button type="button" className={lang === "tl" ? "on" : ""} aria-pressed={lang === "tl"} onClick={() => pick("tl")}>Tagalog</button>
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

        <section className="ag-sec ag-infl" aria-labelledby="ag-infl-h">
          <h2 id="ag-infl-h">{t.inflTitle}</h2>
          <p className="ag-lead">{t.inflSub}</p>
          <ol className="ag-steps">
            {t.infl.map(([h, d], i) => (
              <li key={h}><span className="ag-num">{i + 1}</span><h3>{h}</h3><p>{d}</p></li>
            ))}
          </ol>
        </section>

        <section className="ag-sec ag-adv" aria-labelledby="ag-adv-h">
          <h2 id="ag-adv-h">{t.advTitle}</h2>
          <p className="ag-lead">{t.advSub}</p>
          <div className="ag-adv-wrap">
            <table className="ag-adv-table">
              <thead><tr><th scope="col"></th>{t.advCols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>{t.advRows.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section className="ag-early" aria-labelledby="ag-early-h">
          <h2 id="ag-early-h">{t.earlyTitle}</h2>
          <p className="ag-early-big">{t.earlyBig}</p>
          <p>{t.earlyBody}</p>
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
