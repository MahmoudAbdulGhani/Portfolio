import { useLocation } from "react-router-dom";
import { Collection } from "../components/landscape/Collection";
import { PageMeta } from "../components/PageMeta";
import { useProfile, useProjects } from "../lib/hooks";
import { useJobPilotDesign } from "../components/landscape/jobpilot-design-context";
import { isFeaturedShare } from "../../shared/share-cards.js";

export function Home() {
  const { data: profile } = useProfile();
  const design = useJobPilotDesign();
  const location = useLocation();
  const slug = new URLSearchParams(location.search).get("project");
  const { data: projects, isLoading } = useProjects();
  const selection = location.pathname === "/" && isFeaturedShare(slug)
    ? projects?.find(row => row.slug === slug && row.published && row.showOnPortfolio !== false)
    : undefined;
  return (
    <>
      <PageMeta
        title={profile?.seoTitle ?? profile?.title ?? "Portfolio"}
        description={profile?.seoDescription ?? undefined}
        noIndex={Boolean(design)}
        project={selection}
        pendingProjectSlug={location.pathname === "/" && isLoading && slug && isFeaturedShare(slug) ? slug : undefined}
        canonicalPath={design ? '/' : undefined}
      />
      <Collection />
    </>
  );
}
