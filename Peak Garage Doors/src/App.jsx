// Layout: pieces that appear on every page
import Header from './components/layout/Header/Header.jsx';
import Footer from './components/layout/Footer/Footer.jsx';
import MobileCallBar from './components/layout/MobileCallBar/MobileCallBar.jsx';

// Sections: the blocks of the home page, top to bottom
import Hero from './components/sections/Hero.jsx';
import MilitaryDiscount from './components/sections/MilitaryDiscount.jsx';
import Services from './components/sections/Services.jsx';
import WhyPeak from './components/sections/WhyPeak.jsx';
import Team from './components/sections/Team.jsx';
import HowItWorks from './components/sections/HowItWorks.jsx';
import ServiceArea from './components/sections/ServiceArea.jsx';
import Estimate from './components/sections/Estimate.jsx';

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <MilitaryDiscount />
        <Services />
        <WhyPeak />
        <Team />
        <HowItWorks />
        <ServiceArea />
        <Estimate />
      </main>
      <Footer />
      <MobileCallBar />
    </>
  );
}
