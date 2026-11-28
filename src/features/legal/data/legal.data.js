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
    intro: `These Terms govern your use of ${N}, including our Telegram bot, website and related services. By registering or taking part in any tournament, you agree to these Terms.`,
    sections: [
      {
        id: 'eligibility',
        h: 'Eligibility',
        list: [
          'You must be at least 18 years old.',
          'You must be a resident of India and legally permitted to take part in skill-based gaming competitions in your state.',
          'You may hold only one account. Duplicate, shared or fake accounts will be suspended.',
          'You must own the in-game account (BGMI / Free Fire) you link to ' + N + '.'
        ]
      },
      {
        id: 'account',
        h: 'Your account',
        p: [
          `Your ${N} account is created through our Telegram bot and linked to your Telegram ID. You are responsible for keeping your Telegram account secure and for all activity on your ${N} account.`,
          'You must give accurate details, including your in-game ID. We may ask you to verify your identity (KYC) before processing withdrawals.'
        ]
      },
      {
        id: 'tournaments',
        h: 'Tournaments',
        list: [
          'Each tournament lists its game, map, mode, team format, entry fee, slots, prize structure and start time before you join.',
          'Room ID and password are shared only with registered players and must not be shared with anyone else.',
          'You must join the room on time. Late entry or no-show does not qualify for a refund.',
          'Results are decided from the in-game result screen and our review. Our decision on results is final, subject to the dispute process below.'
        ]
      },
      {
        id: 'wallet',
        h: 'Wallet, deposits & withdrawals',
        list: [
          'Deposits are processed through our authorised payment partner. Deposit limits apply and are shown in the bot.',
          'Bonus balance (for example, referral rewards) can be used for entry fees but may not be withdrawable.',
          'Withdrawals are made only to a bank or UPI account in your own name after any required verification.',
          'Applicable taxes (including TDS on net winnings under Indian law) will be deducted as required.'
        ]
      },
      {
        id: 'conduct',
        h: 'Fair play & conduct',
        p: [
          'All players must follow our Fair Play Policy. Cheating, teaming, abusive behaviour or exploiting bugs may lead to disqualification, forfeiture of winnings and permanent bans.'
        ]
      },
      {
        id: 'disputes',
        h: 'Disputes',
        p: [
          'If you believe a result is wrong, contact support within 24 hours of the match with your player ID and evidence (screenshots or recordings). We will review and respond within a reasonable time.'
        ]
      },
      {
        id: 'liability',
        h: 'Limitation of liability',
        p: [
          `${N} is not responsible for losses caused by game server issues, network failures, device problems or actions of the game publisher. Where a match cannot be completed for reasons on our side, entry fees are refunded as described in our Refund & Cancellation Policy.`,
          `BGMI and Free Fire are owned by their respective publishers. ${N} is an independent organiser and is not affiliated with or endorsed by them.`
        ]
      },
      {
        id: 'changes',
        h: 'Changes & termination',
        p: [
          'We may update these Terms from time to time. Continued use after an update means you accept the new Terms. We may suspend or close accounts that breach these Terms.'
        ]
      },
      {
        id: 'law',
        h: 'Governing law',
        p: ['These Terms are governed by the laws of India. Courts at our registered office location have exclusive jurisdiction.']
      }
    ]
  },

  privacy: {
    slug: 'privacy-policy',
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    intro: `${N} respects your privacy. This policy explains what we collect, why, and the choices you have, in line with the Digital Personal Data Protection Act, 2023.`,
    sections: [
      {
        id: 'collect',
        h: 'Information we collect',
        list: [
          'Telegram details: Telegram user ID, username and display name.',
          'Profile details you give us: phone number, email address and in-game IDs / names.',
          'Payment details: transaction references and status from our payment partner. We never store your card, UPI PIN or net-banking passwords.',
          'Gameplay data: tournaments joined, results, kills, ranks and winnings.',
          'Technical data: logs, IP address and device information used for security and fraud prevention.'
        ]
      },
      {
        id: 'use',
        h: 'How we use it',
        list: [
          'To create and manage your account and wallet.',
          'To run tournaments, share room details and verify results.',
          'To process deposits, withdrawals, refunds and referral rewards.',
          'To detect fraud, cheating and multiple accounts.',
          'To send match updates and support replies through Telegram, SMS or email.',
          'To meet legal, tax and regulatory requirements.'
        ]
      },
      {
        id: 'share',
        h: 'Sharing',
        p: [
          'We do not sell your personal data. We share it only with service providers that help us operate (payment gateway, messaging and hosting providers), and with authorities when required by law.'
        ]
      },
      {
        id: 'security',
        h: 'Security',
        p: [
          'We use encryption in transit, hashed credentials, access controls, audit logs and regular reviews to protect your data. No system is perfectly secure, so please keep your Telegram account protected with two-step verification.'
        ]
      },
      {
        id: 'retention',
        h: 'Retention',
        p: [
          'We keep your data for as long as your account is active and afterwards only as long as needed for legal, tax, dispute and fraud-prevention purposes.'
        ]
      },
      {
        id: 'rights',
        h: 'Your rights',
        list: [
          'Access the personal data we hold about you.',
          'Correct inaccurate or incomplete data.',
          'Ask us to delete your account and data (subject to legal retention).',
          'Withdraw consent for optional communications.',
          'Raise a grievance with our Grievance Officer.'
        ]
      },
      {
        id: 'contact',
        h: 'Grievance Officer',
        p: [`For privacy questions or requests, email ${SITE.supportEmail} with the subject "Privacy Request". We aim to respond within 7 working days.`]
      }
    ]
  },

  fairPlay: {
    slug: 'fair-play-policy',
    eyebrow: 'Integrity',
    title: 'Fair Play Policy',
    intro: `Every ${N} lobby is built on skill. This policy explains what is not allowed and what happens if someone breaks the rules.`,
    sections: [
      {
        id: 'prohibited',
        h: 'Strictly prohibited',
        list: [
          'Hacks, aimbots, wallhacks, ESP, modded APKs or any third-party cheating tools.',
          'Emulators, keyboards or controllers in mobile-only tournaments.',
          'Teaming, collusion, or helping players outside your registered team.',
          'Playing on someone else\'s account, or letting someone play on yours.',
          'Sharing the room ID / password with unregistered players.',
          'Stream sniping, exploiting bugs or glitches, and intentional disconnects to manipulate results.',
          'Creating multiple accounts, including to abuse referral bonuses.'
        ]
      },
      {
        id: 'monitoring',
        h: 'How we monitor',
        p: [
          'Results are reviewed before prizes are released. We check result screens, kill feeds and player reports, and may ask for gameplay recordings or a screen-share. Suspicious accounts may have winnings held while we investigate.'
        ]
      },
      {
        id: 'penalties',
        h: 'Penalties',
        list: [
          'Warning or disqualification from the match.',
          'Forfeiture of winnings and bonuses from the affected matches.',
          'Temporary suspension of the account.',
          'Permanent ban of the account and linked accounts, with remaining balance handled as per the Terms.'
        ]
      },
      {
        id: 'report',
        h: 'Report a cheater',
        p: [`Seen something wrong? Report it through the Telegram bot or email ${SITE.supportEmail} with the match name, player ID and evidence. Reports are confidential.`]
      }
    ]
  },

  refund: {
    slug: 'refund-policy',
    eyebrow: 'Payments',
    title: 'Refund & Cancellation Policy',
    intro: `This policy explains when entry fees and deposits are refunded on ${N}.`,
    sections: [
      {
        id: 'cancelled-by-us',
        h: 'Matches cancelled by us',
        p: [
          'If we cancel a tournament — for example because minimum slots were not filled, or due to technical or game-server issues — the full entry fee is refunded to your wallet automatically.'
        ]
      },
      {
        id: 'cancel-by-you',
        h: 'Leaving a tournament',
        list: [
          'You may leave a tournament and get your entry fee back before registration closes, where the bot shows this option.',
          'After room details are shared, entry fees are not refundable.',
          'No refund is given for late joining, no-shows, disconnections on your side or disqualification under the Fair Play Policy.'
        ]
      },
      {
        id: 'deposits',
        h: 'Deposits',
        list: [
          'Wallet deposits are not refundable once credited, but the cash balance can be withdrawn as per our Terms.',
          'If money is debited from your account but not credited to your wallet, it is usually auto-reversed by the bank or payment partner within 5–7 working days. Contact support with the transaction reference if it is not.'
        ]
      },
      {
        id: 'timeline',
        h: 'Refund timelines',
        list: [
          'Wallet refunds for cancelled matches: usually instant, and within 24 hours at most.',
          'Refunds to the original payment method (where applicable): 5–7 working days.'
        ]
      },
      {
        id: 'contact',
        h: 'Need help?',
        p: [`Email ${SITE.supportEmail} or message the Telegram bot with your player ID and transaction reference.`]
      }
    ]
  }
};
