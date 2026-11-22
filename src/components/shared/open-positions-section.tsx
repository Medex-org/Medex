import { ArrowRight } from "lucide-react";
import { ApplicationDialog } from "@/components/shared/application-dialog";
import { FadeIn } from "@/components/ui/animations";
import type { OpenPosition } from "@/lib/open-positions";

export function OpenPositionsSection({
  positions,
  title = "Open Positions",
  description = "Every current vacancy is listed here, from global roles to department teams. Applications are reviewed on a rolling basis.",
  emptyMessage = "No specific vacancies are open right now. Volunteer applications are always welcome.",
  muted = false,
}: {
  positions: OpenPosition[];
  title?: string;
  description?: string;
  emptyMessage?: string;
  muted?: boolean;
}) {
  const groups = new Map<string, OpenPosition[]>();
  positions.forEach((position) => {
    const existing = groups.get(position.department) || [];
    existing.push(position);
    groups.set(position.department, existing);
  });

  return (
    <section id="open-positions" className={`py-24 px-4 sm:px-6 scroll-mt-32 ${muted ? "bg-card" : ""}`}>
      <div className="max-w-7xl mx-auto">
        <FadeIn>
          <div className="border-[1px] border-dashed border-accent/30 bg-accent/5 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-accent mb-2">
                  Careers
                </p>
                <h2 className="text-2xl md:text-3xl font-semibold text-primary mb-3">{title}</h2>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed max-w-xl">
                  {description}
                </p>
              </div>
              <ApplicationDialog
                trigger={
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-3 bg-accent text-accent-foreground text-xs font-semibold uppercase tracking-widest hover:bg-accent/90 transition-colors flex-shrink-0"
                  >
                    Apply Now <ArrowRight size={12} aria-hidden="true" />
                  </button>
                }
                positions={positions}
                title="Apply to MEDX"
                description="Choose any open role across MEDX. Applications are reviewed on a rolling basis."
              />
            </div>

            <div className="mt-8 border-t-[1px] border-border divide-y-[1px] divide-border">
              {Array.from(groups.entries()).map(([department, roles]) => (
                <div key={department} className="flex flex-col sm:flex-row sm:items-center gap-3 py-4">
                  <p className="font-semibold text-sm sm:w-40 flex-shrink-0">{department}</p>
                  <div className="flex flex-wrap gap-2">
                    {roles.map((role) => (
                      <ApplicationDialog
                        key={role.id}
                        trigger={
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 px-3 py-2 border-[1px] border-border bg-background font-mono text-[10px] uppercase tracking-widest text-secondary transition-colors hover:border-accent/40 hover:text-accent"
                          >
                            {role.title} <ArrowRight size={10} aria-hidden="true" />
                          </button>
                        }
                        defaultPosition={role.title}
                        defaultDepartment={role.department}
                        title={`Apply for ${role.title}`}
                        description="Submit your application directly to the MEDX admin dashboard."
                      />
                    ))}
                  </div>
                </div>
              ))}
              {!positions.length && (
                <p className="py-4 font-sans text-sm text-muted-foreground">{emptyMessage}</p>
              )}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
