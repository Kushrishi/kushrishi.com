import { GuideLinks } from "@/components/GuideLinks";
import mobileCoast from "@/data/coast-mobile.json";
import { Header, Footer } from "@/components/SiteChrome";
import { ViewMeter } from "@/components/atlas/ViewMeter";
import { RangeOpening } from "@/components/RangeOpening";
import { OpticsOpening } from "@/components/OpticsOpening";
import { CodeAcquisition } from "@/components/CodeAcquisition";
import { FieldAtlas } from "@/components/FieldAtlas";
import { SignalBench } from "@/components/SignalBench";
import { PersonalChapter } from "@/components/PersonalChapter";
import { HarborArchive } from "@/components/HarborArchive";
import { AlignmentInstrument } from "@/components/AlignmentInstrument";
import "@/components/atlas/harbor-services.css";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({
        "@context": "https://schema.org", "@type": "Person", name: "Kush Rishi",
        url: "https://kushrishi.com", jobTitle: "GNSS Analyst",
        worksFor: {"@type": "Organization", name: "Xona Space Systems"},
        alumniOf: {"@type": "CollegeOrUniversity", name: "University of Calgary"},
        sameAs: ["https://github.com/Kushrishi", "https://www.linkedin.com/in/kushrishi/"]
      })}} />
      <Header />
      <main id="main">
        <RangeOpening>
          <picture>
            <source media="(max-width: 600px)" type="image/avif"
              srcSet={`${mobileCoast} 390w, /range/coast-740.avif 740w`} sizes="100vw" />
            <img src="/range/relief-1200.webp" srcSet="/range/relief-420.webp 420w, /range/relief-660.webp 660w, /range/relief-1200.webp 1200w"
              sizes="100vw" width="1200" height="730" fetchPriority="high" decoding="async"
              alt="Shaded relief of a synthetic coastline." />
          </picture>
        </RangeOpening>
        <div className="ob-container"><GuideLinks anchors={["positioning.overview", "positioning.offset", "positioning.methods"]} label="Explore coastal positioning with Ask Kush" /></div>
        <FieldAtlas />
        <section className="instrument-room" aria-label="Experiments">
          <SignalBench />
          <CodeAcquisition />
          <OpticsOpening />
          <AlignmentInstrument />
          <HarborArchive />
        </section>
        <PersonalChapter />
      </main>
      <div className="ob-container meter-line">
        <ViewMeter />
      </div>
      <Footer />
    </>
  );
}
