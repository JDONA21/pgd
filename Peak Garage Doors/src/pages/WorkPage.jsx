import { useEffect } from 'react';
import Gallery from '../components/sections/Gallery/Gallery.jsx';

// Our Work page (/our-work): the full photo gallery
export default function WorkPage() {
  useEffect(() => {
    const homeTitle = document.title;
    document.title = 'Our Work | Peak Garage Doors';
    return () => {
      document.title = homeTitle;
    };
  }, []);

  return <Gallery />;
}
