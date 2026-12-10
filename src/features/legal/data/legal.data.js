/**
 * Legal copy for GraxArena. This is a starting template written for an
 * Indian skill-gaming tournament platform — have it reviewed by a lawyer
 * before going live, and fill in your registered entity details.
 *
 * Content is plain data rendered as text (never as HTML), so nothing here
 * can inject markup into the page.
 */
import { SITE } from '@/shared/config/site.config';

const N = SITE.name;

export const LEGAL_DOCS = {
  terms: {
    slug: 'terms',
    eyebrow: 'Legal',
    title: 'Terms & Conditions',
    intro: `${N} is a skill-based esports tournament platform where players compete in organised BGMI and Free Fire matches. We are not a gambling, betting or wagering platform. These Terms govern your use of ${N}. By registering or taking part in any tournament, you agree to them.`,
    summary: [
      'Skill-based esports only. No betting, gambling, wagering or games of chance.',
      'Results depend on how you play: your strategy, teamwork, game knowledge and reflexes.',
      'Entry fees are participation fees. Prizes are fixed and announced before you join.',
      'You must be 18 or older and hold only one account.',
      'No KYC documents. Withdrawals go only to a UPI ID in your own name.',
      'Cheating, teaming or account sharing leads to disqualification and bans.'
    ],
    sections: [
      {
        id: 'about',
        h: 'About these Terms',
        p: [
          `These Terms & Conditions ("Terms") form a binding agreement between you and ${SITE.legalEntity} ("${N}", "we", "us", "our"). They apply to our website, our Telegram bot and every related service where tournaments are listed, joined, played or paid out (together, the "Services").`,
          'Our Privacy Policy, Fair Play Policy and Refund & Cancellation Policy are part of these Terms. If you do not agree with these Terms, please do not use the Services.'
        ]
      },
      {
        id: 'skill',
        h: 'A skill-based esports platform',
        callout: `${N} organises competitive esports tournaments. It is not a gambling, betting, lottery or wagering platform.`,
        list: [
          'Every tournament on the Services is a competitive match in a recognised esports title, where the result is decided by the skill of the players: strategy, aim, game knowledge, decision-making, teamwork and reflexes.',
          'We do not offer betting or wagering of any kind. You cannot bet on the result of any match, on another player or team, or on any event, and no money is staked on an uncertain outcome.',
          'We do not offer games of chance, lotteries, casino games, card games, spin-the-wheel, prediction games or fantasy contests.',
          'The entry fee is a participation fee for organising and hosting the tournament, including match management, result verification, prize distribution and support. It is not a bet or a stake.',
          'Prizes are performance-based. The full prize structure (for example by finishing position and kills) is announced before you register and does not depend on chance.',
          'Players compete against other players, never against us. We do not play in, or take a side in, any tournament.'
        ],
        after: [
          'We run the Services in line with the laws of India that apply to online gaming and esports. We may change, limit or stop any feature, tournament format or region where needed to stay compliant with the law.'
        ]
      },
      {
        id: 'eligibility',
        h: 'Eligibility',
        list: [
          'You must be at least 18 years old.',
          'You must be a resident of India and legally allowed to take part in paid esports competitions where you live. It is your responsibility to check the laws of your state. We may block access from any state where taking part is not allowed.',
          'You must own the in-game account (BGMI / Free Fire) you link to your profile and must be allowed to use it under the game publisher’s terms.',
          `Our staff and their immediate family members may not take part in tournaments for prizes, to keep competition fair.`
        ]
      },
      {
        id: 'account',
        h: 'Your account',
        list: [
          `Your ${N} account is created through our Telegram bot and is linked to your Telegram ID. Keep your Telegram account secure and turn on two-step verification.`,
          'You may hold only one account. Duplicate, shared, borrowed or fake accounts will be suspended.',
          'Your details must be accurate and up to date, including your email address, in-game IDs and UPI ID.',
          'You are responsible for all activity on your account. Tell us at once if you think someone else has accessed it.',
          'We do not ask for government identity documents. To protect your account, we may confirm your identity through your Telegram account, a one-time code sent to your verified email or proof that you own the linked in-game account.'
        ]
      },
      {
        id: 'tournaments',
        h: 'Tournaments',
        list: [
          'Each tournament shows its game, map, mode, team format, entry fee, number of slots, prize structure and start time before you register.',
          'Your place is confirmed only after you register and the entry fee is successfully paid from your wallet. Slots are given on a first-come, first-served basis.',
          'Room ID and password are shared only with registered players. You must not share them with anyone else.',
          'You must join the room on time, with the in-game account you registered. Late entry, a no-show or joining with a different account does not qualify for a refund.',
          'You must follow the rules of the specific tournament as shown before you register, as well as the Fair Play Policy.',
          'We may reschedule, change or cancel a tournament because of low registrations, technical problems, game-server issues or other reasons beyond our control. Refunds in these cases follow our Refund & Cancellation Policy.'
        ]
      },
      {
        id: 'fees-prizes',
        h: 'Entry fees & prizes',
        list: [
          'Entry fees are shown in Indian Rupees (INR). Some tournaments are free to enter.',
          'Part of the entry fees collected for a tournament is kept by us as a platform fee for organising and running it. The remaining prize amounts are shown before you register.',
          'Results are decided from the in-game result screen and our review, which may include screenshots, recordings and player reports.',
          'Prizes are credited to your cash balance after the results are verified. Prizes from a match under review may be held until the review is complete.',
          'Where players tie, or a match cannot be completed, prizes are decided by the tournament rules shown before registration.'
        ]
      },
      {
        id: 'wallet',
        h: 'Your wallet',
        list: [
          'Your wallet has a cash balance (deposits and prizes) and a bonus balance (promotional credit such as referral rewards).',
          'You can add money to your cash balance through our payment gateway partners. Minimum, maximum and daily deposit limits are shown in the bot.',
          'Your wallet balance can be used only for entering tournaments on the Services. It is not a bank account, does not earn interest and cannot be transferred to another user.',
          'When you enter a paid tournament, part of the fee may be paid from your bonus balance, up to the limit shown for that tournament. The rest is paid from your cash balance.',
          'If an amount is credited to your wallet by mistake, we may correct it.'
        ]
      },
      {
        id: 'withdrawals',
        h: 'Withdrawals',
        callout: 'Your wallet is for playing tournaments. Do not deposit money and withdraw it straight back without playing. Join tournaments first, then request a withdrawal of your winnings. Withdrawals made without playing may be rejected.',
        list: [
          'You can withdraw your cash balance to a UPI ID in your own name. We pay out only by UPI and only to the UPI ID saved on your account.',
          'Minimum, maximum and daily withdrawal limits are shown in the bot. You can have one open withdrawal request at a time.',
          'To protect your money, changing your UPI ID requires a one-time code sent to your verified email, and a new UPI ID cannot be used for withdrawals for 24 hours.',
          'Withdrawals are reviewed before they are paid. If you have not played any tournament since your last deposit, your withdrawal may be rejected and the amount returned to your cash balance. First withdrawals and new accounts may take longer to review.',
          'Bonus balance cannot be withdrawn.',
          'You are responsible for giving a correct UPI ID. We are not responsible for payouts sent to a UPI ID you entered incorrectly.',
          'We may hold or refuse a withdrawal if we reasonably suspect fraud, cheating, money laundering, multiple accounts or a breach of these Terms, while we investigate.'
        ]
      },
      {
        id: 'bonus',
        h: 'Bonuses & referrals',
        list: [
          'Referral rewards and other bonuses are promotional, are credited to your bonus balance and are subject to the conditions shown when they are offered, including any expiry.',
          'A referral is rewarded only when the referred person is a new, genuine player who meets the qualifying conditions.',
          'Self-referrals, fake accounts and any other abuse of bonuses or referrals will lead to the bonus being removed and may lead to suspension.',
          'We may change or end any bonus or referral programme at any time. Bonuses already credited stay usable under the conditions they were given with.'
        ]
      },
      {
        id: 'conduct',
        h: 'Fair play & prohibited conduct',
        p: ['Every player must follow our Fair Play Policy. In addition, you must not:'],
        list: [
          'Use hacks, mods, scripts, emulators where not allowed, or any tool that gives an unfair advantage.',
          'Team up with opponents, fix matches or deliberately lose.',
          'Let someone else play on your account, play on someone else’s account, or buy, sell or rent accounts.',
          'Use the Services for money laundering, fraud, chargebacks or any unlawful purpose, or use payment methods that are not yours.',
          'Harass, threaten or abuse other players or our staff, or impersonate anyone, including our staff.',
          'Interfere with or attack the Services, use bots or automated tools, or try to access data or accounts that are not yours.'
        ]
      },
      {
        id: 'suspension',
        h: 'Suspension & account closure',
        list: [
          'If you breach these Terms or the Fair Play Policy, we may disqualify you, remove prizes and bonuses gained through the breach, and suspend or permanently ban your account and any linked accounts.',
          'Where possible, we will tell you the reason. You can ask us to review the decision by contacting support.',
          'You can close your account at any time by contacting support. Your remaining cash balance, after any amounts due to us or forfeited under these Terms, will be paid to your verified UPI ID, subject to applicable law.',
          'If you want a break from playing, you can ask us to suspend your account for a period of your choice.'
        ]
      },
      {
        id: 'disputes',
        h: 'Results & disputes',
        list: [
          'If you believe a result is wrong, contact support within 24 hours of the match ending, with your player ID, the match name and evidence such as screenshots or recordings.',
          'We will review every dispute fairly and reply within a reasonable time. Prizes for the match may be held while the dispute is reviewed.',
          'Our decision after review is final for that tournament, without affecting any rights you have under the law.'
        ]
      },
      {
        id: 'ip',
        h: 'Intellectual property',
        p: [
          `The ${N} name, logo, website, bot and content belong to us. You may not copy or use them without our written permission.`,
          `BGMI, Free Fire and their related names, logos and content belong to their respective publishers. ${N} is an independent tournament organiser and is not sponsored, endorsed or run by any game publisher.`
        ]
      },
      {
        id: 'third-party',
        h: 'Third-party services',
        p: [
          'The Services depend on third parties such as Telegram, game publishers and their servers, payment gateways, banks and UPI networks. We are not responsible for their outages, errors or decisions, but we will help you where we reasonably can.'
        ]
      },
      {
        id: 'liability',
        h: 'Disclaimers & limitation of liability',
        list: [
          'The Services are provided “as is” and “as available”. We do not promise that they will always be uninterrupted or error-free.',
          'We are not responsible for losses caused by game-server problems, your network, your device or anything outside our reasonable control. Where a match cannot be completed because of a problem on our side, entry fees are refunded as described in our Refund & Cancellation Policy.',
          'To the extent the law allows, our total liability to you for any claim is limited to the entry fee you paid for the tournament concerned, or the amount involved in the disputed transaction.',
          'Nothing in these Terms limits any liability that cannot be limited under Indian law.'
        ]
      },
      {
        id: 'indemnity',
        h: 'Indemnity',
        p: [
          `You agree to compensate ${N} for losses, claims and costs that arise because you breached these Terms, broke the law or violated the rights of another person while using the Services.`
        ]
      },
      {
        id: 'changes',
        h: 'Changes to these Terms',
        p: [
          'We may update these Terms from time to time, for example when we add features or tournament formats, or when the law changes. The version published on this page is always the one in force.',
          'If a change significantly affects your rights, we will tell you through our Telegram bot or by email before it takes effect. If you keep using the Services after an update, you accept the updated Terms.'
        ]
      },
      {
        id: 'law',
        h: 'Governing law',
        p: [
          'These Terms are governed by the laws of India. Before going to court, please contact us so we can try to resolve the issue together. Courts at the location of our registered office have exclusive jurisdiction.'
        ]
      }
    ]
  },

  privacy: {
    slug: 'privacy-policy',
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    summary: [
      'No KYC documents. We never ask for Aadhaar, PAN, passport, voter ID or selfies.',
      'We collect only your Telegram details, email, in-game IDs and a UPI ID for withdrawals.',
      'Payments are handled by RBI-regulated payment gateways. We never see or store your card number, UPI PIN or bank passwords.',
      'No advertising trackers or analytics cookies. We never sell or rent your data.',
      'You can view, correct or delete your data at any time by writing to us.'
    ],
    sections: [
      {
        id: 'scope',
        h: 'Who we are & scope',
        p: [
          `This Privacy Policy applies to ${SITE.legalEntity} ("${N}", "we", "us", "our") and covers our website, our Telegram bot and every related service where tournaments are listed, joined, played or paid out (together, the "Services").`,
          `For the purposes of the Digital Personal Data Protection Act, 2023 ("DPDP Act") and the Information Technology Act, 2000, ${N} is the Data Fiduciary for the personal data described here. By using the Services you agree to the collection and use of your data as described in this policy.`
        ]
      },
      {
        id: 'collect',
        h: 'Data we collect',
        p: ['We follow a data-minimisation principle: if we do not need something to run the Services, we do not ask for it.'],
        table: {
          head: ['Data', 'When we collect it', 'Why we need it'],
          rows: [
            ['Telegram user ID, username, first and last name', 'When you start our Telegram bot', 'To create your account and sign you in. Your Telegram ID is your account identity.'],
            ['Email address', 'When you add or change it in your profile', 'To verify your account, send one-time codes (for example to confirm a UPI change) and reply to support requests.'],
            ['In-game IDs and in-game names (BGMI / Free Fire)', 'When you link a game profile', 'To register you in tournaments, match you with the in-game result screen and settle results.'],
            ['UPI ID', 'When you add or change it for withdrawals', 'To send your withdrawals. This is the only payout detail we hold.'],
            ['Payment records', 'When you add money to your wallet', 'Amount, status, payment method type (such as UPI or card) and the transaction reference from the payment gateway, to credit your wallet and resolve payment issues.'],
            ['Withdrawal records', 'When you request a withdrawal', 'Amount, UPI ID used, status and the bank reference number (UTR), to prove the payout was made.'],
            ['Gameplay and wallet history', 'As you use the Services', 'Tournaments joined, results, kills, ranks, winnings, referrals and wallet transactions, to run leaderboards, rewards and your account statement.'],
            ['Security data', 'When you use the Services', 'IP address, browser / device type and timestamps of sensitive actions, to prevent fraud, multiple accounts and unauthorised access.']
          ]
        },
        after: [
          'When we send a UPI payout, your bank or UPI app may show us the name linked to that UPI ID. We use it only to confirm the payout is going to the right person and do not store it separately.',
          'If you contact support, we also receive whatever you choose to share in that message, such as screenshots of a match.'
        ]
      },
      {
        id: 'not-collect',
        h: 'Data we do not collect',
        callout: 'We do not run KYC checks and will never ask you to upload identity documents.',
        list: [
          'Government identity documents or numbers: Aadhaar, PAN, passport, voter ID, driving licence or similar.',
          'Selfies, photos of you, or any biometric data.',
          'Your phone number, home address or date of birth.',
          'Bank account numbers, IFSC codes, debit / credit card numbers, CVV, UPI PIN, OTPs or net-banking passwords.',
          'Your phone contacts, location, photo gallery or any other data from your device.',
          'Your Telegram messages or chats outside your conversation with our bot.'
        ],
        after: [
          `Anyone asking you for these details while claiming to be ${N} is not us. Never share an OTP or UPI PIN with anyone. Report such messages to ${SITE.supportEmail}.`
        ]
      },
      {
        id: 'use',
        h: 'How we use your data',
        p: ['We use your data only for the purposes below, which are needed to provide the Services you ask for or to meet our legal obligations:'],
        list: [
          'Creating, securing and managing your account and wallet.',
          'Registering you for tournaments and sharing room ID and password with registered players only.',
          'Verifying results, publishing leaderboards and crediting prizes and referral rewards.',
          'Processing deposits, withdrawals and refunds.',
          'Detecting and preventing fraud, cheating, multiple accounts and abuse of bonuses.',
          'Sending service messages such as match reminders, result updates, one-time codes and support replies through Telegram or email.',
          'Keeping financial records and meeting legal, tax and regulatory requirements.'
        ],
        after: ['We do not use your data for advertising, we do not build marketing profiles, and we do not make decisions about you that are based solely on automated processing without the possibility of human review.']
      },
      {
        id: 'public',
        h: 'What other players can see',
        list: [
          'Leaderboards and match results may show your display name or Telegram username, in-game name, kills, rank and prize won.',
          'Your Telegram ID, email address, UPI ID, wallet balance and transaction history are never shown to other players.'
        ]
      },
      {
        id: 'share',
        h: 'Who we share it with',
        p: ['We do not sell, rent or trade your personal data. We share it only with the following, and only as much as each one needs:'],
        list: [
          'Our payment gateway partners, to process deposits. They collect your card, UPI or bank details directly on their own secure pages, under their own privacy policies and RBI rules.',
          'Banks and UPI networks, to send withdrawals to the UPI ID you provide.',
          'Telegram, which delivers our bot messages to you under its own privacy policy.',
          'Infrastructure providers that host our servers, databases, file storage and email delivery, under contracts that require them to keep your data confidential and secure.',
          'Government, law-enforcement or tax authorities, when we are required to by law, court order or a valid legal request.',
          'A successor entity, if our business is merged or acquired, which will be bound by this policy.'
        ]
      },
      {
        id: 'cookies',
        h: 'Cookies & local storage',
        list: [
          'Essential cookies keep signed-in sessions on our website secure. They cannot be turned off without breaking sign-in.',
          'Your browser stores your light / dark theme choice locally. It never leaves your device.',
          'We do not use advertising cookies, cross-site trackers or third-party analytics.'
        ]
      },
      {
        id: 'security',
        h: 'How we protect it',
        list: [
          'All traffic is encrypted in transit with HTTPS / TLS.',
          'Passwords, session tokens and reset codes are stored only as one-way hashes.',
          'Access to personal data is limited to authorised staff who need it for their role, and sensitive actions are recorded in audit logs.',
          'Changing your UPI ID requires a one-time code sent to your verified email, which helps protect your payouts.',
          'We regularly review our systems and fix vulnerabilities.'
        ],
        after: [
          'No system is completely secure. Please protect your Telegram account with two-step verification and keep your email account secure. If we become aware of a personal data breach that affects you, we will inform you and the Data Protection Board of India as required by law.'
        ]
      },
      {
        id: 'children',
        h: 'Age restriction',
        p: [
          `${N} is only for people aged 18 and above. We do not knowingly collect data from anyone under 18. If we learn that an account belongs to a minor, we will close it and delete its data, apart from records we must keep by law. If you believe a minor is using ${N}, please let us know.`
        ]
      },
      {
        id: 'changes',
        h: 'Changes to this policy',
        p: [
          'We may update this Privacy Policy from time to time, for example when we add features, work with new service providers or payment gateways, or when the law changes. The version published on this page is always the one in force.',
          'If a change significantly affects how we collect or use your personal data, we will tell you through our Telegram bot or by email before it takes effect. If you keep using the Services after an update, you accept the updated policy.'
        ]
      }
    ]
  },

  fairPlay: {
    slug: 'fair-play-policy',
    eyebrow: 'Integrity',
    title: 'Fair Play Policy',
    intro: `${N} is a skill-based esports platform. Every match must be won fairly. This policy explains what is not allowed and what happens to players who break the rules.`,
    summary: [
      'Read the rules of each match before you join.',
      'Hacking or cheating means a permanent ban.',
      'Cheaters get no refund and no prize.'
    ],
    sections: [
      {
        id: 'match-rules',
        h: 'Read the match rules before you join',
        callout: 'Every match can have its own rules. Read them before you join. By joining, you agree to follow them.',
        p: [
          'Each match shows its game, map, mode, team format, allowed devices and any special rules. Not knowing a match’s rules is not a valid reason for breaking them, and it does not qualify for a refund.'
        ]
      },
      {
        id: 'prohibited',
        h: 'What is not allowed',
        list: [
          'Hacks, aimbots, wallhacks, ESP, speed hacks, modded or cracked game files, or any third-party cheating tool.',
          'Emulators, keyboards, mice or controllers in matches that do not allow them.',
          'Teaming up with opponents, fixing matches or deliberately losing.',
          'Playing on someone else’s account, or letting someone else play on yours.',
          'Sharing the room ID or password with anyone who is not registered.',
          'Using bugs or glitches, or disconnecting on purpose to change a result.',
          'Holding more than one account, including to abuse referral bonuses.'
        ]
      },
      {
        id: 'penalties',
        h: 'Penalties for hacking & cheating',
        callout: 'Hacking or cheating leads to a permanent ban. No warnings, no refunds, no rewards.',
        list: [
          'Permanent ban of your account and any accounts linked to you.',
          'Disqualification from the match.',
          'No refund of the entry fee.',
          'No prize, reward or ranking for that match. Prizes already won through cheating are taken back.',
          'All bonuses and referral rewards on the account are removed.'
        ],
        after: [
          'Other breaks of the match rules can lead to disqualification without a refund, removal of prizes, or a temporary or permanent ban, depending on how serious they are. Our decision after review is final.'
        ]
      },
      {
        id: 'monitoring',
        h: 'How we check',
        p: [
          'We review results before prizes are released, using result screens, player reports and, where needed, gameplay recordings. Prizes may be held while we investigate.'
        ]
      },
      {
        id: 'report',
        h: 'Report a cheater',
        p: [
          `Report it through our Telegram bot or email ${SITE.supportEmail} with the match name, the player’s ID and any screenshots or recordings. All reports are confidential.`
        ]
      }
    ]
  },

  refund: {
    slug: 'refund-policy',
    eyebrow: 'Payments',
    title: 'Refund & Cancellation Policy',
    intro: `${N} organises and manages every match on the platform. This policy explains when we may cancel a match and when entry fees are refunded.`,
    summary: [
      'We may cancel or reschedule any match at any time.',
      'If we cancel a match, your full entry fee goes back to your wallet.',
      'Once you join a match, the entry fee is not refundable.',
      'Need a refund? Contact us at least 30 minutes before registration closes, with a valid reason.'
    ],
    sections: [
      {
        id: 'our-right',
        h: 'Our right to cancel',
        p: [
          `${N} manages every match. We may cancel, postpone or reschedule any match at any time, before or after registration opens, for reasons such as:`
        ],
        list: [
          'Not enough players registering.',
          'Technical problems, or issues with the game servers or our Services.',
          'Suspected cheating, fraud or a breach of the match rules.',
          'Events beyond our control, such as outages, natural events or legal requirements.'
        ],
        after: ['Our decision to cancel or reschedule a match is final.']
      },
      {
        id: 'cancelled-by-us',
        h: 'Matches cancelled by us',
        list: [
          'Your full entry fee is refunded to your wallet automatically. You do not need to ask.',
          'The amount goes back to the balance it was paid from: the cash part to your cash balance and the bonus part to your bonus balance.',
          'We will tell you through our Telegram bot when the refund is made.',
          'If a match is rescheduled and you cannot play at the new time, contact us before registration closes for the new time and we will refund your entry fee.'
        ]
      },
      {
        id: 'after-join',
        h: 'No refunds after you join',
        callout: 'Once you join a match, the entry fee is not refundable.',
        p: ['This includes, but is not limited to:'],
        list: [
          'Joining late, not joining the room, or not turning up.',
          'Problems with your internet, device or game app, or being disconnected.',
          'Joining with the wrong in-game ID or account.',
          'Changing your mind after joining.',
          'Being disqualified or banned under our Fair Play Policy.'
        ],
        after: ['Please read the match details and rules carefully before you join.']
      },
      {
        id: 'request',
        h: 'Asking for a refund before the match',
        p: [
          'If you joined a match and have a genuine reason you cannot play, you may ask for a refund. Your request must reach us at least 30 minutes before registration closes for that match. Requests received after that will not be accepted.'
        ],
        list: [
          'Contact us through our Telegram bot or by email with your player ID, the match name or match ID, and the reason.',
          'Valid reasons include joining the wrong match by mistake, being charged twice for the same match, or a genuine emergency.',
          'We review each request and decide at our discretion. If it is approved, the entry fee is refunded to your wallet and your slot is released.'
        ]
      },
      {
        id: 'after-play',
        h: 'Matches cancelled after play',
        p: [
          'If we have to cancel a match after it has been played, for example because of a game-server failure or widespread cheating, the entry fee is refunded to players who were not at fault. Players disqualified for cheating receive no refund and no prize.'
        ]
      },
      {
        id: 'deposits',
        h: 'Deposits & withdrawals',
        list: [
          'Money added to your wallet is meant for joining tournaments and is not refunded to your bank account. Play tournaments first and then withdraw your winnings. A withdrawal made without playing any tournament since your last deposit may be rejected.',
          'If money was debited from your account but not added to your wallet, it is usually reversed automatically by your bank or the payment gateway within 5–7 working days. If it is not, contact us with the transaction reference.',
          'If a withdrawal is cancelled or rejected, the amount is returned to your cash balance.'
        ]
      },
      {
        id: 'timeline',
        h: 'Refund timelines',
        list: [
          'Matches cancelled by us: usually instant, and within 24 hours at most.',
          'Approved refund requests: within 24 hours of approval.',
          'Failed payments reversed by your bank or the payment gateway: 5–7 working days.'
        ]
      }
    ]
  }
};
