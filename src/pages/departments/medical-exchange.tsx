import { Layout } from "@/components/layout";
import { BreadcrumbNav } from "@/components/shared/breadcrumb-nav";
import { PageMeta } from "@/components/ui/page-meta";
import { SEO } from "@/data/seo";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/animations";
import { Globe2, Plane, ArrowRight } from "lucide-react";
import { SimpleApplicationModal } from "@/components/shared/simple-application-modal";
import { DepartmentTeam } from "@/components/shared/department-team";

const OPPORTUNITIES = [
  {
    name: "SUSI",
    desc: "Study of the U.S. Institutes - a U.S. government-sponsored academic exchange program for international student leaders.",
  },
  {
    name: "UGRAD",
    desc: "Global Undergraduate Exchange Program - a U.S. government scholarship for a semester of non-degree study abroad.",
  },
  {
    name: "Global Electives & Observerships",
    desc: "International clinical elective and observership opportunities coordinated through MEDX's partner network.",
  },
];

export default function DepartmentMedicalExchange() {
  return (
    <Layout>
      <PageMeta {...SEO.medicalExchange} />

      {/* Header */}
      <section className="pt-24 pb-16 px-4 sm:px-6 border-b-[1px] border-border bg-card text-center">
        <div className="max-w-4xl mx-auto">
          <BreadcrumbNav items={[{ label: "Home", href: "/" }, { label: "Departments" }, { label: "Medical Exchange" }]} />
          <FadeIn>
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-6 flex items-center justify-center gap-2">
              <Globe2 size={14} aria-hidden="true" /> Department of Medical Exchange
            </p>
            <h1 className="text-4xl md:text-6xl font-semibold mb-4 text-primary">Medical Exchange</h1>
            <div className="section-rule mx-auto mb-6" />
            <p className="font-sans text-xl text-secondary max-w-2xl mx-auto leading-relaxed">
              Connecting students to international placements, electives, and exchange
              opportunities across borders.
            </p>
          </FadeIn>
        </div>
      </section>

      <DepartmentTeam departmentSlug="medical-exchange" muted />

      {/* Opportunities */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Opportunities</p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Placements &amp; Announcements
            </h2>
            <div className="section-rule" />
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {OPPORTUNITIES.map((o) => (
              <StaggerItem key={o.name} className="p-8 border-[1px] border-border bg-card">
                <Plane size={22} className="text-accent mb-5" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="font-semibold text-lg mb-3">{o.name}</h3>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed">{o.desc}</p>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <FadeIn className="mt-10 p-6 border-[1px] border-dashed border-border text-center">
            <p className="font-sans text-sm text-muted-foreground">
              Specific application windows and deadlines are announced through MEDX channels as they open.
            </p>
          </FadeIn>
        </div>
      </section>

      <div className="h-[1px] w-full bg-border" />

      {/* What is a medical exchange program */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <FadeIn className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              The Basics
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              What is a medical exchange program?
            </h2>
            <div className="section-rule" />
          </FadeIn>
          <FadeIn>
            <div className="space-y-5 font-sans text-lg text-secondary leading-relaxed">
              <p>
                A medical exchange program is a structured opportunity for a medical or
                health-science student to study, observe, or train at an institution in
                another country. The defining feature is not travel - it is supervised
                learning in a different clinical or cultural context. A well-designed
                exchange helps students understand how health systems differ, how culture
                shapes care, and how resource constraints influence clinical decisions.
              </p>
              <p>
                Programs vary widely. Some are bilateral exchanges in which two schools
                send students to each other. Others are standalone clinical electives,
                observerships, research placements, or short mission trips. Some focus on
                direct patient exposure, while others emphasise public health, research,
                or health systems. Each format has a different level of responsibility,
                supervision, and legal scope.
              </p>
              <p>
                MEDX R&amp;Ed shares vetted opportunities through its partner network and
                helps students understand eligibility, licensing, insurance, and
                application requirements before they commit. The goal is a safe,
                educational experience that benefits both the visiting student and the
                host community.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="h-[1px] w-full bg-border" />

      {/* Medical student exchange program options */}
      <section className="py-24 px-4 sm:px-6 bg-card">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              Formats
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Medical student exchange program options
            </h2>
            <div className="section-rule mb-6" />
            <p className="font-sans text-secondary leading-relaxed max-w-3xl">
              The right format depends on your stage of training, your goals, and the
              regulations of the host country. These are the most common options students
              consider.
            </p>
          </FadeIn>
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                name: "Clinical elective",
                desc: "A supervised placement inside a hospital or clinic where you rotate through a specialty and may take part in patient care where local rules allow.",
              },
              {
                name: "Observership",
                desc: "A structured shadowing experience. You observe and learn but do not participate directly in patient care - useful for early students and for exposure to a new health system.",
              },
              {
                name: "Research exchange",
                desc: "A placement in a laboratory, clinical research unit, or public health project. Ideal if you want methods experience alongside clinical exposure.",
              },
              {
                name: "Bilateral or partnership exchange",
                desc: "Two institutions formally agree to send and receive students. These are often the most structured, with clearer recognition and supervision.",
              },
            ].map((option) => (
              <StaggerItem key={option.name} className="p-8 border-[1px] border-border bg-background">
                <Plane size={22} className="text-accent mb-5" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="font-semibold text-lg mb-3">{option.name}</h3>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed">
                  {option.desc}
                </p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <div className="h-[1px] w-full bg-border" />

      {/* Eligibility and how to apply */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <FadeIn className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              Eligibility
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Who can apply, and how to get started
            </h2>
            <div className="section-rule" />
          </FadeIn>
          <FadeIn>
            <div className="space-y-5 font-sans text-lg text-secondary leading-relaxed">
              <p>
                Most medical exchange programs require enrolment in a recognised medical
                or health-science program, a minimum year of study, and sometimes proof of
                English proficiency, immunisation records, malpractice or travel
                insurance, and a letter of recommendation from your home institution.
                Some programs require a formal agreement between universities, while
                others accept individual applicants.
              </p>
              <p>
                Start early - ideally six to twelve months before your intended start
                date. Identify programs that match your goals, then read their eligibility
                and application requirements carefully. Prepare transcripts, proof of
                enrolment, language scores, insurance documents, and reference letters. A
                strong application shows fit rather than flattery: explain why this
                program, specialty, or region aligns with your learning goals.
              </p>
              <p>
                Once accepted, confirm the details in writing: dates, supervision,
                expected duties, working hours, and emergency contacts. Arrange your visa,
                housing, and insurance early, and keep copies of every document. Always
                verify the legal scope of your role rather than relying on informal
                assurances.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="h-[1px] w-full bg-border" />

      {/* Costs and funding */}
      <section className="py-24 px-4 sm:px-6 bg-card">
        <div className="max-w-3xl mx-auto">
          <FadeIn className="mb-8">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              Budget
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Costs, funding, and visas
            </h2>
            <div className="section-rule" />
          </FadeIn>
          <FadeIn>
            <div className="space-y-5 font-sans text-lg text-secondary leading-relaxed">
              <p>
                Costs vary widely and may include tuition, travel, accommodation,
                insurance, visa fees, and daily living expenses. Some programs offer
                scholarships or fee waivers. Always budget a contingency and confirm what
                is included before you accept a place. A program that looks affordable on
                paper can become stressful if hidden costs appear later.
              </p>
              <p>
                Licensing and visa rules are equally important. In many countries,
                international students cannot perform procedures or take independent
                clinical responsibility. The exchange may be limited to observation, or it
                may require a temporary training licence. Check the host country's official
                requirements and confirm them with the program coordinator.
              </p>
              <p className="text-base text-muted-foreground">
                For a deeper walkthrough of applications, ethics, and what to expect on the
                ground, read our{" "}
                <a
                  href="/education/medical-exchange-guide/"
                  className="text-accent hover:opacity-70 transition-opacity underline underline-offset-2"
                >
                  Medical Exchange Program Guide
                </a>
                .
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="h-[1px] w-full bg-border" />

      {/* FAQ */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <FadeIn className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">
              Questions
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-4">
              Medical exchange FAQs
            </h2>
            <div className="section-rule" />
          </FadeIn>
          <div className="space-y-8">
            {[
              {
                q: "What is a medical exchange program?",
                a: "A medical exchange program is a structured opportunity for a medical or health-science student to study, observe, or train at an institution in another country under supervision. Formats include clinical electives, observerships, research exchanges, bilateral school exchanges, and short mission trips.",
              },
              {
                q: "Who can apply for a medical student exchange program?",
                a: "Most programs require enrolment in a recognised medical or health-science program, a minimum year of study, and sometimes proof of English proficiency, immunisation, insurance, and a letter of recommendation. Licensing and visa rules vary by country, so always confirm your permitted scope of practice.",
              },
              {
                q: "How much does a medical exchange cost?",
                a: "Costs vary widely and may include tuition, travel, accommodation, insurance, visa fees, and daily living expenses. Some programs offer scholarships or fee waivers. Budget a contingency and confirm what is included before you accept a place.",
              },
              {
                q: "Does MEDX arrange clinical electives and observerships?",
                a: "MEDX R&Ed shares vetted exchange, elective, and observership opportunities through its partner network and announces application windows on its channels. Students should confirm supervision, licensing, and insurance directly with the host institution before committing.",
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

      <div className="h-[1px] w-full bg-border" />

      {/* Work as Associate */}
      <section className="py-24 px-4 sm:px-6 bg-primary text-primary-foreground text-center">
        <FadeIn>
          <p className="font-mono text-xs uppercase tracking-widest text-primary-foreground/50 mb-4">Join the Team</p>
          <h2 className="text-2xl md:text-3xl font-semibold mb-6">Work as Associate for Medical Exchange</h2>
          <p className="font-sans text-primary-foreground/70 max-w-lg mx-auto mb-8 leading-relaxed">
            Help MEDX coordinate international placements and exchange opportunities for students
            worldwide.
          </p>
          <SimpleApplicationModal
            trigger={
              <button className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-accent-foreground font-semibold tracking-widest uppercase text-xs hover:bg-accent/90 transition-colors">
                Apply as Associate <ArrowRight size={13} aria-hidden="true" />
              </button>
            }
            title="Work as Associate for Medical Exchange"
            description="A quick Q&A - the Medical Exchange team will follow up by email."
            subject="MEDX Medical Exchange - Associate Application"
            fields={[
              { name: "name", label: "Full Name", required: true },
              { name: "email", label: "Email", type: "email", required: true },
              { name: "why", label: "Why Medical Exchange?", type: "textarea", required: true },
            ]}
          />
        </FadeIn>
      </section>
    </Layout>
  );
}
