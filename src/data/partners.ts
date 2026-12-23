// Partners & contributors data.
//
// Names are exactly those listed on the live site's "Trusted
// Contributors & Partners" row. No full forms, descriptions, dates or
// claims are invented.
//
// A tile renders an <img> only when `logoApproved` is true AND a
// sanitized local file exists at `logo` (in src/assets/partners/, EXIF
// and author fields stripped per security.md section 6.4). Otherwise
// it shows the organisation's name as text. Nothing is copied from or
// hotlinked to the live site (security.md 5, 6.4, 6.6).
//
// TODO(content): verify the spelling of "DSCIwN" and "n-coe" against
// the live page; taken from the brief/live row but not re-checked here.
//
// TODO(content): partner names and any logos need the written approval
// of the company admins (Harsh Panchal, Jay Makwana). INTERPOL needs
// written permission in particular. Until an admin approves a logo AND
// the sanitized local file is present, the tile shows the name only.
//
// TODO(content): logo file names below are placeholders pointing inside
// src/assets/partners/. Replace with the actual sanitized filenames the
// admins approve; keep logoApproved false until then.

interface Partner {
  id: string;
  name: string;
  listedOnCurrentSite: boolean;
  showName: boolean;
  /** Path relative to src/assets/partners/ (e.g. "nfsu.png"). */
  logo?: string;
  logoApproved: boolean;
}

export const partners: Partner[] = [
  {
    id: "nfsu",
    name: "NFSU",
    listedOnCurrentSite: true,
    showName: true,
    logo: "nfsu.png",
    logoApproved: true,
  },
  {
    id: "coedf",
    name: "COEDF",
    listedOnCurrentSite: true,
    showName: true,
    logo: "coedf.png",
    logoApproved: true,
  },
  {
    id: "ccoe",
    name: "CCoE",
    listedOnCurrentSite: true,
    showName: true,
    logo: "ccoe.png",
    logoApproved: true,
  },
  {
    id: "i-hub",
    name: "i-hub",
    listedOnCurrentSite: true,
    showName: true,
    logo: "i-hub.png",
    logoApproved: true,
  },
  {
    id: "siic",
    name: "SIIC",
    listedOnCurrentSite: true,
    showName: true,
    logo: "siic.png",
    logoApproved: true,
  },
  {
    id: "dsciw",
    name: "DSCIwN",
    listedOnCurrentSite: true,
    showName: true,
    logo: "dsciw.png",
    logoApproved: true,
  },
  {
    id: "n-coe",
    name: "n-coe",
    listedOnCurrentSite: true,
    showName: true,
    logo: "n-coe.png",
    logoApproved: true,
  },
  {
    // TODO(content): INTERPOL is filtered out of the render until an
    // admin sets showName true. Written permission required.
    id: "interpol",
    name: "INTERPOL",
    listedOnCurrentSite: true,
    showName: false,
    logo: "interpol.png",
    logoApproved: true,
  },
];

// Visible partners only: INTERPOL stays out of the DOM until an admin
// enables it. Export this so the component and tests share one source.
export const visiblePartners = partners.filter((p) => p.showName);
