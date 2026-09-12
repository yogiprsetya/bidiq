import { LandingHero } from '~/components/common/landing-hero';
import { LandingSteps } from '~/components/common/landing-steps';
import { LandingPricing } from '~/components/common/landing-pricing';
import { LandingCta } from '~/components/common/landing-cta';
import { LandingNavbar } from '~/components/common/landing-navbar';

const Home = () => {
  return (
    <main className="bg-background flex flex-col">
      <LandingNavbar />

      <LandingHero />
      <LandingSteps />
      <LandingPricing />
      <LandingCta />
    </main>
  );
};

export default Home;
