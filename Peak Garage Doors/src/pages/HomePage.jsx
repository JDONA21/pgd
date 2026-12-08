// Home page: the sections, top to bottom
import Hero from '../components/sections/Hero/Hero.jsx';
import MilitaryDiscount from '../components/sections/MilitaryDiscount/MilitaryDiscount.jsx';
import Services from '../components/sections/Services/Services.jsx';
import WorkPreview from '../components/sections/Gallery/WorkPreview.jsx';
import DesignYourDoor from '../components/sections/DesignYourDoor/DesignYourDoor.jsx';
import WhyPeak from '../components/sections/WhyPeak/WhyPeak.jsx';
import Team from '../components/sections/Team/Team.jsx';
import HowItWorks from '../components/sections/HowItWorks/HowItWorks.jsx';
import Reviews from '../components/sections/Reviews/Reviews.jsx';
import ServiceArea from '../components/sections/ServiceArea/ServiceArea.jsx';
import Estimate from '../components/sections/Estimate/Estimate.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <MilitaryDiscount />
      <Services />
      <WorkPreview />
      <DesignYourDoor />
      <WhyPeak />
      <Team />
      <HowItWorks />
      <Reviews />
      <ServiceArea />
      <Estimate />
    </>
  );
}
