import {
  Cpu,
  FlaskConical,
  Globe2,
  GraduationCap,
  Handshake,
  HeartHandshake,
  type LucideIcon,
} from "lucide-react";

export const DEPARTMENT_ICON_KEYS = [
  "flask",
  "graduation",
  "globe",
  "cpu",
  "handshake",
  "heart",
] as const;

export type DepartmentIconKey = (typeof DEPARTMENT_ICON_KEYS)[number];

export const DEPARTMENT_ICONS: Record<DepartmentIconKey, LucideIcon> = {
  flask: FlaskConical,
  graduation: GraduationCap,
  globe: Globe2,
  cpu: Cpu,
  handshake: Handshake,
  heart: HeartHandshake,
};

export function departmentIcon(key: string | null | undefined): LucideIcon {
  return DEPARTMENT_ICONS[key as DepartmentIconKey] || FlaskConical;
}

export function isDepartmentIconKey(value: string): value is DepartmentIconKey {
  return (DEPARTMENT_ICON_KEYS as readonly string[]).includes(value);
}
