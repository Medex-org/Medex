export interface MedxEvent {
  id: string;
  title: string;
  subtitle: string;
  speaker: string;
  speakerTitle: string;
  date: string;
  displayDate: string;
  time: string;
  format: string;
  description: string;
  image: string;
  registrationUrl: string;
  status: "upcoming" | "past";
}

export const events: MedxEvent[] = [
  {
    id: "conjunctivitis-dec-22-2026",
    title: "Conjunctivitis",
    subtitle: "A common eye condition often mistaken for dust allergy",
    speaker: "Dr Saniya Seher",
    speakerTitle:
      "Consultant Ophthalmologist FCPS, Aga Khan University Hospital, FRCS Glasgow",
    date: "2026-12-22",
    displayDate: "22 December 2026, Tuesday",
    time: "9:30 PM PKT",
    format: "Online Session",
    description: "Not every red eye is just dust. Let's uncover the real cause.",
    image: "/events/conjunctivitis-dec-22-2026.jpg",
    registrationUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSf-IjzYxNU0SQNcXw-pgiZO72E-kR1YNfyMFEb1gEnfujfC5A/viewform",
    status: "upcoming",
  },
];

function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getNextUpcomingEvent(
  list: MedxEvent[],
  now: Date = new Date(),
): MedxEvent | null {
  const today = startOfDay(now).getTime();
  const upcoming = list
    .filter((event) => {
      if (event.status !== "upcoming") return false;
      const eventDate = parseDateOnly(event.date);
      if (!eventDate) return false;
      return eventDate.getTime() >= today;
    })
    .sort((a, b) => {
      const aDate = parseDateOnly(a.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bDate = parseDateOnly(b.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return aDate - bDate;
    });

  return upcoming[0] ?? null;
}
