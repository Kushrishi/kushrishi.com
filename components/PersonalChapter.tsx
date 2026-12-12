import { GuideLinks } from "./GuideLinks";
import Image from "next/image";
import Link from "next/link";
import biography from "@/data/biography.json";
import styles from "./PersonalChapter.module.css";

export function PersonalChapter() {
  return (
    <section id="about" aria-labelledby="about-title" className={styles.chapter}>
      <div className="ob-container">
        <header className={styles.heading}>
          <h2 id="about-title">About <i>Kush.</i></h2>
          <Link className="ob-inline" href="/cv">Academic CV</Link>
        </header>
        <div className={styles.spread}>
          <figure className={styles.portrait}>
            <picture>
              <source
                type="image/webp"
                srcSet="/personal/portrait-640.webp 640w, /personal/portrait-1050.webp 1050w"
                sizes="(max-width: 680px) 91vw, (min-width: 1440px) 600px, 44vw"
              />
              <Image unoptimized src="/images/kush-rishi-91.jpg" alt="Kush Rishi" width={2048} height={1365} loading="lazy" />
            </picture>
          </figure>
          <div className={styles.bio}>
            <p className={styles.intro}>{biography[0]}</p>
            <p>{biography[1]}</p>
            <p>{biography[2]}</p>
          </div>
        </div>
        <div className={styles.offDuty}>
          <div className={styles.personal}>
            <h3>Off the <i>clock.</i></h3>
            <p>{biography[3]}</p>
            <GuideLinks anchors={["biography.interests"]} />
          </div>
          <figure className={styles.water}>
            <div className={styles.print}>
              <Image unoptimized className={styles.waves} width={1040} height={642} src="/personal/lane-rippled.webp" loading="lazy" alt="A rendered lap lane with a floating lane divider and light patterns on the tiled floor." />
              <span
                className={styles.still}
                role="img"
                aria-label="The same rendered lane with straight tile lines beneath still water."
              />
            </div>
            <figcaption>
              <span><strong>Lane light</strong> <span className={styles.medium}>· rendered illustration</span></span>
              <label>
                <input type="checkbox" />
                Show still water
              </label>
            </figcaption>
          </figure>
        </div>
        <details className={styles.experience} id="experience">
          <summary>Experience</summary>
          <dl>
            <div><dt>Xona Space Systems</dt><dd>GNSS Analyst</dd><dd>2026–present</dd></div>
            <div><dt>University of Calgary</dt><dd>Research Assistant</dd><dd>2025–2026</dd></div>
            <div><dt>McElhanney</dt><dd>Survey Assistant</dd><dd>2024</dd></div>
          </dl>
        </details>
      </div>
    </section>
  );
}
