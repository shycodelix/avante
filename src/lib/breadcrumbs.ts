import { absoluteUrl } from "@/lib/site";

export interface Crumb {
  name: string;
  path: string;
}

/**
 * BreadcrumbList JSON-LD.
 *
 * The trail is built from the same slugs the page links to, so the structured
 * data cannot describe a hierarchy the site does not have.
 */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

/** Organization node used site-wide, so `publisher` references resolve. */
export function organizationJsonLd(url: string, socials: { href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${url}/#organization`,
    name: "Avante Esports",
    url,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/icon.svg"),
      width: 512,
      height: 512,
    },
    foundingDate: "2019",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Cebu City",
      addressRegion: "Cebu",
      addressCountry: "PH",
    },
    sameAs: socials.map((social) => social.href),
  };
}
