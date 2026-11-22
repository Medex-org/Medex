import { useMemo } from "react";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { SEO } from "@/data/seo";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/animations";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { ApplicationDialog } from "@/components/shared/application-dialog";
import { HierarchyCard } from "@/components/shared/hierarchy-card";
import { OpenPositionsSection } from "@/components/shared/open-positions-section";
import { buildLeadershipLevels } from "@/data/leadership";
import { BreadcrumbNav } from "@/components/shared/breadcrumb-nav";
import { SectionNav } from "@/components/shared/section-nav";
import { useSiteContent } from "@/hooks/use-site-content";
import { buildOpenPositions } from "@/lib/open-positions";

/** Picks a large-screen column count that keeps rows even, capped at 4 for readability, 3 for featured (larger) cards. */
function lgColsForCount(count: number, featured: boolean): string {
  if (featured) return "lg:grid-cols-3";
  if (count === 6) return "lg:grid-cols-3"; // 2 even rows of 3, rather than 4+2
  return "lg:grid-cols-4";
}

const LEVEL_IDS = ["level-1", "level-2", "level-3", "level-4"];
const SECTIONS = [
  { id: "level-1", label: "Executive Board" },
  { id: "level-2", label: "Directors" },
  { id: "level-3", label: "Heads" },
  { id: "level-4", label: "Mentorship" },
  { id: "open-positions", label: "Open Positions" },
  { id: "level-5", label: "Support & Regional" },
];

export default function Team() {
  const { globalOfficers, departments, leadershipSynced, departmentsSynced } = useSiteContent();
  const governance = useMemo(
    () =>
      buildLeadershipLevels(globalOfficers, leadershipSynced)
        .map((level) => ({
          ...level,
          people: level.people.filter((person) => !person.vacant),
        }))
        .filter((level) => level.people.length > 0),
    [globalOfficers, leadershipSynced],
  );
  const openPositions = useMemo(
    () => buildOpenPositions(globalOfficers, departments, leadershipSynced, departmentsSynced),
    [globalOfficers, departments, leadershipSynced, departmentsSynced],
  );

  return (
    <Layout>
      <PageMeta {...SEO.team} />

      {/* Header */}
      <section className="relative overflow-hidden pt-24 pb-16 px-4 sm:px-6 border-b-[1px] border-border bg-card text-center">
        <div className="absolute inset-0 z-0 opacity-[0.06] pointer-events-none bg-texture-molecular" aria-hidden="true" />
        <div className="relative z-10 max-w-4xl mx-auto">
          <BreadcrumbNav items={[{ label: "Home", href: "/" }, { label: "Leadership" }]} />
          <FadeIn>
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-6">
              Organizational Governance
            </p>
            <h1 className="text-4xl md:text-6xl font-semibold mb-4 text-primary">
              Leadership &amp; Governance
            </h1>
            <div className="section-rule mx-auto mb-6" />
            <p className="font-sans text-xl text-secondary max-w-2xl mx-auto leading-relaxed">
              The team structure behind MEDX R&amp;Ed, from the Executive Board down to
              every regional chapter.
            </p>
          </FadeIn>
        </div>
      </section>

      <SectionNav items={SECTIONS} />

      {governance.map((level) => (
        <section
          key={level.title}
          id={LEVEL_IDS[level.index]}
          className={`py-24 px-4 sm:px-6 scroll-mt-32 ${level.index % 2 === 1 ? "bg-card" : ""}`}
        >
          <div className="max-w-7xl mx-auto">
            <FadeIn className="mb-12">
              <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
                Level {["I", "II", "III", "IV"][level.index]}
              </p>
              <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">{level.title}</h2>
              <div className="section-rule" />
            </FadeIn>

            <StaggerContainer
              className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${lgColsForCount(level.people.length, level.index === 0)}`}
            >
              {level.people.map((person) => (
                <StaggerItem key={`${person.name}|${person.role}`}>
                  <HierarchyCard
                    person={person}
                    featured={level.index === 0}
                    applicationDepartment={level.title}
                  />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      ))}

      <OpenPositionsSection positions={openPositions} />

      {/* Level V - Departmental Support Teams & Regional Leaders */}
      <section id="level-5" className="py-24 px-4 sm:px-6 scroll-mt-32 bg-card">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Level V</p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Departmental Support Teams &amp; Regional Leaders
            </h2>
            <div className="section-rule" />
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <FadeIn className="p-8 border-[1px] border-border bg-background flex flex-col items-center text-center">
              <h3 className="text-lg font-semibold mb-2">Volunteers</h3>
              <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6">
                Volunteer selection is interest-based - apply and MEDX will reach out about open
                opportunities.
              </p>
              <ApplicationDialog
                trigger={
                  <button
                    type="button"
                    className="mt-auto inline-flex items-center gap-1.5 px-5 py-3 border-[1px] border-primary text-primary text-xs font-semibold uppercase tracking-widest hover:bg-primary/5 transition-colors"
                  >
                    Apply to Volunteer <ArrowRight size={12} aria-hidden="true" />
                  </button>
                }
                defaultPosition="Volunteer"
                defaultDepartment="MEDX"
                title="Apply to volunteer"
                description="Tell MEDX about your interests and availability. The team will reach out about open opportunities."
              />
            </FadeIn>
            <FadeIn delay={0.1} className="p-8 border-[1px] border-border bg-background flex flex-col items-center text-center">
              <h3 className="text-lg font-semibold mb-2">Regional Leadership</h3>
              <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6">
                City Representatives and Campus Ambassadors, grouped by country, state/province,
                city, and campus.
              </p>
              <Link
                href="/city-reps/"
                className="mt-auto inline-flex items-center gap-1.5 px-5 py-3 bg-accent text-accent-foreground text-xs font-semibold uppercase tracking-widest hover:bg-accent/90 transition-colors"
              >
                View Regional Dashboard <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Quote Banner */}
      <section className="bg-accent text-accent-foreground py-20 px-4 sm:px-6 text-center">
        <FadeIn>
          <h2 className="font-serif italic text-2xl md:text-4xl font-light max-w-3xl mx-auto">
            "Alone we can do so little; together we can do so much."
          </h2>
          <p className="font-mono text-xs uppercase tracking-widest text-accent-foreground/50 mt-6">
            One Team · One Vision · One Impact
          </p>
        </FadeIn>
      </section>
    </Layout>
  );
}
