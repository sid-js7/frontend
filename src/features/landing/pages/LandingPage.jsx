import { PAGES } from '@/shared/config/seo.config';
import { usePageMeta } from '@/shared/hooks/usePageMeta';

import CallToAction from '../components/CallToAction';
import Faq from '../components/Faq';
import Features from '../components/Features';
import Games from '../components/Games';
import Hero from '../components/Hero';
import HowItWorks from '../components/HowItWorks';
import Lobbies from '../components/Lobbies';

export default function LandingPage() {
  usePageMeta(PAGES.home);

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
