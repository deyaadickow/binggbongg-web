// "Everything Bingg Bongg Does" (Steve, 2026-10-18).
//
// Steve: "Let's put a chip for every feature that we have, we need everyone to know how much our
// app has to offer." The goal is right; a chip row is the wrong instrument for it. There are 54
// headings in the App Features explainer and about 32 places a member can actually GO, and a row
// of fifty chips buries the seven people use — including Shop and Photo Styles, which were only
// just added. So: one tile per feature, on a page built to be browsed.
//
// Two rules this page lives by:
//
//  1. EVERY TILE IS HONEST ABOUT WHERE THE FEATURE IS. A tile either links somewhere real on the
//     web, or it says plainly that the feature is in the phone app. A grid of 40 tiles where a
//     third do nothing when tapped would be worse than no grid.
//     Steve, 2026-10-20: "Make all 8 tiles open the same as the phones. each tile will link to
//     the same page as on the phones." The eight that still said "the phone app" were the feed
//     filters — categories, favourites, language, age, location, advertisers, VIP badges — plus
//     Private Rooms. They are now built on the web too (pages/BrowsePages.tsx), so EVERY tile
//     in this directory opens something.
//  2. IT IS DATA, NOT MARKUP. Adding a feature is one row in FEATURES below. The same reasoning
//     as the Photo Styles table: the list is going to keep growing, and it must not need
//     redesigning to do it.
//
// Translated into Spanish, Filipino and Indonesian (2026-10-18), from ONE source shared with
// both phones: the same 109 key names exist in strings.xml, Localizable.strings and the web
// dictionary, so a feature's wording is written once and lands on all three.
import { BingoCardIcon } from "../components/BingoCardIcon";
import { GoldNugget } from "../components/GoldDigger";
import { FeatureIcon } from "../components/ArtIcon";
import { Link } from "react-router-dom";
import { currentLang, translate, useT, type StringKey } from "../lib/i18n";
import { PageTitle } from "../components/PageTitle";
import { useSession } from "../lib/session";
import { useEffect, useState } from "react";
import { fetchFeatureVideos, featureVideoLabels, featureVideoSources } from "../lib/featureVideos";
import { IDEA_SUPPORT_REASON } from "../lib/ideas";
import { FeatureVideoPlayer, type PlayerItem } from "../components/FeatureVideoPlayer";
import { useContestOn } from "../lib/contests";
import { usePodcastEnabled } from "../lib/podcast";
import { useFreeCoinsListed } from "../lib/freeCoins";
import { useSingingContestEnabled } from "../lib/singingContest";
import { partnerEntryVisible, useMyPartnership } from "../lib/partnership";
import { useSpeedDatingEnabled } from "../lib/speedDating";
import { usePuzzleEnabled } from "../lib/puzzle";
import { useShopListingsEnabled } from "../lib/shopListings";

export interface Feature {
  icon: string;
  nameKey: StringKey;
  /** The name shown, when it differs from the tile's key (the key also finds its feature video, the
   *  same key on all three platforms, so a renamed tile keeps its key). */
  labelKey?: StringKey;
  blurbKey: StringKey;
  /** Where it lives on the web. Omitted means it is a phone-app feature. */
  to?: string;
  /** Where it lives when the page language is Filipino/Tagalog (fil or tl), when that differs. */
  toFil?: string;
  /** Where to find it on the phone, shown when there is no web route. */
  whereKey?: StringKey;
  /** Your OWN profile, whose id is only known once somebody is signed in. */
  myProfile?: true;
  /** With myProfile: the profile tab to open (e.g. "playlists"). */
  profileTab?: string;
  /** Shown only while the admin has a contest switched on (Steve, 2026-11-01:
   *  "remove all singing contest from the app for now, we will start the contest in the
   *  future"). Switching one on in the admin panel brings the tile back, no deploy. */
  contestOnly?: true;
  /** The key its feature video is stored under, when it is not nameKey (Country Battle's tile is
   *  named by cb_title, its video key is "country_battle" on all three platforms). */
  videoKey?: string;
  /** Shown only while the Bingg Bongg Podcast is switched on (podcast_enabled). */
  podcastOnly?: true;
  /** Shown only while the monthly Singing Contest is switched on (fetchSingingContest enabled:true). */
  singingOnly?: true;
  /** Hidden when fetchFreeCoins answers with nothing to list (every reward set to 0). */
  freeCoinsOnly?: true;
  /** Shown only while the Partnership Program is switched on (fetchMyPartnership program_enabled). */
  partnerOnly?: true;
  /** Shown only while Bingg Bongg Speed Dating is switched on (fetchSpeedDatingEnabled). */
  speedDatingOnly?: true;
  shopListingsOnly?: true;
  /** Shown only while Bingg Bongg Puzzle is on for this member (fetchPuzzleEnabled). */
  puzzleOnly?: true;
}

export interface Section {
  titleKey: StringKey;
  features: Feature[];
}

export const FEATURES: Section[] = [
  {
    // Steve, 2026-10-25: these two were tabs at the top; they are #1 and #2 here now. The
    // Features Videos page is #3 (2026-10-29).
    titleKey: "fsec_featured",
    features: [
      // Steve, 2026-11-16: "add the referral program the first one on the list above exciting news."
      { icon: "💸", nameKey: "fname_referral_program", blurbKey: "fblurb_referral_program", to: "/referral-program" },
      // Partnership Program (Steve, 2026-11-27). Hidden until partner_program_enabled is on.
      { icon: "🤝", nameKey: "fname_partnership", blurbKey: "fblurb_partnership", to: "/partnership", partnerOnly: true },
      // Advertising Agencies (Steve, 2026-11-29: "Advertising Agencies -------- Videos"): the agency explainer page in the
      // member's country language (its own picker), and the agency videos in every language.
      { icon: "🏢", nameKey: "fname_advertising_agencies", blurbKey: "fblurb_advertising_agencies", to: "/agencies" },
      // Advertising Agent (Steve, 2026-11-29: "'Advertising Agent': every member can become one."), next to the other two.
      { icon: "🧑‍💼", nameKey: "fname_ad_agent", blurbKey: "fblurb_ad_agent", to: "/ad-agent" },
      // Bingg Bongg Shop — link listings (Steve, 2026-11-29). Hidden until the Shop Listings switch is on.
      { icon: "🛍️", nameKey: "fname_bb_shop", blurbKey: "fblurb_bb_shop", to: "/bb-shop", shopListingsOnly: true },
      // Sell Ads in Your Town (Steve, 2026-11-29): members sign up local businesses and earn the ad commission.
      { icon: "🏪", nameKey: "fname_sell_ads", blurbKey: "fblurb_sell_ads", to: "/sell-ads" },
      // Bingg Bongg Speed Dating (Steve, 2026-11-28): opens Go Live with Speed Dating on. Hidden until speed_dating_enabled is on.
      { icon: "💛", nameKey: "fname_speed_dating", blurbKey: "fblurb_speed_dating", to: "/go-live?speed_dating=1", speedDatingOnly: true },
      // Steve, 2026-11-23: "Remove BB Algorithm from here [the Information Center] and add it to 100+
      // Features and 120+ videos." The video is 120+ Videos row 86 (English) / 87 (Tagalog).
      { icon: "🧠", nameKey: "fname_bb_algorithm", blurbKey: "fblurb_bb_algorithm", to: "/feature-videos?play=86", toFil: "/feature-videos?play=87" },
      // Steve, 2026-11-18: the Bingg Bongg AI Assistant — the same popup as the Bingg / Bongg icon on the feed.
      { icon: "🐼", nameKey: "fname_ai_assistant", blurbKey: "fblurb_ai_assistant", to: "/?assistant=1" },
      // Pre-Launch Special (Steve, 2026-11-10; changed 2026-11-11 to 100 FBBs each: "1000 free BBs is too much, make it 100 Free BBs" — "We will give everyone 1000 FBBs
      // from day one, and every new member" — no refill, no wipe).
      { icon: "🎉", nameKey: "fname_prelaunch", blurbKey: "fblurb_prelaunch", to: "/pre-launch" },
      // Monthly Singing Contest (Steve, 2026-11-26). Hidden until singing_contest_enabled is on.
      { icon: "🎙️", nameKey: "fname_singing_contest", blurbKey: "fblurb_singing_contest", to: "/singing-contest", singingOnly: true },
      { icon: "🎤", nameKey: "fname_philippine_singing_contest", blurbKey: "fblurb_philippine_singing_contest", to: "/featured-contest", contestOnly: true },
      { icon: "📣", nameKey: "fname_exciting_news", blurbKey: "fblurb_exciting_news", to: "/exciting-news" },
      // Steve, 2026-10-29: "make another page that's called 'Bingg Bongg Features Videos' and add
      // all the videos on that page with a header on each feature" — every feature's 60-second video.
      { icon: "🎞️", nameKey: "fname_feature_videos_page", blurbKey: "fblurb_feature_videos_page", to: "/feature-videos" },
    ],
  },
  {
    titleKey: "fsec_going_live",
    features: [
      { icon: "🔴", nameKey: "fname_go_live", blurbKey: "fblurb_go_live", to: "/go-live" },
      // Multi-live 24 (Steve, 2026-11-05): Go Live picks Members on camera 2..24.
      { icon: "👥", nameKey: "fname_multi_live_24", blurbKey: "fblurb_multi_live_24", to: "/go-live", videoKey: "multi_live" },
      { icon: "🖥️", nameKey: "fname_go_live_from_your_computer", blurbKey: "fblurb_go_live_from_your_computer", to: "/go-live/computer" },
      { icon: "📺", nameKey: "fname_live_now", blurbKey: "fblurb_live_now", to: "/live" },
      // Bingg Bongg Podcast (Steve, 2026-11-10). Hidden until podcast_enabled is on.
      { icon: "🎙", nameKey: "fname_bingg_bongg_podcast", blurbKey: "fblurb_bingg_bongg_podcast", to: "/podcasts", podcastOnly: true },
      { icon: "👀", nameKey: "fname_watch_up_to_6_lives_at_once", blurbKey: "fblurb_watch_up_to_6_lives_at_once", to: "/feature/watch-6-lives", whereKey: "fwhere_the_phone_app" },
      { icon: "🚪", nameKey: "fname_private_rooms", blurbKey: "fblurb_private_rooms", to: "/browse/private-rooms" },
      { icon: "📡", nameKey: "fname_go_live_on_6_platforms", blurbKey: "fblurb_go_live_on_6_platforms", to: "/settings/simulcast" },
      { icon: "🎙️", nameKey: "fname_text_to_voice", blurbKey: "fblurb_text_to_voice", to: "/feature/text-to-voice", whereKey: "fwhere_the_live_room" },
      { icon: "🌐", nameKey: "fname_live_translation", blurbKey: "fblurb_live_translation", to: "/feature/live-translation", whereKey: "fwhere_the_live_room" },
      { icon: "🛡️", nameKey: "fname_your_moderators", blurbKey: "fblurb_your_moderators", to: "/settings/moderators" },
      { icon: "🔁", nameKey: "fname_a_message_that_repeats", blurbKey: "fblurb_a_message_that_repeats", to: "/feature/repeating-message", whereKey: "fwhere_the_live_room" },
    ],
  },
  {
    titleKey: "fsec_battles",
    features: [
      { icon: "⚔️", nameKey: "fname_n11_battle_modes", blurbKey: "fblurb_n11_battle_modes", to: "/battles", whereKey: "fwhere_the_live_room" },
      // Build Your Houses (Steve, 2026-11-05): every coin won in a battle lays one brick.
      { icon: "🏠", nameKey: "fname_build_your_houses", blurbKey: "fblurb_build_your_houses", to: "/houses", videoKey: "build_your_houses" },
      { icon: "🏆", nameKey: "fname_pk_battle_contests", blurbKey: "fblurb_pk_battle_contests", to: "/pk-contests", whereKey: "fwhere_the_live_room" },
      // Steve, 2026-11-01: "we will not start this battle until we have a few thousand members. but we
      // will announce it with one of the feature with a video" — so the tile shows to EVERYONE even
      // while the switch is off; the page explains it and says it is coming soon.
      { icon: "🌏", nameKey: "cb_title", blurbKey: "cb2_tagline", to: "/country-battle", videoKey: "country_battle" },
      // Country Battle v2 (Steve, 2026-11-03): "We will have a lifetime Bragging rights battle board,
      // for every day, and we will show the top 100 with the most score daily."
      { icon: "🏅", nameKey: "cb2_board", blurbKey: "cb2_board_blurb", to: "/country-battle/board" },
      // Country Board (Steve, 2026-11-11): "Make every country fight for its pride" — every country's
      // points, and "your country is losing to X by N points".
      { icon: "🗺️", nameKey: "fname_country_board", blurbKey: "fblurb_country_board", to: "/country-board" },
      { icon: "💣", nameKey: "fname_power_ups", blurbKey: "fblurb_power_ups", to: "/feature/power-ups", whereKey: "fwhere_the_live_room" },
      { icon: "🔍", nameKey: "fname_find_a_battle", blurbKey: "fblurb_find_a_battle", to: "/settings/find-a-battle" },
      { icon: "📊", nameKey: "fname_battle_rankings", blurbKey: "fblurb_battle_rankings", to: "/feature/battle-rankings", whereKey: "fwhere_the_live_room" },
      { icon: "🥇", nameKey: "fname_lifetime_battle_board", blurbKey: "fblurb_lifetime_battle_board", myProfile: true, whereKey: "fwhere_your_profile" },
      { icon: "🎖️", nameKey: "fname_battle_badge", blurbKey: "fblurb_battle_badge", myProfile: true, whereKey: "fwhere_your_profile" },
      { icon: "🔥", nameKey: "fname_streak_and_flames", blurbKey: "fblurb_streak_and_flames", myProfile: true, whereKey: "fwhere_your_profile" },
      { icon: "🌍", nameKey: "fname_country_vs_country", blurbKey: "fblurb_country_vs_country", to: "/cvc" },
      { icon: "🗓", nameKey: "fname_lives_and_battles_schedule", blurbKey: "fblurb_lives_and_battles_schedule", to: "/upcoming" },
      { icon: "🎭", nameKey: "fname_friendly_punishments", blurbKey: "fblurb_friendly_punishments", to: "/feature/friendly-punishments", whereKey: "fwhere_the_live_room" },
    ],
  },
  {
    titleKey: "fsec_games",
    features: [
      // Gold Digger (Steve, 2026-11-17): "World wide Gold diggers. When you see gold click it and it's yours."
      { icon: "gold_nugget", nameKey: "fname_gold_digger", blurbKey: "fblurb_gold_digger", to: "/gold-digger" },
      // Bingg Bongg Puzzle (Steve, 2026-11-28). Hidden until puzzle_enabled is on.
      { icon: "🧩", nameKey: "fname_puzzle", blurbKey: "fblurb_puzzle", to: "/puzzle", puzzleOnly: true },
      { icon: "🎮", nameKey: "fname_n99_tap_games", blurbKey: "fblurb_n99_tap_games", to: "/feature/tap-games", whereKey: "fwhere_the_live_room" },
      { icon: "bingo_card", nameKey: "fname_bingg_bongg_bingo", blurbKey: "fblurb_bingg_bongg_bingo", to: "/feature/bingo", whereKey: "fwhere_the_live_room" },
      // Guessing Games is hidden (Steve, 2026-10-27) — its tile comes back with it:
      // { icon: "🔮", nameKey: "fname_guessing_games", blurbKey: "fblurb_guessing_games", to: "/live", whereKey: "fwhere_the_live_room" },
      { icon: "🧠", nameKey: "fname_trivia_night", labelKey: "fname_quiz_games", blurbKey: "fblurb_quiz_games", to: "/feature/quiz-games", whereKey: "fwhere_the_live_room" },
      { icon: "🔤", nameKey: "fname_word_search", blurbKey: "fblurb_word_search", to: "/feature/word-search", whereKey: "fwhere_the_live_room" },
      // Steve, 2026-11-02: "Yes, build both on all three platforms" — a word hides behind the host.
      { icon: "🫣", nameKey: "fname_whats_behind_me", blurbKey: "fblurb_whats_behind_me", to: "/feature/whats-behind-me", whereKey: "fwhere_the_live_room" },
      // Steve, 2026-11-22: "Voting game Feature" — the host's question, the room votes with BBs.
      { icon: "🗳️", nameKey: "fname_live_vote", blurbKey: "fblurb_live_vote", to: "/feature/live-vote", whereKey: "fwhere_the_live_room" },
      // Steve, 2026-11-23: "build it as a live game, Call it Bingg Bongg Banger" — connect-the-line, viewers boost.
      { icon: "💥", nameKey: "fname_banger", blurbKey: "fblurb_banger", to: "/feature/banger", whereKey: "fwhere_the_live_room" },
      { icon: "🏁", nameKey: "fname_race_games", blurbKey: "fblurb_race_games", to: "/feature/race-games", whereKey: "fwhere_the_live_room" },
      { icon: "🧩", nameKey: "fname_one_stroke_and_block_escape", blurbKey: "fblurb_one_stroke_and_block_escape", to: "/feature/puzzles", whereKey: "fwhere_the_live_room" },
      { icon: "🏅", nameKey: "fname_game_leaderboards", blurbKey: "fblurb_game_leaderboards", to: "/feature/game-leaderboards", whereKey: "fwhere_the_live_room" },
    ],
  },
  {
    titleKey: "fsec_videos_photos_and_news",
    features: [
      { icon: "🎬", nameKey: "fname_videos", blurbKey: "fblurb_videos", to: "/upload" },
      // Steve, 2026-10-30: "Build the green screen for feed videos on all platforms".
      { icon: "🟩", nameKey: "fname_green_screen", blurbKey: "fblurb_green_screen", to: "/green-screen" },
      // Steve, 2026-11-16: "Build all three on all 3 platforms" — the editor, Text posts, Photo slideshows.
      { icon: "🎞️", nameKey: "fname_video_editor", blurbKey: "fblurb_video_editor", to: "/editor" },
      { icon: "🔤", nameKey: "fname_text_post", blurbKey: "fblurb_text_post", to: "/text-post" },
      { icon: "🖼️", nameKey: "fname_photo_slideshow", blurbKey: "fblurb_photo_slideshow", to: "/slideshow" },
      // Steve, 2026-11-16: "Build Bingg Bongg Song, 299 BBs, 3 free previews".
      { icon: "♪", nameKey: "fname_bingg_bongg_song", blurbKey: "fblurb_bingg_bongg_song", to: "/bingg-bongg-song" },
      // Steve, 2026-11-17: "Just like Bingg Bongg Song ... 60 seconds video ads for members for 500 BBs".
      { icon: "🎬", nameKey: "fname_bingg_bongg_video_ad", blurbKey: "fblurb_bingg_bongg_video_ad", to: "/bingg-bongg-video-ad" },
      { icon: "🖼️", nameKey: "fname_photos", blurbKey: "fblurb_photos", to: "/photos" },
      { icon: "✨", nameKey: "fname_photo_styles", blurbKey: "fblurb_photo_styles", to: "/cartoon" },
      // Steve, 2026-11-02: big words behind the person in a photo, drawn on the device.
      { icon: "🖼️", nameKey: "fname_text_behind_photo", blurbKey: "fblurb_text_behind_photo", to: "/text-behind-photo" },
      { icon: "🦖", nameKey: "fname_monster_videos", blurbKey: "fblurb_monster_videos", to: "/monster" },
      // Social (Steve, 2026-11-17): Stories, Polls & stickers, and Playlists on your profile's Playlists tab.
      { icon: "⭕", nameKey: "fname_stories", blurbKey: "fblurb_stories", to: "/stories" },
      { icon: "📊", nameKey: "fname_polls_stickers", blurbKey: "fblurb_polls_stickers", to: "/upload?stickers=1" },
      // Steve, 2026-11-20: video folders on your profile (Dancing, Singing, My Wedding...).
      { icon: "📁", nameKey: "fname_profile_folders", blurbKey: "fblurb_profile_folders", myProfile: true, profileTab: "videos", whereKey: "fwhere_your_profile" },
      // Steve, 2026-11-20: "organize and number their videos ... from video #1 through Video #100".
      { icon: "#️⃣", nameKey: "fname_video_series", blurbKey: "fblurb_video_series", myProfile: true, profileTab: "videos", whereKey: "fwhere_your_profile" },
      { icon: "📑", nameKey: "fname_playlists", blurbKey: "fblurb_playlists", myProfile: true, profileTab: "playlists", whereKey: "fwhere_your_profile" },
      // Drafts, Q&A and Nearby (Steve, 2026-11-17: "All").
      { icon: "🗂️", nameKey: "fname_drafts", blurbKey: "fblurb_drafts", to: "/drafts" },
      { icon: "❓", nameKey: "fname_qa", blurbKey: "fblurb_qa", myProfile: true, profileTab: "qa", whereKey: "fwhere_your_profile" },
      { icon: "📍", nameKey: "fname_nearby", blurbKey: "fblurb_nearby", to: "/?feed=nearby" },
      { icon: "🔮", nameKey: "fname_lucky_numbers_and_horoscope", blurbKey: "fblurb_lucky_numbers_and_horoscope", to: "/lucky" },
    ],
  },
  {
    titleKey: "fsec_money",
    features: [
      // Creators and money (Steve, 2026-11-17): "Paid subscriptions to a creator. Paid video series.
      // Scheduling posts ahead of time."
      { icon: "💎", nameKey: "fname_subscriptions", blurbKey: "fblurb_subscriptions", to: "/subscriptions" },
      { icon: "🎬", nameKey: "fname_series", blurbKey: "fblurb_series", to: "/series" },
      { icon: "🗓", nameKey: "fname_scheduled_posts", blurbKey: "fblurb_scheduled_posts", to: "/scheduled" },
      // Steve, 2026-11-10: "These are free coins to give away ... This is money you earn".
      { icon: "🪙", nameKey: "fname_free_coins", blurbKey: "fblurb_free_coins", to: "/free-coins", freeCoinsOnly: true },
      { icon: "🪙", nameKey: "fname_coins_and_gifts", blurbKey: "fblurb_coins_and_gifts", to: "/wallet" },
      // Steve, 2026-10-19: "Add another box for Purchase Coins and link them to the website."
      // On the web the website IS here, so it goes to the Wallet, where the checkout lives.
      { icon: "💳", nameKey: "fname_purchase_coins", blurbKey: "fblurb_purchase_coins", to: "/wallet" },
      { icon: "💸", nameKey: "fname_getting_paid_out", blurbKey: "fblurb_getting_paid_out", to: "/wallet/redeem" },
      { icon: "📅", nameKey: "fname_monthly_statement", blurbKey: "fblurb_monthly_statement", to: "/wallet/statements" },
      // Ads for Referrals (Steve, 2026-11-11): every downloadable video ad to post with your code,
      // and the $100 offer video. Right after Referral Program; the phones put it in the same place.
      { icon: "📣", nameKey: "fname_ads_for_referrals", blurbKey: "fblurb_ads_for_referrals", to: "/ads-for-referrals" },
      // VIP Agent (Steve, 2026-11-14): agents apply and send their influencers; the admin approves.
      // VIP Referral Member tile REMOVED (Steve, 2026-11-12: "remove the VIP tile") — every member gets up to $100 now.
      { icon: "🤝", nameKey: "fname_share_earn_10", blurbKey: "fblurb_share_earn_10", to: "/settings/referrals" },
      { icon: "💝", nameKey: "fname_who_supported_me", blurbKey: "fblurb_who_supported_me", to: "/support" },
      // Steve, 2026-10-31: "Can we add analytics for all members?" -> "In the app, for each member".
      { icon: "📈", nameKey: "fname_my_analytics", blurbKey: "fblurb_my_analytics", to: "/my-analytics" },
      { icon: "🏪", nameKey: "fname_bingg_bongg_shop", blurbKey: "fblurb_bingg_bongg_shop", to: "/shop" },
      // Video Ad Gig retired 2026-11-17 (Steve: "we can eliminate our influencers ads jobs and we can just do ours"):
      // { icon: "🎥", nameKey: "fname_video_ad_gig", blurbKey: "fblurb_video_ad_gig", to: "/gigs" },
      { icon: "🎤", nameKey: "fname_your_own_live_show", blurbKey: "fblurb_your_own_live_show", to: "/my-show" },
    ],
  },
  {
    titleKey: "fsec_advertising",
    features: [
      { icon: "📢", nameKey: "fname_advertise_your_video", blurbKey: "fblurb_advertise_your_video", to: "/settings/advertise" },
      { icon: "🏬", nameKey: "fname_business_pages", blurbKey: "fblurb_business_pages", to: "/business" },
      { icon: "🖨️", nameKey: "fname_printable_flyers", blurbKey: "fblurb_printable_flyers", to: "/settings/printable-ads" },
    ],
  },
  {
    titleKey: "fsec_everything_else",
    features: [
      { icon: "🏆", nameKey: "fname_talent_contests", blurbKey: "fblurb_talent_contests", to: "/enter-contest", contestOnly: true },

      { icon: "🎂", nameKey: "fname_birthdays", blurbKey: "fblurb_birthdays", to: "/birthdays" },

      { icon: "✅", nameKey: "fname_get_verified", blurbKey: "fblurb_get_verified", to: "/settings/verification" },

      { icon: "📱", nameKey: "fname_my_qr_code", blurbKey: "fblurb_my_qr_code", to: "/settings/qr" },

      { icon: "🔎", nameKey: "fname_search", blurbKey: "fblurb_search", to: "/search" },

      // Finding videos (Steve, 2026-11-16).
      { icon: "🧭", nameKey: "fname_discover", blurbKey: "fblurb_discover", to: "/discover" },

      { icon: "🚷", nameKey: "fname_filter_keywords", blurbKey: "fblurb_filter_keywords", to: "/settings/filter-keywords", whereKey: "fwhere_settings" },

      // Safety and wellbeing (Steve, 2026-11-17).
      { icon: "⏳", nameKey: "fname_screen_time", blurbKey: "fblurb_screen_time", to: "/settings/screen-time", whereKey: "fwhere_settings" },

      { icon: "👨‍👧", nameKey: "fname_family_pairing", blurbKey: "fblurb_family_pairing", to: "/settings/family-pairing", whereKey: "fwhere_settings" },

      { icon: "🛡️", nameKey: "fname_restricted_mode", blurbKey: "fblurb_restricted_mode", to: "/settings/restricted-mode", whereKey: "fwhere_settings" },

      { icon: "🎭", nameKey: "fname_virtual_look", blurbKey: "fblurb_virtual_look", to: "/settings/virtual-look" },

      { icon: "⭐", nameKey: "fname_vip_voter_badges", blurbKey: "fblurb_vip_voter_badges", to: "/browse/vip-badges" },

      { icon: "💬", nameKey: "fname_direct_messages", blurbKey: "fblurb_direct_messages", to: "/messages" },

      { icon: "🔔", nameKey: "fname_notifications_kept", blurbKey: "fblurb_notifications_kept", to: "/notifications" },

      { icon: "📢", nameKey: "fname_announcements", blurbKey: "fblurb_announcements", to: "/announcements" },

      { icon: "🗣️", nameKey: "fname_n53_languages", blurbKey: "fblurb_n53_languages", to: "/settings/language" },

      { icon: "📝", nameKey: "fname_to_do_list", blurbKey: "fblurb_to_do_list", to: "/settings/todo", whereKey: "fwhere_settings" },

      { icon: "🆘", nameKey: "fname_support", blurbKey: "fblurb_support", to: "/settings/support" },

      // Web-only tiles, kept last so the numbers above match the phones.
      { icon: "🤖", nameKey: "fname_virtual_battles", blurbKey: "fblurb_virtual_battles", to: "/settings/virtual-battles" },

      { icon: "❓", nameKey: "fname_help_and_faq", blurbKey: "fblurb_help_and_faq", to: "/settings/faq" },

      { icon: "✉️", nameKey: "fname_contact_us", blurbKey: "fblurb_contact_us", to: "/settings/contact" },

      { icon: "ℹ️", nameKey: "fname_about_bingg_bongg", blurbKey: "fblurb_about_bingg_bongg", to: "/settings/about" },

    ],
  },
  {
    titleKey: "fsec_browse_the_feed",
    features: [
      { icon: "📺", nameKey: "fname_all_shows", blurbKey: "fblurb_all_shows", to: "/shows" },
      { icon: "📣", nameKey: "fname_advertisers", blurbKey: "fblurb_advertisers", to: "/browse/advertisers" },
      { icon: "🗂", nameKey: "fname_categories_browse", blurbKey: "fblurb_categories_browse", to: "/browse/categories" },
      { icon: "⭐", nameKey: "fname_fav_categories_browse", blurbKey: "fblurb_fav_categories_browse", to: "/browse/favourite-categories" },
      { icon: "🗣", nameKey: "fname_by_language", blurbKey: "fblurb_by_language", to: "/browse/language" },
      { icon: "🎂", nameKey: "fname_by_age_group", blurbKey: "fblurb_by_age_group", to: "/browse/age" },
      { icon: "📍", nameKey: "fname_by_location", blurbKey: "fblurb_by_location", to: "/browse/location" },
    ],
  },
  {
    // Steve, 2026-10-23: Help gets its own tab. 2026-10-25: moved to the bottom of the directory.
    titleKey: "fsec_help",
    features: [
      { icon: "🤝", nameKey: "fname_help", blurbKey: "fblurb_help", to: "/help" },
      // Password Protected Page (Steve, 2026-10-24). Added with Help, but its tile here was
      // missed — and every tile in this directory must OPEN something.
      { icon: "🔐", nameKey: "fname_vault", blurbKey: "fblurb_vault", to: "/settings/vault", whereKey: "fwhere_settings" },
      // Steve, 2026-10-25: "move it to the last of the BB features." Share Your Idea — Support with the idea reason picked; the page shows
      // the $100 bonus rules above the form when it arrives this way.
      { icon: "💡", nameKey: "fname_share_your_idea", blurbKey: "fblurb_share_your_idea", to: "/settings/support?reason=" + encodeURIComponent(IDEA_SUPPORT_REASON) },
    ],
  },
];

/** Where tapping a tile goes — also what the feed's feature promo card's TRY IT opens, so the two
 *  can never disagree. Undefined: the tile has no link. */
export function featureHref(f: Feature, userId?: number | null): string | undefined {
  if (f.myProfile) return userId ? `/profile/${userId}${f.profileTab ? `?tab=${f.profileTab}` : ""}` : "/login";
  const lang = currentLang();
  return f.toFil && (lang === "fil" || lang === "tl") ? f.toFil : f.to;
}

// Steve, 2026-10-25: "add a number on top right corner of each feature starting from #1". The
// number is the tile's place in the WHOLE directory, so a search keeps #12 as #12. Counted over
// the tiles actually shown, so a hidden contest tile does not leave the list starting at #2.
function featureNumbers(sections: Section[]): Record<string, number> {
  const numbers: Record<string, number> = {};
  sections.flatMap((sec) => sec.features).forEach((f, i) => { numbers[f.nameKey] = i + 1; });
  return numbers;
}

/** A tile's key in the game-art manifest's feature_icons: its name key without "fname_", or its
 *  video key where the name key is not an fname_ key (Country Battle -> "country_battle"). */
const featureArtKey = (f: Feature) => f.videoKey ?? f.nameKey.replace(/^fname_/, "");

/** The red star either side of every feature's name (Steve, 2026-10-30). */
const RED_STAR: React.CSSProperties = {
  color: "#E53935", fontSize: 20, lineHeight: 1, flexShrink: 0, textShadow: "0 0 8px rgba(229,57,53,0.75)",
};

function Tile({ f, number, video, onWatch, extras = [], onWatchExtra }: { f: Feature; number: number; video?: string; onWatch: () => void; extras?: { key: string; label: string }[]; onWatchExtra?: (key: string) => void }) {
  const { t } = useT();
  // The battle badge, the streak, the Lifetime Battle Board and Playlists all live on your own
  // profile, whose address needs the signed-in id. Signed out, the tile leads to the sign-in
  // page rather than nowhere.
  const { user } = useSession();
  const to = featureHref(f, user?.id);
  const inner = (
    <div className="card pad" style={{
      borderColor: "var(--gold-border)", height: "100%", position: "relative",
      display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8,
    }}>
      {/* Steve, 2026-10-30: "center everything on each box ... and add a red star icon on each side
          of the headline". The icon sits top-left, the #number top-right. */}
      <span style={{
        position: "absolute", top: 14, right: 14, color: "var(--gold)", fontWeight: 700, fontSize: 15,
        border: "1px solid var(--gold-border)", borderRadius: 999, padding: "3px 10px",
        background: "rgba(0,0,0,0.9)", fontVariantNumeric: "tabular-nums",
      }}>#{number}</span>
      {/* Top-left corner, opposite the #number (Steve, 2026-10-30). The empty line keeps the name
          below the corners. */}
      <span style={{ position: "absolute", top: 14, left: 16, fontSize: 24, lineHeight: 1 }} aria-hidden>
        <FeatureIcon artKey={featureArtKey(f)} size={32}>{f.icon === "bingo_card" ? <BingoCardIcon size={32} /> : f.icon === "gold_nugget" ? <GoldNugget size={32} /> : f.icon}</FeatureIcon>
      </span>
      <span style={{ display: "block", height: 22 }} aria-hidden />
      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, maxWidth: "100%" }}>
        <span style={RED_STAR} aria-hidden>★</span>
        {/* Steve, 2026-10-29 (circling each feature's name): "make the headline standout, somehow make it
            different" — bigger, brighter gold with a soft glow, in its own gold-outlined box. */}
        <b style={{ color: "#FFD84D", display: "inline-block", fontSize: 18, padding: "3px 10px 4px",
                    background: "#2A2205", border: "2px solid #F0C420", borderRadius: 8,
                    textShadow: "0 0 8px rgba(240,196,32,0.6)", minWidth: 0 }}>{t(f.labelKey ?? f.nameKey)}</b>
        <span style={RED_STAR} aria-hidden>★</span>
      </span>
      {/* Steve, 2026-10-19: "Make the white text readable... a little bolder." The dim grey
          was hardest to read on the phones, and the same line here was only a shade better
          over the artwork. Explicit rather than .muted, which is used site-wide. */}
      <span style={{ fontSize: 13, display: "block", color: "rgba(255,255,255,0.85)", fontWeight: 500 }}>{t(f.blurbKey)}</span>
      {/* Steve, 2026-10-19: "add all the links that you can to as many boxes that you can."
          Now that nearly every tile opens something, this line answers "where IS this?"
          rather than apologising for going nowhere — Bingg Bongg Bingo says "the live room"
          AND takes you to Live Now to find one. */}
      {f.whereKey && (
        <span style={{ fontSize: 12, color: "var(--gold)", opacity: 0.75, display: "block" }}>
          📱 {t(f.whereKey)}
        </span>
      )}
      {/* Room for the Watch video pill, which sits ON the card rather than in it: the card is
          inside the tile's link, and a button inside a link also follows the link. */}
      {video && <span style={{ display: "block", height: 38 }} aria-hidden />}
      {extras.length > 0 && <span style={{ display: "block", height: 42 }} aria-hidden />}
      {/* Steve, 2026-10-30: "center everything from top to bottom/vertically on each box". The
          corners take room at the top, so the same room is left at the bottom. */}
      <span style={{ display: "block", height: 22 }} aria-hidden />
    </div>
  );
  const tile = to
    ? <Link to={to} style={{ textDecoration: "none", display: "block", height: "100%" }}>{inner}</Link>
    : inner;
  if (!video && extras.length === 0) return tile;
  const pill: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 7, whiteSpace: "nowrap",
    background: "rgba(0,0,0,0.9)", color: "var(--gold)", fontWeight: 700, fontSize: 13,
    border: "2px solid var(--gold-border)", borderRadius: 999, padding: "6px 15px", cursor: "pointer",
  };
  return (
    <div style={{ position: "relative", height: "100%" }}>
      {tile}
      <div style={{ position: "absolute", left: 14, right: 14, bottom: 44, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        {video && <button onClick={onWatch} style={pill}>▶ {t("watch_video")}</button>}
        {extras.length > 0 && (
          <div style={{ display: "flex", gap: 8, overflowX: "auto", maxWidth: "100%", scrollbarWidth: "none" }}>
            {extras.map((x) => (
              <button key={x.key} onClick={() => onWatchExtra?.(x.key)} style={pill}>▶ {x.label}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function FeaturesPage() {
  const { t, lang } = useT();
  // Feature Videos: tile key -> URL, in the member's language (English fallback on the server).
  const [videos, setVideos] = useState<Record<string, string>>({});
  // What the player is showing: a feed of videos and where in it to start.
  const [playing, setPlaying] = useState<{ items: PlayerItem[]; start: number } | null>(null);
  const { user } = useSession();
  useEffect(() => {
    let live = true;
    fetchFeatureVideos(lang).then((v) => { if (live) setVideos(v); });
    return () => { live = false; };
  }, [lang]);
  const hasContest = useContestOn();
  const hasPodcast = usePodcastEnabled();
  const hasFreeCoins = useFreeCoinsListed();
  const hasSinging = useSingingContestEnabled(user?.id);
  const hasPartner = partnerEntryVisible(useMyPartnership(user?.id));
  const hasSpeedDating = useSpeedDatingEnabled();
  const hasPuzzle = usePuzzleEnabled();
  const hasShopListings = useShopListingsEnabled();
  const shown = FEATURES.map((s) => ({
    ...s,
    features: s.features.filter((f) => (hasContest || !f.contestOnly) && (hasPodcast || !f.podcastOnly) && (hasFreeCoins || !f.freeCoinsOnly) && (hasSinging || !f.singingOnly) && (hasPartner || !f.partnerOnly) && (hasSpeedDating || !f.speedDatingOnly) && (hasPuzzle || !f.puzzleOnly) && (hasShopListings || !f.shopListingsOnly)),
  }));
  const numbers = featureNumbers(shown);
  // Every tile's own video, in the directory's order, so the player can scroll from one feature's
  // video to the next (Steve: "scroll up and down for the next and previous feature videos").
  const feed = shown.flatMap((sec) => sec.features).filter((f) => videos[f.videoKey ?? f.nameKey])
    .map((f) => {
      const vk = f.videoKey ?? f.nameKey;
      return { key: vk, item: { url: videos[vk], title: t(f.labelKey ?? f.nameKey), sources: featureVideoSources[vk], trackKey: vk, trackLabel: translate("en", f.labelKey ?? f.nameKey) } };
    });
  const watch = (vk: string) => {
    const start = feed.findIndex((x) => x.key === vk);
    if (start >= 0) setPlaying({ items: feed.map((x) => x.item), start });
  };
  // Steve, 2026-10-19: "Please add search on top of this page." Fifty-seven tiles is a lot to
  // scroll past when you already know what you are looking for. Matches the NAME and the
  // DESCRIPTION, both translated, so "coins" finds tiles that only mention coins in their blurb.
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const sections = q
    ? shown.map((s) => ({
        ...s,
        features: s.features.filter(
          (f) => t(f.labelKey ?? f.nameKey).toLowerCase().includes(q) || t(f.blurbKey).toLowerCase().includes(q),
        ),
      })).filter((s) => s.features.length > 0)
    : shown;
  const total = sections.reduce((n, s) => n + s.features.length, 0);

  return (
    // Steve, 2026-10-18: "Please make it one banner at a time and not a 2 image thumbnail."
    // One column, and narrow enough that a banner still reads as a line of text rather than
    // stretching a dozen words across a desktop monitor. Same shape as the phones.
    <div className="page" style={{ maxWidth: 760 }}>
      {/* Steve, 2026-10-26: "Add a bullseye on the other side of the back arrow/the right side
          of the page, when i click it, it will show all languages for translations." */}
      <PageTitle backTo="/" right={
        <Link to="/settings/language" className="back-circle"
          title={t("change_language")} aria-label={t("change_language")}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
            <circle cx="12" cy="12" r="9" fill="none" stroke="#fff" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="5.2" fill="none" stroke="#fff" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2.6" fill="#F0C420" />
          </svg>
        </Link>
      }>{t("everything_bingg_bongg_does")}</PageTitle>
      {/* The plate comes from the stylesheet — see .cosmic-page .page > p.muted. */}
      <div style={{ position: "relative", marginBottom: 12 }}>
        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          style={{ width: "100%", paddingRight: 36 }}
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            aria-label={t("close")}
            style={{
              position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
              background: "none", border: 0, color: "var(--gold)", fontSize: 18, cursor: "pointer",
            }}
          >×</button>
        )}
      </div>
      {/* "N features, and counting" describes the whole list — while searching it read "1 features". */}
      {!q && (
        <p className="muted" style={{ marginTop: -4 }}>
          {t("features_count_blurb", total)}
        </p>
      )}

      {sections.map((section) => (
        <div key={section.titleKey} style={{ marginTop: 22 }}>
          {/* Steve, 2026-10-29: "make the headline standout, somehow make it different" — solid gold bar,
              bold black capitals, so a section heading never reads like a feature name. */}
          <h2 style={{ color: "#000", background: "linear-gradient(90deg, #F0C420, #D4AF37)", borderRadius: 10,
                       padding: "10px 16px", fontSize: 16, fontWeight: 800, letterSpacing: "0.08em",
                       textTransform: "uppercase", margin: "0 0 10px" }}>{t(section.titleKey)}</h2>
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: 10,
          }}>
            {section.features.map((f) => {
              const vk = f.videoKey ?? f.nameKey;
              return (
              <Tile key={f.nameKey} f={f} number={numbers[f.nameKey]} video={videos[vk]}
                onWatch={() => watch(vk)}
                extras={Object.keys(videos).filter((k) => k.startsWith(vk + "__")).sort()
                  .map((k) => ({ key: k, label: featureVideoLabels[k] ?? t("watch_video") }))}
                // An extra video (the ads on #1) plays on its own.
                onWatchExtra={(k) => setPlaying({ items: [{ url: videos[k], title: featureVideoLabels[k] ?? t(f.labelKey ?? f.nameKey), sources: featureVideoSources[k], trackKey: k, trackLabel: featureVideoLabels[k] ?? translate("en", f.labelKey ?? f.nameKey) }], start: 0 })} />
              );
            })}
          </div>
        </div>
      ))}
      {playing && <FeatureVideoPlayer items={playing.items} start={playing.start}
        country={user?.country} onClose={() => setPlaying(null)} />}
    </div>
  );
}
