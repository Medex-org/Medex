import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { SEO } from "@/data/seo";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/animations";
import { ArrowRight, Calendar, Clock, Mic, Monitor } from "lucide-react";
import { Link } from "wouter";
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import { LightboxImage } from "@/components/shared/lightbox-image";
import { MedxInstagramFeed } from "@/components/shared/medx-instagram-feed";
import { PartnerCard } from "@/components/shared/partner-card";
import { ResearchTracker } from "@/components/shared/research-tracker";
import { SimpleApplicationModal } from "@/components/shared/simple-application-modal";
import { PARTNERS } from "@/data/partners";
import { departmentIcon } from "@/data/department-icons";
import { RESEARCH_PROJECTS } from "@/data/research-projects";
import { LINKS, BRAND } from "@/config/links";
import { events as MEDX_EVENTS, getNextUpcomingEvent } from "@/lib/data";
import { useSiteContent } from "@/hooks/use-site-content";

const JOIN_ROLES = [
  { title: "City Representative", href: LINKS.cityRepForm, desc: "Lead MEDX initiatives in your city." },
  { title: "Campus Ambassador", href: LINKS.campusAmbassadorForm, desc: "Represent MEDX at your institution." },
  { title: "Workshop Participant", href: LINKS.membershipForm, desc: "Learn research methodology and join MEDX cohorts." },
  { title: "MEDX Minds Associate", href: "/medx-minds/#associate", desc: "Support student mental health initiatives.", internal: true },
];

export default function Home() {
  const { achievements, departments, eventBanners, newsHighlights, webinars, partners } = useSiteContent();
  const featuredEvent = getNextUpcomingEvent(MEDX_EVENTS);

  return (
    <Layout>
      <PageMeta {...SEO.home} />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-24 px-4 sm:px-6 overflow-hidden flex flex-col items-center text-center">
        <div className="absolute inset-0 z-0 opacity-[0.06] pointer-events-none bg-texture-molecular" aria-hidden="true" />
        <div className="absolute inset-0 z-0 pointer-events-none bg-radial-[at_50%_0%] from-accent/5 to-transparent" aria-hidden="true" />

        <div className="relative z-10 max-w-4xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-secondary mb-6">
            Medical Exchange Program · Clinical Research · Education
          </p>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-semibold tracking-tight leading-[1.05] text-primary mb-8">
            Where Curiosity<br />
            <em className="font-serif font-light not-italic text-accent">Becomes Discovery</em>
          </h1>
          <p className="font-sans text-xl md:text-2xl text-secondary max-w-2xl mx-auto leading-relaxed mb-4">
            A global community of medical and health-science students united by
            rigorous methodology, cross-border mentorship, and the pursuit of
            evidence-based medicine.
          </p>
          <p className="font-sans italic text-lg text-accent mb-10">&ldquo;{BRAND.motto}&rdquo;</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={LINKS.membershipForm}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto px-8 py-4 bg-accent text-accent-foreground font-semibold tracking-widest uppercase text-sm hover:bg-accent/90 transition-colors flex items-center justify-center gap-2 group"
            >
              Join MEDX{" "}
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </a>
            <Link
              href="/research/"
              className="w-full sm:w-auto px-8 py-4 border-[1px] border-primary text-primary font-semibold tracking-widest uppercase text-sm hover:bg-primary/5 transition-colors text-center"
            >
              Explore Departments
            </Link>
          </div>
          <Link
            href="/education/research-compass/"
            className="mt-7 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-accent hover:opacity-70 transition-opacity"
          >
            How to start medical research as a student <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {featuredEvent ? (
        <section className="border-b-[1px] border-border bg-background py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <FadeIn className="mb-10">
              <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Featured</p>
              <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">Upcoming Event</h2>
              <div className="section-rule" />
            </FadeIn>

            <FadeIn>
              <div className="grid grid-cols-1 md:grid-cols-2 border-[1px] border-border bg-card overflow-hidden">
                <div className="bg-muted border-b-[1px] md:border-b-0 md:border-r-[1px] border-border">
                  <img
                    src={featuredEvent.image.startsWith("/") ? `${import.meta.env.BASE_URL.replace(/\/$/, "")}${featuredEvent.image}` : featuredEvent.image}
                    alt={`${featuredEvent.title} webinar flyer`}
                    className="w-full h-full object-contain"
                    loading="lazy"
                  />
                </div>

                <div className="p-8 md:p-10 flex flex-col justify-center">
                  <span className="inline-block w-fit px-3 py-1 border-[1px] border-accent/30 text-accent text-[10px] uppercase tracking-widest font-mono mb-5">
                    {featuredEvent.displayDate}
                  </span>
                  <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-3">{featuredEvent.format}</p>
                  <h3 className="text-3xl md:text-4xl font-semibold text-primary mb-3">{featuredEvent.title}</h3>
                  <p className="font-sans text-lg text-secondary leading-relaxed mb-6">{featuredEvent.subtitle}</p>

                  <div className="space-y-3 mb-6">
                    <p className="font-sans text-base text-primary">
                      <span className="font-semibold">{featuredEvent.speaker}</span>
                    </p>
                    <p className="font-sans text-sm text-muted-foreground leading-relaxed">{featuredEvent.speakerTitle}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                      <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-secondary">
                        <Calendar size={14} className="text-accent" aria-hidden="true" />
                        {featuredEvent.displayDate}
                      </span>
                      <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-secondary">
                        <Clock size={14} className="text-accent" aria-hidden="true" />
                        {featuredEvent.time}
                      </span>
                      <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-secondary">
                        <Monitor size={14} className="text-accent" aria-hidden="true" />
                        {featuredEvent.format}
                      </span>
                    </div>
                  </div>

                  <p className="font-sans text-base text-muted-foreground leading-relaxed mb-8">{featuredEvent.description}</p>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <a
                      href={featuredEvent.registrationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-8 py-4 bg-accent text-accent-foreground font-semibold tracking-widest uppercase text-sm hover:bg-accent/90 transition-colors flex items-center justify-center gap-2 group"
                    >
                      Register Now{" "}
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                    </a>
                    <Link
                      href="/events/"
                      className="px-8 py-4 border-[1px] border-primary text-primary font-semibold tracking-widest uppercase text-sm hover:bg-primary/5 transition-colors text-center"
                    >
                      View All Events
                    </Link>
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </section>
      ) : null}

      {/* ── What is MEDX R&Ed (SEO intro) ────────────────────────────── */}
      <section className="border-b-[1px] border-border py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <FadeIn>
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              About MEDX R&amp;Ed
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">
              What is MEDX R&amp;Ed?
            </h2>
            <div className="section-rule mb-8" />
            <div className="space-y-5 font-sans text-lg text-secondary leading-relaxed">
              <p>
                MEDX R&amp;Ed is a student-led international organization for{" "}
                <Link
                  href="/medical-exchange/"
                  className="text-accent hover:opacity-70 transition-opacity underline underline-offset-2"
                >
                  medical exchange programs
                </Link>
                ,{" "}
                <Link
                  href="/education/what-is-clinical-research/"
                  className="text-accent hover:opacity-70 transition-opacity underline underline-offset-2"
                >
                  clinical research education
                </Link>
                , and global health mentorship. We connect medical and health-science
                students across 10+ countries with structured research training,
                cross-border clinical experiences, and free learning guides.
              </p>
              <p>
                Whether you are looking for a{" "}
                <strong className="font-semibold text-primary">medical exchange program</strong>,
                trying to understand{" "}
                <strong className="font-semibold text-primary">what clinical research is</strong>,
                or ready to join a mentored research cohort, MEDX R&amp;Ed gives you a
                clear next step - with real people, real projects, and a community that
                learns together.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── Weekly News & Research Highlights ─────────────────────────── */}
      <section className="border-b-[1px] border-border bg-card py-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <FadeIn className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">This Week</p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Weekly News &amp; Research Highlights
            </h2>
            <div className="section-rule" />
          </FadeIn>
          <StaggerContainer className="space-y-4">
            {newsHighlights.map((n) => (
              <StaggerItem key={n.title} className="p-6 border-[1px] border-border bg-background">
                <h3 className="font-semibold text-base mb-1.5">{n.title}</h3>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed">{n.description}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>
          <Link
            href="/updates/"
            className="inline-flex items-center gap-2 mt-8 text-xs font-semibold uppercase tracking-widest text-accent hover:opacity-70 transition-opacity"
          >
            View all updates
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ── MEDX at a Glance ─────────────────────────────────────────── */}
      <section className="border-y-[1px] border-border bg-card py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Board of Achievements</p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">MEDX at a Glance</h2>
            <div className="section-rule" />
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {achievements.map((a) => (
              <StaggerItem key={a.title} className="border-[1px] border-border bg-background overflow-hidden group">
                <div className="aspect-[4/3] overflow-hidden bg-muted">
                  {a.image ? (
                    <LightboxImage
                      src={a.image}
                      alt={a.title}
                      caption={a.title}
                      className="h-full"
                      imageClassName="object-contain"
                    />
                  ) : null}
                </div>
                <div className="p-5">
                  <span
                    className={`inline-block px-2.5 py-0.5 border-[1px] text-[10px] uppercase tracking-widest font-mono mb-3 ${
                      a.badge === "Completed" ? "badge-closed" : a.badge === "Ongoing" ? "badge-ongoing" : "badge-open"
                    }`}
                  >
                    {a.badge}
                  </span>
                  <h3 className="font-semibold text-sm mb-2 group-hover:text-accent transition-colors leading-snug">
                    {a.title}
                  </h3>
                  <p className="font-sans text-xs text-muted-foreground leading-relaxed">{a.description}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-8 border-t-[1px] border-border">
            {[
              { num: "10+", label: "Countries" },
              { num: "20+", label: "Cities" },
              { num: "700+", label: "Students Reached" },
              { num: "5", label: "Active Programs" },
            ].map((s, i) => (
              <StaggerItem key={i} className="text-center">
                <div className="font-mono text-3xl md:text-4xl text-accent mb-2 font-semibold tracking-tight">
                  {s.num}
                </div>
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {s.label}
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── Recent Projects ──────────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="mb-12 flex items-end justify-between flex-wrap gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Research</p>
              <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">Recent Projects</h2>
              <div className="section-rule" />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/education/research-compass/"
                className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 hover:opacity-70 transition-opacity"
              >
                Start the Research Compass <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                href="/research/#tracker"
                className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 hover:opacity-70 transition-opacity"
              >
                View All Projects <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </FadeIn>
          <FadeIn>
            <ResearchTracker projects={RESEARCH_PROJECTS.slice(0, 3)} />
          </FadeIn>
        </div>
      </section>

      <MedxInstagramFeed />

      {/* ── Partnerships Banner ──────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="mb-12 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Strategic Collaborations</p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">Our Partners</h2>
            <div className="section-rule mx-auto" />
          </FadeIn>
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {partners.map((partner) => (
              <StaggerItem key={partner.name}>
                <PartnerCard partner={{ name: partner.name, description: partner.description, logo: partner.image || undefined, linkedinUrl: partner.linkedinUrl }} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── 6-Domain Navigation Hub ──────────────────────────────────── */}
      <section className="border-y-[1px] border-border bg-card py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="mb-16 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Our Structure</p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">
              {departments.length} {departments.length === 1 ? "Department" : "Departments"}
            </h2>
            <div className="section-rule mx-auto" />
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept) => {
              const DeptIcon = departmentIcon(dept.iconKey);
              return (
              <StaggerItem key={dept.href}>
                <Link
                  href={dept.href}
                  className="p-8 border-[1px] border-border hover:border-accent/30 transition-all duration-300 bg-background flex flex-col h-full group hover:shadow-sm"
                >
                  <DeptIcon size={24} className="text-secondary mb-6 group-hover:text-accent transition-colors" strokeWidth={1.5} aria-hidden="true" />
                  <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-1">{dept.tagline}</p>
                  <h3 className="text-lg font-semibold mb-3">{dept.shortName}</h3>
                  <p className="text-sm font-sans text-muted-foreground flex-grow mb-6 leading-relaxed">
                    {dept.description}
                  </p>
                  <span className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-1 group-hover:gap-2 transition-all">
                    Explore <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── Banners for Upcoming Events (Carousel) ───────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="mb-12 flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">What's On</p>
              <h2 className="text-2xl md:text-3xl font-semibold text-primary">Upcoming Events</h2>
              <div className="section-rule mt-4" />
            </div>
            <Link href="/events/" className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 hover:opacity-70 transition-opacity">
              View All <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </FadeIn>

          <FadeIn>
            <Carousel opts={{ loop: true }} className="px-4 md:px-10">
              <CarouselContent>
                {eventBanners.map((b) => (
                  <CarouselItem key={b.label} className="basis-[85%] sm:basis-1/2">
                    <div className="border-[1px] border-border overflow-hidden group">
                      <div className="aspect-[16/10] overflow-hidden bg-muted">
                        {b.image ? (
                          <LightboxImage
                            src={b.image}
                            alt={b.label}
                            caption={b.label}
                            className="h-full"
                            imageClassName="object-contain"
                          />
                        ) : null}
                      </div>
                      <Link href={b.href} className="block p-4 bg-card">
                        <p className="text-sm font-semibold group-hover:text-accent transition-colors">{b.label}</p>
                      </Link>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
            </Carousel>
          </FadeIn>
        </div>
      </section>

      {/* ── Motto Banner ──────────────────────────────────────────────── */}
      <section className="bg-accent text-accent-foreground py-28 px-4 sm:px-6 text-center">
        <FadeIn>
          <p className="font-mono text-xs uppercase tracking-widest text-accent-foreground/50 mb-6">Our Motto</p>
          <h2 className="font-serif italic text-3xl md:text-5xl font-light tracking-wide max-w-4xl mx-auto leading-relaxed">
            &ldquo;{BRAND.motto}&rdquo;
          </h2>
          <p className="font-mono text-xs uppercase tracking-widest text-accent-foreground/50 mt-8">
            {BRAND.mottoTagline}
          </p>
        </FadeIn>
      </section>

      {/* ── Webinars ──────────────────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <FadeIn className="mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Webinars</p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">Scheduled Sessions</h2>
            <div className="section-rule" />
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
            {webinars.map((w) => (
              <StaggerItem key={w.title} className="p-6 border-[1px] border-border bg-card">
                <div className="flex items-center gap-2 mb-3">
                  <Mic size={15} className="text-accent" strokeWidth={1.5} aria-hidden="true" />
                  <span className="font-mono text-xs uppercase tracking-widest text-secondary">{w.cadence}</span>
                </div>
                <h3 className="font-semibold text-base mb-2">{w.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{w.description}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <FadeIn className="text-center">
            <SimpleApplicationModal
              trigger={
                <button className="inline-flex items-center gap-2 px-6 py-3 border-[1px] border-border font-semibold tracking-widest uppercase text-xs hover:bg-muted transition-colors">
                  Become a Speaker <ArrowRight size={13} aria-hidden="true" />
                </button>
              }
              title="Become a Speaker"
              description="A quick Q&A - tell us about your session idea and MEDX will follow up by email."
              subject="MEDX - Become a Speaker"
              fields={[
                { name: "name", label: "Full Name", required: true },
                { name: "email", label: "Email", type: "email", required: true },
                { name: "topic", label: "Proposed Topic", required: true },
                { name: "outline", label: "Session Outline", type: "textarea" },
              ]}
            />
          </FadeIn>
        </div>
      </section>

      <div className="max-w-7xl mx-auto h-[1px] w-full bg-border" />

      {/* ── Consolidated Join Us Hub ──────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 bg-card">
        <div className="max-w-6xl mx-auto">
          <FadeIn className="mb-12 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Get Involved</p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">Join MEDX</h2>
            <div className="section-rule mx-auto" />
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {JOIN_ROLES.map((role) => (
              <StaggerItem key={role.title} className="p-6 border-[1px] border-border bg-background flex flex-col">
                <h3 className="font-semibold text-sm mb-2">{role.title}</h3>
                <p className="font-sans text-xs text-muted-foreground leading-relaxed mb-4 flex-grow">
                  {role.desc}
                </p>
                {role.internal ? (
                  <Link
                    href={role.href}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent hover:opacity-70 transition-opacity"
                  >
                    Apply <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={role.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent hover:opacity-70 transition-opacity"
                  >
                    Apply <ArrowRight size={12} aria-hidden="true" />
                  </a>
                )}
              </StaggerItem>
            ))}
          </StaggerContainer>

          <FadeIn className="text-center flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={LINKS.membershipForm}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-3 px-8 py-4 bg-accent text-accent-foreground font-semibold tracking-widest uppercase text-sm hover:bg-accent/90 transition-colors group"
            >
              Membership Application Form{" "}
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </a>
            <Link
              href="/join/"
              className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 hover:opacity-70 transition-opacity"
            >
              All Application Tracks <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </FadeIn>
        </div>
      </section>

      {/* ── Explore MEDX ─────────────────────────────────────────────── */}
      <section className="border-t-[1px] border-border py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <FadeIn className="mb-10 text-center">
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">Explore MEDX R&amp;Ed</h2>
            <div className="section-rule mx-auto" />
          </FadeIn>
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { href: "/about/", label: "Our Mission", desc: "Who we are and why we exist." },
              { href: "/join/", label: "Join Our Programs", desc: "Apply and start your research journey." },
              { href: "/education/", label: "Clinical Research Education", desc: "Programs, pathways, and study guides." },
              { href: "/medical-exchange/", label: "Global Medical Exchange", desc: "Rotations, electives, and observerships." },
            ].map((item) => (
              <StaggerItem key={item.href}>
                <Link
                  href={item.href}
                  className="group flex h-full flex-col p-6 border-[1px] border-border bg-card hover:border-accent/40 transition-colors"
                >
                  <span className="font-semibold text-base mb-2 flex items-center gap-2">
                    {item.label}
                    <ArrowRight size={14} className="text-accent group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                  </span>
                  <span className="font-sans text-sm text-muted-foreground leading-relaxed">{item.desc}</span>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── Free Guides ──────────────────────────────────────────────── */}
      <section className="border-t-[1px] border-border bg-card py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <FadeIn className="mb-10 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              Learn the Fundamentals
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">
              Free Medical Research &amp; Exchange Guides
            </h2>
            <div className="section-rule mx-auto" />
          </FadeIn>
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                href: "/education/what-is-clinical-research/",
                label: "What Is Clinical Research?",
                desc: "Definition, types, phases, and how students can contribute to trustworthy research.",
              },
              {
                href: "/education/medical-exchange-guide/",
                label: "Medical Exchange Program Guide",
                desc: "Eligibility, applications, costs, and what to expect from global clinical rotations.",
              },
              {
                href: "/education/global-health-research/",
                label: "Global Health Research",
                desc: "How equitable international collaborations are built and sustained.",
              },
            ].map((guide) => (
              <StaggerItem key={guide.href} className="h-full">
                <Link
                  href={guide.href}
                  className="group flex h-full flex-col p-8 border-[1px] border-border bg-background hover:border-accent/40 transition-colors"
                >
                  <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                    {guide.label}
                    <ArrowRight
                      size={15}
                      className="text-accent group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="font-sans text-sm text-muted-foreground leading-relaxed">
                    {guide.desc}
                  </p>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section id="faq" className="border-t-[1px] border-border py-20 px-4 sm:px-6 scroll-mt-32">
        <div className="max-w-4xl mx-auto">
          <FadeIn className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              Questions
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">
              Frequently Asked Questions
            </h2>
            <div className="section-rule" />
          </FadeIn>
          <div className="space-y-8">
            {[
              {
                q: "What is MEDX R&Ed?",
                a: "MEDX R&Ed is a student-led international organization that advances clinical research education and medical exchange programs for medical and health-science students across 10+ countries.",
              },
              {
                q: "Who can join MEDX R&Ed?",
                a: "Medical and health-science students, early-career researchers, and educators can join as workshop participants, City Representatives, Campus Ambassadors, or MEDX Minds associates.",
              },
              {
                q: "Is MEDX R&Ed free to join?",
                a: "Many MEDX resources, webinars, and guides are free, while structured cohorts and membership tracks may have program fees or scholarships. Check the Join page for current application tracks.",
              },
            ].map((faq) => (
              <FadeIn key={faq.q}>
                <h3 className="font-semibold text-lg text-primary mb-2">{faq.q}</h3>
                <p className="font-sans text-secondary leading-relaxed">{faq.a}</p>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}
