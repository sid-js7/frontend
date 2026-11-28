import { BadgeIndianRupee, Gift, Headphones, ShieldCheck, Wallet, Zap } from 'lucide-react';

/*
 * Landing copy. Lobby numbers below are illustrative samples (labelled
 * "Sample" on the page) until a public matches endpoint exists.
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

/** Hero "live lobby" card (sample). */
export const SAMPLE_STANDINGS = [
  { team: 'Night Wolves', kills: 18, pts: 42 },
  { team: 'Rudra Squad', kills: 15, pts: 37 },
  { team: 'Red Vipers', kills: 11, pts: 31 },
  { team: 'Team Ignite', kills: 9, pts: 26 }
];

/** Sample lobbies; `startsIn` is minutes from page load. */
export const SAMPLE_LOBBIES = [
  { id: 'l1', game: 'BGMI', title: 'Erangel Squad Showdown', mode: 'Squad · TPP', entry: 50, prize: 5000, filled: 82, slots: 100, startsIn: 25 },
  { id: 'l2', game: 'Free Fire', title: 'Bermuda Clash Night', mode: 'Solo · BR', entry: 20, prize: 1500, filled: 41, slots: 48, startsIn: 70 },
  { id: 'l3', game: 'BGMI', title: 'Miramar Duo Rush', mode: 'Duo · FPP', entry: 30, prize: 2500, filled: 30, slots: 50, startsIn: 130 }
];

export const STEPS = [
  { title: 'Start the bot', text: 'Open the GraxArena bot on Telegram and register. No app to install.' },
  { title: 'Link your game ID', text: 'Add your BGMI or Free Fire ID so results match to you automatically.' },
  { title: 'Join a lobby', text: 'Lock a slot. Room ID and password drop in the chat before start.' },
  { title: 'Win & withdraw', text: 'Results are verified, winnings hit your wallet, withdraw by UPI.' }
];

export const CHAT = [
  { me: true, text: '/join Erangel Squad ₹50' },
  { text: 'Slot booked ✅ ₹50 deducted. Room details arrive 10 min before start.' },
  { text: 'Room ID 48291 · Password GG77. Good luck, squad!' },
  { text: 'You placed #1 with 14 kills 🏆', prize: '₹2,500 added to your wallet.' }
];

export const FEATURES = [
  { icon: Wallet, title: 'Secure wallet', text: 'A double-entry ledger tracks every deposit, entry fee and prize to the paisa. Nothing goes missing.' },
  { icon: Zap, title: 'Fast payouts', text: 'Winnings land as soon as results are verified. Withdraw to UPI any time.' },
  { icon: ShieldCheck, title: 'Fair play first', text: 'Hacks, teaming and emulators are banned. Every match is reviewed before payout.' },
  { icon: BadgeIndianRupee, title: 'Kill + rank prizes', text: 'Earn for every finish and every frag. Rules are shown before you join.' },
  { icon: Gift, title: 'Referral rewards', text: 'Invite your squad and earn a bonus on a friend’s first deposit.' },
  { icon: Headphones, title: 'Human support', text: 'Room ID or payment stuck? Our team answers on Telegram and email daily.' }
];

export const STATS = [
  { value: 2, suffix: '', label: 'Games live' },
  { value: 100, suffix: '', label: 'Players per lobby' },
  { value: 13, suffix: '', label: 'Battle maps' },
  { value: 24, suffix: '/7', label: 'Match support' }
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
