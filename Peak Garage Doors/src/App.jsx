// Layout: pieces that appear on every page
import Header from './components/layout/Header/Header.jsx';
import Footer from './components/layout/Footer/Footer.jsx';
import MobileCallBar from './components/layout/MobileCallBar/MobileCallBar.jsx';

// Sections: the blocks of the home page, top to bottom
import Hero from './components/sections/Hero/Hero.jsx';
import MilitaryDiscount from './components/sections/MilitaryDiscount/MilitaryDiscount.jsx';
import Services from './components/sections/Services/Services.jsx';
import Gallery from './components/sections/Gallery/Gallery.jsx';
import WhyPeak from './components/sections/WhyPeak/WhyPeak.jsx';
import Team from './components/sections/Team/Team.jsx';
import HowItWorks from './components/sections/HowItWorks/HowItWorks.jsx';
import ServiceArea from './components/sections/ServiceArea/ServiceArea.jsx';
import Estimate from './components/sections/Estimate/Estimate.jsx';

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <MilitaryDiscount />
        <Services />
        <Gallery />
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
