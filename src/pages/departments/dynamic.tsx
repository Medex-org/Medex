import { Link, useParams } from "wouter";
import { ArrowRight } from "lucide-react";
import { Layout } from "@/components/layout";
import { BreadcrumbNav } from "@/components/shared/breadcrumb-nav";
import { DepartmentTeam } from "@/components/shared/department-team";
import { FadeIn } from "@/components/ui/animations";
import { PageMeta } from "@/components/ui/page-meta";
import { departmentIcon } from "@/data/department-icons";
import { useSiteContent } from "@/hooks/use-site-content";
import NotFound from "@/pages/not-found";

export default function DynamicDepartmentPage() {
  const params = useParams<{ slug?: string }>();
  const { departments } = useSiteContent();
  const slug = (params.slug || "").replace(/^\/+|\/+$/g, "").toLowerCase();
  const department = departments.find((item) => item.slug === slug && item.isActive);

  if (!department) return <NotFound />;

  const Icon = departmentIcon(department.iconKey);

  return (
    <Layout>
      <PageMeta
        title={`${department.name} | MEDX R&Ed`}
        description={department.description || department.tagline || department.name}
      />

      <section className="pt-24 pb-16 px-4 sm:px-6 border-b-[1px] border-border bg-card text-center">
        <div className="max-w-4xl mx-auto">
          <BreadcrumbNav
            items={[
              { label: "Home", href: "/" },
              { label: "Departments" },
              { label: department.shortName },
            ]}
          />
          <FadeIn>
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-6 flex items-center justify-center gap-2">
              <Icon size={14} aria-hidden="true" /> {department.name}
            </p>
            <h1 className="text-4xl md:text-6xl font-semibold mb-4 text-primary">
              {department.shortName}
            </h1>
            <div className="section-rule mx-auto mb-6" />
            {department.tagline ? (
              <p className="font-sans text-xl text-secondary max-w-2xl mx-auto leading-relaxed">
                {department.tagline}
              </p>
            ) : null}
            {department.description ? (
              <p className="font-sans text-base text-muted-foreground max-w-3xl mx-auto leading-relaxed mt-4">
                {department.description}
              </p>
            ) : null}
            {department.link ? (
              <Link
                href={department.link}
                className="inline-flex items-center gap-2 mt-6 text-xs font-semibold uppercase tracking-widest text-accent hover:opacity-70 transition-opacity"
              >
                {department.linkLabel || "Learn more"}
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            ) : null}
          </FadeIn>
        </div>
      </section>

      <DepartmentTeam
        departmentSlug={department.slug}
        title={`${department.shortName} Leadership & Team`}
      />
    </Layout>
  );
}
