import {
  BadgeIndianRupee,
  Gamepad2,
  Gift,
  Headphones,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Ticket,
  Trophy,
  Users,
  Wallet,
  Zap
} from 'lucide-react';

/*
 * Landing copy. Only claims the product backs up: matches run in the Telegram
 * bot, entry fees come from the cash/bonus wallet, results are verified by
 * admins, prizes pay for placement and kills, withdrawals go out by UPI.
 * No made-up lobbies or numbers: the only ones shown are in real bot screenshots (STEPS).
 */

export const TICKER = [
  'Erangel',
  'Bermuda',
  'Squad wars',
  'Miramar',
  'Clash Squad',
  'Sanhok',
  'Kalahari',
  'Solo showdown',
  'Livik',
  'Purgatory',
  'Duo drops',
  'Vikendi'
];

/**
 * Card colours per game (hero + Games section). Unknown games use `default`.
 * `image`: original card artwork in public/games (960 × 1200, subject in the top 40%).
 */
export const GAME_LOOK = {
  bgmi: { from: '#ff4d2e', to: '#7a0a17', tag: 'Battle royale', image: '/games/bgmi.svg' },
  free_fire: { from: '#ff2d6f', to: '#5b0a2c', tag: 'Battle royale · Clash Squad', image: '/games/free-fire.svg' },
  default: { from: '#ff2d4b', to: '#5b0a17', tag: 'Esports' }
};

/** What every lobby in the bot spells out before you pay. */
export const LOBBY_FACTS = [
  {
    icon: Gamepad2,
    title: 'Game, map & format',
    text: 'BGMI or Free Fire, the map, Solo / Duo / Squad and TPP or FPP. No surprises when the room opens.'
  },
  {
    icon: Ticket,
    title: 'Entry fee',
    text: 'Paid from your cash wallet. Some lobbies let bonus credit cover part of it, and the bot shows how much.'
  },
  {
    icon: Trophy,
    title: 'Prize split',
    text: 'Prizes for top placements plus a reward for every kill, listed rank by rank before you join.'
  },
  {
    icon: Users,
    title: 'Slots & closing time',
    text: 'See how many slots are left and when registration closes, then lock yours in.'
  },
  {
    icon: KeyRound,
    title: 'Room ID & password',
    text: 'Sent to you privately in the bot before the match starts.'
  },
  {
    icon: RotateCcw,
    title: 'Cancelled? Refunded.',
    text: 'If a match is cancelled, your full entry fee goes straight back to your wallet.'
  }
];

/**
 * The bot in four steps, each with a real screenshot from public/bot
 * (`<screen>-600.webp` and `-900.webp`, 900 × 1430). To replace one, crop to the
 * chat only: below Telegram's header, above the message box, no status bar.
 */
export const STEPS = [
  {
    title: 'Start the bot',
    text: 'Open it on Telegram, register and link your BGMI or Free Fire ID. There is no app to install.',
    screen: '/bot/home',
    alt: 'Bot home screen: a verified player with 2 game IDs linked, and buttons for Join Tournament, My Matches, Wallet, Tutorial, Profile, Refer & Earn, Support and Join Channel.'
  },
  {
    title: 'Pick a match',
    text: 'Every open match shows its entry fee. Switch between games, or list the free ones only.',
    screen: '/bot/lobbies',
    alt: 'Join Tournament screen: three open BGMI matches, one free, one for ₹50 and one for ₹100, with buttons to switch to Free Fire or show free matches only.'
  },
  {
    title: 'Check it and join',
    text: 'See slots, prizes and start time, then tap Join. The room ID and password arrive in the chat before the match.',
    screen: '/bot/match',
    alt: 'Match screen for Sunday Night War: BGMI squad TDM, free entry, 2 slots left, ₹50 prize pool, closing and start times, and a Join button.'
  },
  {
    title: 'Win and withdraw',
    text: 'Once results are verified, winnings land in your wallet as cash. Withdraw them to your UPI ID.',
    screen: '/bot/wallet',
    alt: 'Battle Wallet screen: total balance split into cash and bonus, with buttons for Deposit, Withdraw, Transactions, My Deposits and My Withdrawals.'
  }
];

/** Result pipeline shown in the big "verified results" card. */
export const RESULT_FLOW = [
  { title: 'Match ends', text: 'Placement and kills are recorded for every player.', tag: 'Recorded' },
  { title: 'Admin review', text: 'Our team checks results and rule breaks before anything is paid.', tag: 'Verified' },
  { title: 'Winnings credited', text: 'Cash and bonus prizes land in your wallet.', tag: 'Credited' },
  { title: 'Withdraw by UPI', text: 'Request a withdrawal in the bot, sent to your UPI ID.', tag: 'Paid out' }
];

export const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Verified results, fair payouts',
    text: 'No result is paid until our team has checked it. Hacks, teaming and unapproved emulators mean disqualification and a ban.'
  },
  { icon: Wallet, title: 'Cash + bonus wallet', text: 'Entry fees come from your wallet. Bonus credit covers part of the fee in lobbies that allow it.' },
  { icon: Zap, title: 'Fast payouts', text: 'Winnings are credited as soon as results are verified. Withdraw to UPI from the bot.' },
  { icon: BadgeIndianRupee, title: 'Rank + kill prizes', text: 'Earn for where you finish and for every kill. The prize split is shown before you join.' },
  { icon: Gift, title: 'Referral rewards', text: 'Invite a friend and get bonus credit when they make their first deposit.' },
  { icon: Headphones, title: 'Human support', text: 'Room ID or payment stuck? Our team answers on Telegram and email every day.' }
];

export const STATS = [
  { value: 2, suffix: '', label: 'Games live' },
  { value: 3, suffix: '', label: 'Team formats' },
  { value: 13, suffix: '', label: 'Battle maps' },
  { value: 100, suffix: '%', label: 'Refund if cancelled' }
];

export const FAQS = [
  {
    q: 'How do I join a tournament?',
    a: 'Everything happens in our Telegram bot. Start the bot, register, link your in-game ID, add money to your wallet and join any open lobby. The room ID and password are sent to you before the match starts.'
  },
  {
    q: 'Which games can I play?',
    a: 'BGMI and Free Fire are live right now, in Solo, Duo and Squad formats. More titles are on the way. Follow the bot to hear first.'
  },
  {
    q: 'How and when do I receive winnings?',
    a: 'After a match ends, results are verified by our team. Winnings are then credited to your GraxArena wallet and can be withdrawn to your bank or UPI account.'
  },
  {
    q: 'What happens if a match is cancelled?',
    a: 'If we cancel a match for any reason, your full entry fee is refunded to your wallet automatically. See our Refund & Cancellation policy for details.'
  },
  {
    q: 'Is cheating tolerated?',
    a: 'Never. Hacks, mods, emulators (unless the match allows it), teaming and account sharing lead to disqualification, forfeited winnings and a permanent ban.'
  },
  {
    q: 'Who can play?',
    a: 'You must be 18 or older and legally allowed to take part in skill-based gaming competitions where you live.'
  }
];
