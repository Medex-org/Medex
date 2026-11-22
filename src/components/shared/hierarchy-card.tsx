import { useState } from "react";
import { User } from "lucide-react";
import { FaLinkedin, FaInstagram } from "react-icons/fa";
import { ShareActions } from "@/components/shared/share-actions";
import { slugify } from "@/lib/share";

export interface HierarchyPerson {
  name: string;
  role: string;
  image: string | null;
  intro?: string;
  linkedinUrl?: string;
  instagramUrl?: string;
  vacant?: boolean;
}

/**
 * Card is deliberately built with explicit foreground/muted-foreground text
 * colors on the card background token (both defined as a matched, always-
 * legible pair in light and dark) to guarantee contrast.
 */
export function HierarchyCard({
  person,
  featured = false,
  anchor,
  applicationDepartment,
}: {
  person: HierarchyPerson;
  featured?: boolean;
  anchor?: string;
  applicationDepartment?: string;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const image = person.image && failedImage !== person.image ? person.image : null;
  const cardAnchor =
    anchor ||
    `person-${slugify(person.name)}-${slugify(person.role)}${
      applicationDepartment ? `-${slugify(applicationDepartment)}` : ""
    }`;

  return (
    <div
      id={cardAnchor}
      className={`scroll-mt-32 p-6 border-[1px] border-border bg-card text-card-foreground flex flex-col items-center text-center h-full ${
        featured ? "sm:p-8" : ""
      }`}
    >
      <div
        className={`rounded-full overflow-hidden border-[1px] border-border bg-muted mb-5 flex-shrink-0 ${
          featured ? "w-36 h-36" : "w-28 h-28"
        }`}
      >
        {image ? (
          <img
            src={image}
            alt={person.name}
            width={featured ? 144 : 112}
            height={featured ? 144 : 112}
            className="w-full h-full object-cover object-top"
            loading="lazy"
            decoding="async"
            onError={() => setFailedImage(person.image)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground" aria-hidden="true">
            <User size={featured ? 36 : 28} strokeWidth={1} />
          </div>
        )}
      </div>
      <h3 className={`font-bold ${featured ? "text-xl" : "text-base"} text-card-foreground mb-1`}>
        {person.name}
      </h3>
      <p className="font-mono text-xs uppercase tracking-widest text-accent mb-3">{person.role}</p>
      {person.intro && (
        <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4">{person.intro}</p>
      )}
      <div className="mt-auto w-full pt-3">
        {(person.linkedinUrl || person.instagramUrl) && (
          <div className="flex items-center justify-center gap-3 pb-2">
            {person.linkedinUrl && (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${person.name} on LinkedIn`}
                className="text-secondary hover:text-accent transition-colors"
              >
                <FaLinkedin size={16} />
              </a>
            )}
            {person.instagramUrl && (
              <a
                href={person.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${person.name} on Instagram`}
                className="text-secondary hover:text-accent transition-colors"
              >
                <FaInstagram size={16} />
              </a>
            )}
          </div>
        )}
        <ShareActions
          title={`${person.name} — ${person.role}`}
          anchor={cardAnchor}
          caption={`${person.name} — ${person.role} at MEDX`}
          image={person.image}
          className="justify-center"
        />
      </div>
    </div>
  );
}
