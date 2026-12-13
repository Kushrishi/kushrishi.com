import { atlasProjects, type AtlasProjectId } from "./atlas/projects";

// One identity record feeds every page's JSON-LD, so search engines and
// citation tools see the same person, profiles and affiliations everywhere.
export const SITE = "https://kushrishi.com";
export const PERSON_ID = `${SITE}/#person`;
export const WEBSITE_ID = `${SITE}/#website`;
export const ORCID = "0009-0005-5799-1268";

export const profiles = {
  orcid: `https://orcid.org/${ORCID}`,
  github: "https://github.com/Kushrishi",
  linkedin: "https://www.linkedin.com/in/kushrishi/",
} as const;

export const person = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Kush Rishi",
  givenName: "Kush",
  familyName: "Rishi",
  url: `${SITE}/`,
  image: `${SITE}/images/kush-rishi-91.jpg`,
  email: "mailto:kush.rishi@alumni.ucalgary.ca",
  jobTitle: "GNSS Analyst",
  worksFor: { "@type": "Organization", name: "Xona Space Systems" },
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "University of Calgary",
    url: "https://www.ucalgary.ca/",
    sameAs: "https://ror.org/03yjb2x39",
  },
  hasCredential: {
    "@type": "EducationalOccupationalCredential",
    credentialCategory: "degree",
    name: "BSc, Geomatics Engineering (With Distinction)",
    recognizedBy: { "@type": "CollegeOrUniversity", name: "University of Calgary" },
  },
  knowsAbout: [
    "Medical image analysis",
    "Biomedical signal processing",
    "Machine learning",
    "Spatial estimation",
    "GNSS",
    "Geomatics engineering",
    "Image registration",
  ],
  identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: ORCID, url: profiles.orcid },
  sameAs: [profiles.orcid, profiles.github, profiles.linkedin],
};

const website = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: `${SITE}/`,
  name: "Kush Rishi",
  inLanguage: "en",
  publisher: { "@id": PERSON_ID },
};

const byPerson = { "@id": PERSON_ID };

export function homeGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      website,
      {
        "@type": "ProfilePage",
        "@id": `${SITE}/#profile`,
        url: `${SITE}/`,
        name: "Kush Rishi | Selected work",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: byPerson,
        hasPart: Object.values(atlasProjects).map(project => ({ "@id": `${SITE}${project.href}#software` })),
      },
    ],
  };
}

export function cvGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      website,
      {
        "@type": "ProfilePage",
        "@id": `${SITE}/cv#profile`,
        url: `${SITE}/cv`,
        name: "Academic CV | Kush Rishi",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: byPerson,
        breadcrumb: breadcrumbs([["Kush Rishi", "/"], ["Academic CV", "/cv"]]),
        associatedMedia: [
          { "@type": "MediaObject", name: "Academic CV (PDF)", contentUrl: `${SITE}/Kush-Rishi-Academic-CV.pdf`, encodingFormat: "application/pdf" },
          { "@type": "MediaObject", name: "Engineering résumé (PDF)", contentUrl: `${SITE}/Kush-Rishi-Engineering-Resume.pdf`, encodingFormat: "application/pdf" },
        ],
      },
    ],
  };
}

function breadcrumbs(items: [string, string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: new URL(path, SITE).href,
    })),
  };
}

export function projectGraph(id: AtlasProjectId, stack: string, links: { label: string; href: string }[]) {
  const project = atlasProjects[id];
  const page = `${SITE}${project.href}`;
  const licence = links.find(link => /licen[cs]e/i.test(link.label));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        "@id": `${page}#software`,
        name: project.title,
        description: project.description,
        url: page,
        codeRepository: project.code,
        programmingLanguage: stack.split("/").map(part => part.trim()).filter(part => /^(Python|C\+\+|TypeScript|JavaScript)$/.test(part)),
        keywords: [project.category, project.subject],
        creativeWorkStatus: project.status,
        author: byPerson,
        creator: byPerson,
        ...(licence && /MIT/.test(licence.label) ? { license: "https://spdx.org/licenses/MIT.html" } : {}),
        image: `${page}/opengraph-image`,
      },
      {
        "@type": "WebPage",
        "@id": page,
        url: page,
        name: `${project.title} | Kush Rishi`,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": `${page}#software` },
        author: byPerson,
        breadcrumb: breadcrumbs([["Selected work", `/#${project.anchor}`], [project.title, project.href]]),
      },
      person,
      website,
    ],
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify does not escape "<"; replacing it keeps text from closing the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
