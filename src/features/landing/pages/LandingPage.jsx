import { useEffect } from 'react';

import { SITE } from '@/shared/config/site.config';

import CallToAction from '../components/CallToAction';
import Faq from '../components/Faq';
import Features from '../components/Features';
import Games from '../components/Games';
import Hero from '../components/Hero';
import HowItWorks from '../components/HowItWorks';
import Lobbies from '../components/Lobbies';

export default function LandingPage() {
  useEffect(() => {
    document.title = `${SITE.name} — Esports Tournaments for BGMI & Free Fire`;
  }, []);

  return (
    <>
      <Hero />
      <Games />
      <Lobbies />
      <HowItWorks />
      <Features />
      <Faq />
      <CallToAction />
    </>
  );
}
