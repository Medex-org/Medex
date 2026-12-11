import { ArrowRight, Instagram, Play } from "lucide-react";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/animations";
import { LINKS } from "@/config/links";
import { MEDX_INSTAGRAM_POSTS } from "@/lib/instagram";

export function MedxInstagramFeed() {
  const posts = MEDX_INSTAGRAM_POSTS;

  return (
    <section
      id="instagram"
      className="border-y-[1px] border-border bg-card py-24 px-4 sm:px-6"
    >
      <div className="max-w-6xl mx-auto">
        <FadeIn className="mb-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4 flex items-center gap-2">
              <Instagram size={14} aria-hidden="true" /> Social
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold text-primary mb-4">
              Latest from MEDX
            </h2>
            <div className="section-rule" />
          </div>
          <a
            href={LINKS.social.instagram}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-accent hover:opacity-70 transition-opacity"
          >
            Follow @medx_research_education
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </FadeIn>

        <StaggerContainer className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {posts.map((post) => (
            <StaggerItem key={post.id}>
              <a
                href={post.permalink}
                target="_blank"
                rel="noreferrer"
                className="group flex h-full flex-col overflow-hidden border-[1px] border-border bg-background transition-colors hover:border-accent/40"
                aria-label={`Open MEDX Instagram post: ${post.alt}`}
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
                  <img
                    src={post.image}
                    alt={post.alt}
                    width={720}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  {post.mediaType === "VIDEO" ? (
                    <span className="absolute right-2 top-2 inline-flex items-center gap-1 border-[1px] border-white/20 bg-black/65 px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-white backdrop-blur-sm">
                      <Play size={9} fill="currentColor" aria-hidden="true" />
                      Video
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-grow flex-col gap-3 p-3 sm:p-4">
                  <p className="font-sans text-xs sm:text-sm leading-relaxed text-muted-foreground line-clamp-2">
                    {post.caption || "View this post on Instagram"}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-accent">
                    View post <ArrowRight size={11} aria-hidden="true" />
                  </span>
                </div>
              </a>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
