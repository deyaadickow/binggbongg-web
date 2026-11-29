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

type Lang = "en" | "id" | "tl" | "es" | "pt" | "ar" | "fr";
const MAIL = "mailto:steve@binggbongg.com?subject=Agency%20partner";
const PLAY = "https://play.google.com/store/apps/details?id=com.apps.binggbongg";
const APPSTORE = "https://apps.apple.com/app/bingg-bongg/id1616509409";
const S3 = "https://binggbongg.s3.amazonaws.com/uploads/agencies/";
const VIDEO: Record<Lang, { src: string; poster: string }> = {
  en: { src: S3 + "agency-partner-en-v2.mp4", poster: S3 + "agency-partner-en-v2.jpg" },
  id: { src: S3 + "agency-partner-id-v2.mp4", poster: S3 + "agency-partner-id-v2.jpg" },
  tl: { src: S3 + "agency-partner-tl-v2.mp4", poster: S3 + "agency-partner-tl-v2.jpg" },
  es: { src: S3 + "agency-partner-es-v1.mp4", poster: S3 + "agency-partner-es-v1.jpg" },
  pt: { src: S3 + "agency-partner-pt-v1.mp4", poster: S3 + "agency-partner-pt-v1.jpg" },
  ar: { src: S3 + "agency-partner-ar-v1.mp4", poster: S3 + "agency-partner-ar-v1.jpg" },
  fr: { src: S3 + "agency-partner-fr-v1.mp4", poster: S3 + "agency-partner-fr-v1.jpg" },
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
  es: {
    eyebrow: "Programa de Socios para Agencias",
    title: "Asóciese con Bingg Bongg",
    sub: "Una comisión adicional simple y a largo plazo para agencias de publicidad de todo el mundo.",
    watch: "Ver el video de presentación", watchIn: "Idioma del video",
    cta: "Ser socio", ctaNote: "Responda a nuestro correo o escriba a steve@binggbongg.com",
    offerLabel: "Nuestra oferta para cada agencia de publicidad",
    offer: <>Cada agencia recibe una <b>comisión adicional del 5%</b> sobre todo lo que gana en Bingg Bongg cada miembro que registre — <b>sin límite por miembro</b> — hasta <b>US$1,000,000</b> en total.</>,
    chips: ["Unirse no tiene costo", "Sin mínimo", "Su propio enlace de registro"],
    inflTitle: "Un gran bono para sus influencers",
    inflSub: "Cuando traiga a sus influencers a Bingg Bongg, dígales: una vez registrados, también pueden registrar a sus propios seguidores — y ganar el mismo 5%, hasta US$1,000,000.",
    infl: [
      ["Su agencia", "Registra a sus influencers con el enlace de su agencia."],
      ["Sus influencers", "Registran a sus propios seguidores con su propio enlace."],
      ["Ellos también ganan 5%", "Sobre todo lo que gana cada seguidor — hasta US$1,000,000, igual que usted."],
    ],
    advTitle: "Traiga anunciantes — de cualquier país",
    advSub: "Cuando un anunciante que usted trae publica un anuncio en Bingg Bongg, usted gana una comisión única por cada anuncio, por cada ubicación donde se muestre.",
    advCols: ["México, Colombia, Perú, Argentina y la mayoría de los países", "EE. UU., Europa y mercados principales"],
    advRows: [["Ciudad", "$25", "$100"], ["Estado / provincia", "$100", "$500"], ["Todo el país", "$250", "$1,000"]],
    earlyTitle: "Únase temprano — al que madruga, Dios lo ayuda",
    earlyBig: "Una empresa de redes sociales completamente nueva, creada para competir con TikTok.",
    earlyBody: "Los socios que se unen ahora crecen con nosotros desde el primer día.",
    howTitle: "Cómo funciona",
    how: [
      ["Contáctenos", "Responda a nuestro correo o escriba a steve@binggbongg.com, y creamos la cuenta de su agencia."],
      ["Reciba su propio enlace", "Su agencia recibe su propio enlace. Cada miembro que se une con él se cuenta para su agencia."],
      ["Gane un 5% adicional", "Sobre todo lo que gana en Bingg Bongg cada miembro que registre — mientras siga activo, hasta US$1,000,000 en total."],
    ],
    whyTitle: "Por qué ganan las agencias",
    why: [
      ["Sus audiencias", "Ya llegan a las personas correctas."],
      ["Su creatividad", "Sus campañas, sus creadores, su estilo."],
      ["Recompensa a largo plazo", "El bono sigue creciendo mientras sus miembros estén activos."],
    ],
    appTitle: "¿Qué es Bingg Bongg?",
    appSub: "Una nueva red social de video en vivo, batallas, juegos y creadores.",
    app: [
      ["live", "Video en vivo", "Los miembros transmiten desde su teléfono, se miran, chatean y envían regalos."],
      ["battle", "Más de 20 modos de batalla", "Desde uno contra uno hasta grandes batallas en grupo."],
      ["games", "Más de 100 juegos de toque", "Dentro de las salas en vivo, además de nuestro Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1,000 piezas que aparecen en cualquier parte de la app."],
      ["sing", "Concurso de canto", "Cada mes, los miembros cantan en vivo y los fans votan."],
      ["gifts", "Ganancias de creadores", "Los creadores ganan con cada regalo de sus fans."],
    ],
    stats: (n: string) => [[n, "miembros"], ["Filipinas e Indonesia", "mercados de lanzamiento"], ["Google Play y App Store", "disponible ya"]],
    companyTitle: "La empresa",
    footer: "Términos de uso", privacy: "Política de privacidad",
  },
  pt: {
    eyebrow: "Programa de Parceiros para Agências",
    title: "Seja parceiro da Bingg Bongg",
    sub: "Uma comissão bônus simples e de longo prazo para agências de publicidade do mundo todo.",
    watch: "Assista ao vídeo de apresentação", watchIn: "Idioma do vídeo",
    cta: "Seja parceiro", ctaNote: "Responda ao nosso e-mail ou escreva para steve@binggbongg.com",
    offerLabel: "Nossa oferta para toda agência de publicidade",
    offer: <>Toda agência recebe uma <b>comissão bônus de 5%</b> sobre tudo o que cada membro cadastrado por ela ganha na Bingg Bongg — <b>sem limite por membro</b> — até <b>US$ 1.000.000</b> no total.</>,
    chips: ["Sem custo para participar", "Sem mínimo", "Seu link de cadastro exclusivo"],
    inflTitle: "Um grande bônus para os seus influenciadores",
    inflSub: "Quando trouxer os seus influenciadores para a Bingg Bongg, diga a eles: depois de se cadastrarem, eles também podem cadastrar os próprios seguidores — e ganhar os mesmos 5%, até US$ 1.000.000.",
    infl: [
      ["Sua agência", "Cadastra os seus influenciadores com o link da agência."],
      ["Seus influenciadores", "Cadastram os próprios seguidores com o link deles."],
      ["Eles também ganham 5%", "Sobre tudo o que cada seguidor ganhar — até US$ 1.000.000, assim como você."],
    ],
    advTitle: "Traga anunciantes — de qualquer país",
    advSub: "Quando um anunciante que você trouxe publica um anúncio na Bingg Bongg, você ganha uma comissão única por cada anúncio, para cada local onde ele for exibido.",
    advCols: ["Brasil e a maioria dos países", "EUA, Europa e principais mercados"],
    advRows: [["Cidade", "$25", "$100"], ["Estado", "$100", "$500"], ["País inteiro", "$250", "$1.000"]],
    earlyTitle: "Entre cedo — Deus ajuda quem cedo madruga",
    earlyBig: "Uma empresa de rede social totalmente nova, criada para competir com o TikTok.",
    earlyBody: "Os parceiros que entram agora crescem com a gente desde o primeiro dia.",
    howTitle: "Como funciona",
    how: [
      ["Fale conosco", "Responda ao nosso e-mail ou escreva para steve@binggbongg.com, e criamos a conta da sua agência."],
      ["Receba seu link exclusivo", "Sua agência recebe um link próprio. Cada membro que entra por ele é contado para a sua agência."],
      ["Ganhe um bônus de 5%", "Sobre tudo o que cada membro cadastrado ganha na Bingg Bongg — enquanto estiver ativo, até US$ 1.000.000 no total."],
    ],
    whyTitle: "Por que as agências ganham",
    why: [
      ["O seu público", "Vocês já alcançam as pessoas certas."],
      ["A sua criatividade", "Suas campanhas, seus criadores, seu estilo."],
      ["Recompensa de longo prazo", "O bônus continua crescendo enquanto os seus membros estiverem ativos."],
    ],
    appTitle: "O que é a Bingg Bongg?",
    appSub: "Uma nova rede social de vídeo ao vivo, batalhas, jogos e criadores.",
    app: [
      ["live", "Vídeo ao vivo", "Os membros fazem lives pelo celular, assistem uns aos outros, conversam e enviam presentes."],
      ["battle", "Mais de 20 modos de batalha", "Do um contra um às grandes batalhas em grupo."],
      ["games", "Mais de 100 jogos de toque", "Dentro das salas ao vivo, além do nosso Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1.000 peças que aparecem em qualquer lugar do app."],
      ["sing", "Concurso de canto", "Todo mês, os membros cantam ao vivo e os fãs votam."],
      ["gifts", "Ganhos dos criadores", "Os criadores ganham com cada presente dos fãs."],
    ],
    stats: (n: string) => [[n, "membros"], ["Filipinas e Indonésia", "mercados de lançamento"], ["Google Play e App Store", "disponível agora"]],
    companyTitle: "A empresa",
    footer: "Termos de Uso", privacy: "Política de Privacidade",
  },
  ar: {
    eyebrow: "برنامج شركاء الوكالات",
    title: "كونوا شركاء Bingg Bongg",
    sub: "عمولة إضافية بسيطة وطويلة الأمد لوكالات الإعلان حول العالم.",
    watch: "شاهد الفيديو التعريفي", watchIn: "لغة الفيديو",
    cta: "كن شريكًا", ctaNote: "ردّوا على رسالتنا أو راسلونا على steve@binggbongg.com",
    offerLabel: "عرضنا لكل وكالة إعلان",
    offer: <>تحصل كل وكالة على <b>عمولة إضافية بنسبة 5%</b> من كل ما يكسبه في Bingg Bongg كل عضو تسجّله — <b>بلا حدّ لكل عضو</b> — حتى <b>1,000,000 دولار أمريكي</b> إجمالًا.</>,
    chips: ["الانضمام مجاني", "بلا حدّ أدنى", "رابط تسجيل خاص بكم"],
    inflTitle: "مكافأة كبيرة للمؤثرين لديكم",
    inflSub: "عندما تُحضرون المؤثرين إلى Bingg Bongg، أخبروهم: بعد التسجيل، يمكنهم هم أيضًا تسجيل متابعيهم — وكسب نفس الـ 5%، حتى 1,000,000 دولار أمريكي.",
    infl: [
      ["وكالتكم", "تسجّل المؤثرين لديكم برابط وكالتكم."],
      ["المؤثرون لديكم", "يسجّلون متابعيهم برابطهم الخاص."],
      ["ويكسبون 5% أيضًا", "من كل ما يكسبه كل متابع — حتى 1,000,000 دولار، مثلكم تمامًا."],
    ],
    advTitle: "أحضروا معلنين — من أي دولة",
    advSub: "عندما ينشر معلن أحضرتموه إعلانًا على Bingg Bongg، تكسبون عمولة لمرة واحدة عن كل إعلان، عن كل موقع يُعرض فيه.",
    advCols: ["مصر والأردن والمغرب ومعظم الدول", "دول الخليج والولايات المتحدة وأوروبا والأسواق الكبرى"],
    advRows: [["مدينة", "$25", "$100"], ["محافظة / ولاية", "$100", "$500"], ["الدولة بأكملها", "$250", "$1,000"]],
    earlyTitle: "انضموا مبكرًا — من سبق لبق",
    earlyBig: "شركة تواصل اجتماعي جديدة كليًّا، صُمّمت لتنافس TikTok.",
    earlyBody: "والشركاء الذين ينضمّون الآن ينمون معنا منذ اليوم الأول.",
    howTitle: "كيف يعمل البرنامج",
    how: [
      ["تواصلوا معنا", "ردّوا على رسالتنا أو راسلونا على steve@binggbongg.com، وسننشئ حساب وكالتكم."],
      ["احصلوا على رابطكم الخاص", "تحصل وكالتكم على رابط خاص بها. كل عضو ينضم عبره يُحتسب لوكالتكم."],
      ["اكسبوا 5% إضافية", "من كل ما يكسبه في Bingg Bongg كل عضو تسجّلونه — ما دام نشطًا، حتى 1,000,000 دولار إجمالًا."],
    ],
    whyTitle: "لماذا تربح الوكالات",
    why: [
      ["جمهوركم", "تصلون بالفعل إلى الأشخاص المناسبين."],
      ["إبداعكم", "حملاتكم، وصنّاع المحتوى لديكم، وأسلوبكم."],
      ["مكافأة طويلة الأمد", "تستمر المكافأة في النمو ما دام أعضاؤكم نشطين."],
    ],
    appTitle: "ما هو Bingg Bongg؟",
    appSub: "تطبيق تواصل اجتماعي جديد للبث المباشر والتحدّيات والألعاب وصنّاع المحتوى.",
    app: [
      ["live", "بث مباشر", "يبثّ الأعضاء من هواتفهم، ويشاهدون بعضهم، ويدردشون، ويرسلون الهدايا."],
      ["battle", "أكثر من 20 نمطًا للتحدّي", "من المواجهة الفردية إلى التحدّيات الجماعية الكبيرة."],
      ["games", "أكثر من 100 لعبة نقر", "داخل غرف البث المباشر، إضافةً إلى لعبتنا Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1,000 قطعة تظهر في أي مكان داخل التطبيق."],
      ["sing", "مسابقة الغناء", "كل شهر، يغنّي الأعضاء مباشرةً ويصوّت المعجبون."],
      ["gifts", "أرباح صنّاع المحتوى", "يربح صنّاع المحتوى من كل هدية يرسلها معجبوهم."],
    ],
    stats: (n: string) => [[n, "عضو"], ["الفلبين وإندونيسيا", "سوقا الإطلاق"], ["Google Play و App Store", "متوفر الآن"]],
    companyTitle: "الشركة",
    footer: "شروط الاستخدام", privacy: "سياسة الخصوصية",
  },
  fr: {
    eyebrow: "Programme Partenaires Agences",
    title: "Devenez partenaire de Bingg Bongg",
    sub: "Une commission bonus simple et à long terme pour les agences de publicité du monde entier.",
    watch: "Voir la vidéo de présentation", watchIn: "Langue de la vidéo",
    cta: "Devenir partenaire", ctaNote: "Répondez à notre e-mail ou écrivez à steve@binggbongg.com",
    offerLabel: "Notre offre pour chaque agence de publicité",
    offer: <>Chaque agence reçoit une <b>commission bonus de 5 %</b> sur tout ce que gagne sur Bingg Bongg chaque membre qu'elle inscrit — <b>sans limite par membre</b> — jusqu'à <b>1 000 000 $ US</b> au total.</>,
    chips: ["Inscription gratuite", "Aucun minimum", "Votre propre lien d'inscription"],
    inflTitle: "Un grand bonus pour vos influenceurs",
    inflSub: "Quand vous amenez vos influenceurs sur Bingg Bongg, dites-leur : une fois inscrits, ils peuvent eux aussi inscrire leurs propres abonnés — et gagner les mêmes 5 %, jusqu'à 1 000 000 $ US.",
    infl: [
      ["Votre agence", "Inscrit vos influenceurs avec le lien de votre agence."],
      ["Vos influenceurs", "Inscrivent leurs propres abonnés avec leur propre lien."],
      ["Ils gagnent 5 % aussi", "Sur tout ce que gagne chaque abonné — jusqu'à 1 000 000 $ US, comme vous."],
    ],
    advTitle: "Amenez des annonceurs — de tout pays",
    advSub: "Quand un annonceur que vous amenez publie une publicité sur Bingg Bongg, vous gagnez une commission unique sur chaque publicité, pour chaque zone de diffusion.",
    advCols: ["Maroc, Tunisie et la plupart des pays", "Golfe, États-Unis, Europe et grands marchés"],
    advRows: [["Ville", "25 $", "100 $"], ["Région / province", "100 $", "500 $"], ["Tout le pays", "250 $", "1 000 $"]],
    earlyTitle: "Rejoignez-nous tôt — l'avenir appartient à ceux qui se lèvent tôt",
    earlyBig: "Une toute nouvelle entreprise de réseau social, conçue pour concurrencer TikTok.",
    earlyBody: "Les partenaires qui nous rejoignent maintenant grandissent avec nous dès le premier jour.",
    howTitle: "Comment ça marche",
    how: [
      ["Contactez-nous", "Répondez à notre e-mail ou écrivez à steve@binggbongg.com, et nous créons le compte de votre agence."],
      ["Recevez votre propre lien", "Votre agence reçoit son propre lien. Chaque membre qui s'inscrit avec est compté pour votre agence."],
      ["Gagnez un bonus de 5 %", "Sur tout ce que gagne sur Bingg Bongg chaque membre que vous inscrivez — tant qu'il est actif, jusqu'à 1 000 000 $ US au total."],
    ],
    whyTitle: "Pourquoi les agences gagnent",
    why: [
      ["Vos audiences", "Vous touchez déjà les bonnes personnes."],
      ["Votre créativité", "Vos campagnes, vos créateurs, votre style."],
      ["Une récompense durable", "Le bonus continue de grandir tant que vos membres sont actifs."],
    ],
    appTitle: "Qu'est-ce que Bingg Bongg ?",
    appSub: "Une nouvelle application sociale de vidéo en direct, de battles, de jeux et de créateurs.",
    app: [
      ["live", "Vidéo en direct", "Les membres font des lives depuis leur téléphone, se regardent, discutent et envoient des cadeaux."],
      ["battle", "Plus de 20 modes de battle", "Du face-à-face aux grandes battles de groupe."],
      ["games", "Plus de 100 jeux à toucher", "Dans les salles en direct, plus notre propre Bingg Bongg Banger."],
      ["puzzle", "Bingg Bongg Puzzle", "1 000 pièces qui apparaissent partout dans l'application."],
      ["sing", "Concours de chant", "Chaque mois, les membres chantent en direct et les fans votent."],
      ["gifts", "Revenus des créateurs", "Les créateurs gagnent grâce à chaque cadeau de leurs fans."],
    ],
    stats: (n: string) => [[n, "membres"], ["Philippines et Indonésie", "marchés de lancement"], ["Google Play et App Store", "disponible maintenant"]],
    companyTitle: "L'entreprise",
    footer: "Conditions d'utilisation", privacy: "Politique de confidentialité",
  },
} as const;

const ES = ["mexico", "spain", "colombia", "argentina", "peru", "venezuela", "chile", "ecuador", "guatemala", "cuba", "bolivia",
  "dominican republic", "honduras", "paraguay", "el salvador", "nicaragua", "costa rica", "panama", "uruguay", "puerto rico", "equatorial guinea"];
const PT = ["brazil", "brasil", "portugal", "angola", "mozambique", "cape verde", "guinea-bissau", "sao tome and principe", "timor-leste"];
const FR = ["morocco", "tunisia", "france", "belgium", "haiti", "senegal", "ivory coast", "cote d'ivoire", "côte d'ivoire", "cameroon",
  "mali", "burkina faso", "niger", "guinea", "benin", "togo", "gabon", "congo", "democratic republic of the congo", "madagascar", "monaco", "luxembourg"];
const AR = ["saudi arabia", "united arab emirates", "uae", "egypt", "iraq", "jordan", "kuwait", "qatar", "bahrain", "oman", "yemen", "syria",
  "lebanon", "palestine", "libya", "algeria", "sudan", "mauritania"];
/** The member's country (their saved session), else the device's time zone, as an agency page language. */
function countryLang(): Lang | null {
  let c = "";
  try { c = String(JSON.parse(localStorage.getItem("bb.session") || "{}")?.user?.country || "").trim().toLowerCase(); } catch { /* none */ }
  if (c === "philippines" || c === "ph") return "tl";
  if (c === "indonesia" || c === "id") return "id";
  if (ES.includes(c)) return "es";
  if (PT.includes(c)) return "pt";
  if (FR.includes(c)) return "fr";   // Morocco and Tunisia get French (Steve's agency emails, 11-29)
  if (AR.includes(c)) return "ar";
  if (c) return "en";
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* old browser */ }
  if (tz === "Asia/Manila") return "tl";
  if (["Asia/Jakarta", "Asia/Pontianak", "Asia/Makassar", "Asia/Jayapura"].includes(tz)) return "id";
  if (tz.startsWith("America/Sao_Paulo") || ["America/Fortaleza", "America/Recife", "America/Bahia", "America/Manaus", "America/Belem", "Europe/Lisbon"].includes(tz)) return "pt";
  if (["Africa/Casablanca", "Africa/Tunis", "Europe/Paris", "Europe/Brussels", "Africa/Dakar", "Africa/Abidjan"].includes(tz)) return "fr";
  if (["Asia/Riyadh", "Asia/Dubai", "Africa/Cairo", "Asia/Baghdad", "Asia/Amman", "Asia/Kuwait", "Asia/Qatar", "Asia/Bahrain", "Asia/Muscat", "Asia/Beirut", "Africa/Algiers", "Africa/Tripoli", "Africa/Khartoum"].includes(tz)) return "ar";
  if (["America/Mexico_City", "America/Bogota", "America/Lima", "America/Argentina/Buenos_Aires", "America/Santiago", "America/Caracas", "America/Guayaquil", "America/Guatemala", "America/Havana", "America/La_Paz", "America/Santo_Domingo", "America/Tegucigalpa", "America/Asuncion", "America/El_Salvador", "America/Managua", "America/Costa_Rica", "America/Panama", "America/Montevideo", "Europe/Madrid"].includes(tz)) return "es";
  return null;
}

function startLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "id" || q === "en" || q === "tl" || q === "es" || q === "pt" || q === "ar" || q === "fr") return q;
    if (q === "fil") return "tl";
  } catch { /* old browser */ }
  // Steve, 2026-11-29: "it will link them to that country's language by default" — the signed-in member's
  // profile country first, then the device's time zone, then the browser's language.
  const byCountry = countryLang();
  if (byCountry) return byCountry;
  const langs = (navigator.languages?.length ? navigator.languages : [navigator.language || ""]).map((l) => l.toLowerCase());
  if (langs[0]?.startsWith("fil") || langs[0]?.startsWith("tl")) return "tl";
  if (langs[0]?.startsWith("es")) return "es";
  if (langs[0]?.startsWith("pt")) return "pt";
  if (langs[0]?.startsWith("ar")) return "ar";
  if (langs[0]?.startsWith("fr")) return "fr";
  return langs[0]?.startsWith("id") || langs[0]?.startsWith("in") ? "id" : "en";
}

/** "Over 5,500" style: the real member count, rounded DOWN to the hundred below (500s once past 5,000). */
function roundDown(n: number, lang: Lang): string {
  const step = n >= 5000 ? 500 : 100;
  const v = Math.floor(n / step) * step;
  return v.toLocaleString(lang === "id" ? "id-ID" : lang === "pt" ? "pt-BR" : "en-US") + "+";
}

export function AgenciesPage() {
  const [lang, setLang] = useState<Lang>(startLang);
  const [members, setMembers] = useState<number>(5500);
  const t = TX[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = (lang === "en" || lang === "tl" ? "Agency Partner Program" : TX[lang].eyebrow) + " – Bingg Bongg";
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
    <div className="ag" dir={lang === "ar" ? "rtl" : "ltr"}>
      <header className="ag-top">
        <a className="ag-brand" href="/agencies">
          <img src="/logo_round.png" alt="" width={44} height={44} />
          <span><b>Bingg Bongg</b><small>{t.eyebrow}</small></span>
        </a>
        <div className="ag-langs" role="group" aria-label="Language">
          <button type="button" className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => pick("en")}>English</button>
          <button type="button" className={lang === "id" ? "on" : ""} aria-pressed={lang === "id"} onClick={() => pick("id")}>Bahasa Indonesia</button>
          <button type="button" className={lang === "tl" ? "on" : ""} aria-pressed={lang === "tl"} onClick={() => pick("tl")}>Tagalog</button>
          <button type="button" className={lang === "es" ? "on" : ""} aria-pressed={lang === "es"} onClick={() => pick("es")}>Español</button>
          <button type="button" className={lang === "pt" ? "on" : ""} aria-pressed={lang === "pt"} onClick={() => pick("pt")}>Português</button>
          <button type="button" className={lang === "ar" ? "on" : ""} aria-pressed={lang === "ar"} onClick={() => pick("ar")}>العربية</button>
          <button type="button" className={lang === "fr" ? "on" : ""} aria-pressed={lang === "fr"} onClick={() => pick("fr")}>Français</button>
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
