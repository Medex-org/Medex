import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { MapPin, User } from "lucide-react";

export interface RepEntry {
  name: string;
  role: "Country Representative" | "City Representative" | "Campus Ambassador";
  country: string;
  state: string;
  city: string;
  campus: string;
  image?: string | null;
}

type Tree = Record<string, Record<string, Record<string, Record<string, RepEntry[]>>>>;

function buildTree(entries: RepEntry[]): Tree {
  const tree: Tree = {};
  for (const e of entries) {
    tree[e.country] ??= {};
    tree[e.country][e.state] ??= {};
    tree[e.country][e.state][e.city] ??= {};
    tree[e.country][e.state][e.city][e.campus] ??= [];
    tree[e.country][e.state][e.city][e.campus].push(e);
  }
  return tree;
}

/** Interactive dashboard grouped Country -> State/Province -> City -> Campus. */
export function RegionalDashboard({ entries }: { entries: RepEntry[] }) {
  const countryReps = new Map<string, RepEntry[]>();
  entries
    .filter((entry) => entry.role === "Country Representative")
    .forEach((entry) => {
      const current = countryReps.get(entry.country) || [];
      countryReps.set(entry.country, [...current, entry]);
    });
  const tree = buildTree(entries.filter((entry) => entry.role !== "Country Representative"));
  const countries = Array.from(new Set([...Object.keys(tree), ...countryReps.keys()])).sort();

  return (
    <Accordion type="multiple" className="w-full" defaultValue={countries.slice(0, 1)}>
      {countries.map((country) => {
        const countryTree = tree[country] || {};
        const states = Object.keys(countryTree).sort();
        const nestedCount = states.reduce(
          (sum, s) =>
            sum +
            Object.values(countryTree[s]).reduce(
              (a2, cityMap) => a2 + Object.values(cityMap).reduce((a3, arr) => a3 + arr.length, 0),
              0,
            ),
          0,
        );
        const countryCount = nestedCount + (countryReps.get(country)?.length || 0);
        return (
          <AccordionItem key={country} value={country} className="border-border">
            <AccordionTrigger className="text-base font-semibold hover:no-underline py-5">
              <span className="flex items-center gap-3">
                <MapPin size={16} className="text-accent flex-shrink-0" strokeWidth={1.5} aria-hidden="true" />
                {country}
                <span className="font-mono text-xs text-muted-foreground">({countryCount})</span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              {(countryReps.get(country) || []).length ? (
                <div className="pl-6 mb-5 border-l-[1px] border-border ml-2">
                  <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-3">
                    Country Representatives
                  </p>
                  <ul className="space-y-2">
                    {(countryReps.get(country) || []).map((entry, i) => (
                      <li key={`country-${i}`} className="flex items-center gap-2 text-sm">
                        {entry.image ? (
                          <img src={entry.image} alt="" className="h-6 w-6 rounded-full object-cover" />
                        ) : (
                          <User size={12} className="text-accent flex-shrink-0" aria-hidden="true" />
                        )}
                        <span className="font-medium">{entry.name}</span>
                        <span className="text-xs text-muted-foreground font-mono uppercase tracking-widest">
                          {entry.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="pl-6 space-y-5 border-l-[1px] border-border ml-2">
                {states.map((state) => (
                  <div key={state}>
                    <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-3">
                      {state}
                    </p>
                    <div className="space-y-4 pl-4">
                      {Object.keys(countryTree[state])
                        .sort()
                        .map((city) => (
                          <div key={city}>
                            <p className="text-sm font-semibold mb-2">{city}</p>
                            <div className="space-y-3 pl-4">
                              {Object.keys(countryTree[state][city])
                                .sort()
                                .map((campus) => (
                                  <div key={campus} className="border-l-2 border-accent/20 pl-4">
                                    <p className="text-xs text-muted-foreground font-mono mb-2">{campus}</p>
                                    <ul className="space-y-1.5">
                                      {countryTree[state][city][campus].map((entry, i) => (
                                        <li key={i} className="flex items-center gap-2 text-sm">
                                          <User size={12} className="text-accent flex-shrink-0" aria-hidden="true" />
                                          <span className="font-medium">{entry.name}</span>
                                          <span className="text-xs text-muted-foreground font-mono uppercase tracking-widest">
                                            {entry.role}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
