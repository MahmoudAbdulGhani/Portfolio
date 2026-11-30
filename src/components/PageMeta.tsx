import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useProfile, useSiteSection } from "../lib/hooks";
import { origin, projectCard, socialTags, staticCard, type ShareProject } from "../../shared/share-cards.js";

interface PageMetaProps { title: string; description?: string; project?: ShareProject; pendingProjectSlug?: string; canonicalPath?: string; noIndex?: boolean }

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!node) { node = document.createElement("meta"); node.setAttribute(attribute, key); document.head.appendChild(node); }
  node.content = content;
}

export function PageMeta({ title, description, project, pendingProjectSlug, canonicalPath, noIndex = false }: PageMetaProps) {
  const { pathname } = useLocation();
  const { data: profile } = useProfile();
  const { data: seo } = useSiteSection("seo");
  const titleTemplate = typeof seo?.content.titleTemplate === "string" ? seo.content.titleTemplate : "%s";
  const keywordText = Array.isArray(seo?.content.keywords) ? seo.content.keywords.filter((item): item is string => typeof item === "string").join(", ") : "";
  useEffect(() => {
    // Keep the verified first response through a slow CMS request. On SPA
    // transitions never carry a different project's card into the loading view.
    if (!noIndex && pendingProjectSlug &&
      document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content === origin + "/projects/" + pendingProjectSlug) return;
    const shouldNoIndex = Boolean(pendingProjectSlug) || noIndex || /^\/(?:admin|login|review)(?:\/|$)/.test(pathname);
    const card = shouldNoIndex ? null : project ? projectCard(project) : staticCard(pathname.replace(/\/+$/, "") || "/");
    const fullTitle = profile?.name && title.includes(profile.name) ? title : titleTemplate.includes("%s") ? titleTemplate.replace("%s", title) : `${title} ${profile?.name ?? ""}`.trim();
    document.title = (project && card ? card.title : fullTitle) || card?.title || "Portfolio";
    const pageDescription = project && card ? card.description : description || card?.description;
    if (pageDescription) setMeta("name", "description", pageDescription);
    else document.head.querySelector('meta[name="description"]')?.remove();
    if (keywordText) setMeta("name", "keywords", keywordText);
    setMeta("name", "robots", shouldNoIndex ? "noindex, nofollow" : "index, follow");
    if (card) {
      for (const [key, content] of Object.entries(socialTags(card))) setMeta(key.startsWith("og:") ? "property" : "name", key, content);
    } else {
      document.head.querySelectorAll('meta[property^="og:"],meta[name^="twitter:"]').forEach(node => node.remove());
    }
    const url = card?.url ?? new URL(canonicalPath ?? pathname, origin).href;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = url;
    if (profile) {
      let structured = document.querySelector<HTMLScriptElement>('script[data-portfolio-schema]');
      if (!structured) { structured = document.createElement("script"); structured.type = "application/ld+json"; structured.dataset.portfolioSchema = "true"; document.head.appendChild(structured); }
      structured.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Person", name: profile.name, jobTitle: profile.title, email: `mailto:${profile.email}`, address: profile.location, url: profile.portfolioUrl || url, sameAs: profile.socials.filter((social) => social.published !== false).map((social) => social.url), knowsAbout: profile.focusAreas });
    }
  }, [title, description, project, pendingProjectSlug, canonicalPath, noIndex, pathname, profile, titleTemplate, keywordText]);
  return null;
}
