import { CheckCircle2, Clock4, Link2Off, MailCheck, ShieldAlert, WifiOff } from 'lucide-react';

import { STATUS } from '../utils/verification.util';

/** Copy + visuals for every page state. `tone` drives colours. */
export const STATUS_CONTENT = {
  [STATUS.SUCCESS]: {
    icon: CheckCircle2,
    tone: 'success',
    eyebrow: 'Verified',
    title: 'Email verified!',
    text: 'Your email is now linked to your GraxArena account. We have sent a confirmation to your Telegram — head back to the bot to keep playing.'
  },
  [STATUS.ALREADY_VERIFIED]: {
    icon: MailCheck,
    tone: 'success',
    eyebrow: 'All set',
    title: 'Already verified',
    text: 'This email has already been verified. Nothing else to do — you can go back to the bot.'
  },
  [STATUS.EXPIRED]: {
    icon: Clock4,
    tone: 'warn',
    eyebrow: 'Link expired',
    title: 'This link has expired',
    text: 'Verification links are valid for a few minutes and work only once. Request a new link from the Telegram bot and open it right away.'
  },
  [STATUS.INVALID_LINK]: {
    icon: Link2Off,
    tone: 'warn',
    eyebrow: 'Invalid link',
    title: 'This link is not valid',
    text: 'The verification link is incomplete or broken. Open the latest email from GraxArena, or request a new link from the Telegram bot.'
  },
  [STATUS.RATE_LIMITED]: {
    icon: ShieldAlert,
    tone: 'warn',
    eyebrow: 'Slow down',
    title: 'Too many attempts',
    text: 'Please wait a little while before trying again.'
  },
  [STATUS.NETWORK]: {
    icon: WifiOff,
    tone: 'error',
    eyebrow: 'Connection problem',
    title: "Couldn't reach GraxArena",
    text: 'Check your internet connection and try again. Your link is still valid if it has not expired.'
  },
  [STATUS.ERROR]: {
    icon: ShieldAlert,
    tone: 'error',
    eyebrow: 'Something went wrong',
    title: 'Verification failed',
    text: 'An unexpected error happened on our side. Please try again in a moment, or contact support if it keeps happening.'
  }
};
