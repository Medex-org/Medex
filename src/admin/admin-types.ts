export type ContentStatus = "draft" | "published";

export interface MediaAsset {
  id: string;
  bucketPath?: string;
  fileName: string;
  type: string;
  sizeLabel: string;
  src: string;
  usedIn: string[];
  /** True for browser-only previews created during this session. */
  isLocal?: boolean;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  description: string;
  startDate: string;
  status: ContentStatus;
  lastUpdated: string;
  imageId: string | null;
  registrationUrl: string;
}

export interface NewsUpdate {
  id: string;
  title: string;
  category: string;
  body: string;
  date: string;
  status: ContentStatus;
  lastUpdated: string;
  imageId: string | null;
}

export type EventLocationType = "Virtual" | "In person" | "Hybrid";

export type ApplicationStatus = "new" | "reviewed" | "archived";

export interface JobApplication {
  id: string;
  name: string;
  email: string;
  position: string;
  department: string | null;
  message: string | null;
  portfolio_url: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  date: string;
  endDate: string;
  time: string;
  timezone: string;
  locationType: EventLocationType;
  location: string;
  description: string;
  status: ContentStatus;
  lastUpdated: string;
  registrationUrl: string;
  imageId: string | null;
  speakerName: string;
  speakerTitle: string;
  format: string;
  eventType: string;
  registrationOpen: boolean;
  priceAmount: number | null;
  currency: string;
  paymentEnabled: boolean;
  memberPriceAmount: number | null;
  memberFree: boolean;
  whoCanRegister: "everyone" | "members_only";
  registrationDeadline: string;
  seatLimit: number | null;
  certificateEnabled: boolean;
  recordingEnabled: boolean;
  joinLink: string;
  paymentInstructions: string;
  recordingUrl: string;
}

export type CourseInput = Omit<Course, "id" | "lastUpdated">;
export type NewsUpdateInput = Omit<NewsUpdate, "id" | "lastUpdated">;
export type EventInput = Omit<EventItem, "id" | "lastUpdated">;
export type MediaInput = Omit<MediaAsset, "id">;

export type AdminSection =
  | "overview"
  | "courses"
  | "news"
  | "events"
  | "registrations"
  | "payments"
  | "memberships"
  | "notifications"
  | "settings"
  | "media"
  | "achievements"
  | "news-highlights"
  | "webinars"
  | "banners"
  | "partners"
  | "officers"
  | "departments"
  | "site-structure"
  | "applications"
  | "preferences";

export type Achievement = {
  id: string;
  title: string;
  badge: string | null;
  description: string | null;
  image_path: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

export type NewsHighlight = {
  id: string;
  title: string;
  description: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

export type Webinar = {
  id: string;
  title: string;
  cadence: string | null;
  description: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

export type EventBanner = {
  id: string;
  label: string;
  href: string | null;
  image_path: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

export type Partner = {
  id: string;
  name: string;
  description: string | null;
  linkedin_url: string | null;
  image_path: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

export type ManagedContentType = "achievements" | "news-highlights" | "webinars" | "banners" | "partners" | "officers";

export interface ManagedContentItem {
  id: string;
  title: string;
  secondary: string;
  description: string;
  link: string;
  imagePath: string;
  sortOrder: number;
  scope?: "global" | "department";
  departmentSlug?: string | null;
  levelKey?: string | null;
  personKey?: string | null;
  supervisorKey?: string | null;
  isActive?: boolean;
}

export type AdminRepresentativeRole = "Country Representative" | "City Representative" | "Campus Ambassador";

export interface AdminDepartment {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  iconKey: string;
  link: string;
  linkLabel: string;
  imageId: string | null;
  sortOrder: number;
  isActive: boolean;
}

export type AdminDepartmentInput = Omit<AdminDepartment, "id">;

export interface AdminRepresentative {
  id: string;
  name: string;
  role: AdminRepresentativeRole;
  country: string;
  state: string;
  city: string;
  campus: string;
  imageId: string | null;
  sortOrder: number;
  isActive: boolean;
}

export type AdminRepresentativeInput = Omit<AdminRepresentative, "id">;

export interface AdminActionRequest {
  section: AdminSection;
  kind: "create" | "edit";
  id?: string;
  nonce: number;
}

export interface RegistrationRecord {
  id: string;
  registration_code: string;
  event_id: string;
  user_id: string;
  name: string;
  email: string;
  whatsapp_contact: string;
  campus: string;
  country: string;
  city: string;
  amount_due: number;
  currency: string;
  payment_status: "not_required" | "pending" | "approved" | "rejected";
  transaction_id: string | null;
  payment_proof_path: string | null;
  status: "pending" | "approved" | "rejected";
  approved_at: string | null;
  created_at: string;
  event_title?: string;
}

export interface MembershipApplicationRecord {
  id: string;
  application_code: string;
  user_id: string;
  name: string;
  email: string;
  whatsapp_contact: string;
  campus: string;
  country: string;
  city: string;
  amount_due: number;
  currency: string;
  payment_status: "pending" | "approved" | "rejected";
  transaction_id: string | null;
  payment_proof_path: string | null;
  status: "pending" | "approved" | "rejected";
  approved_at: string | null;
  created_at: string;
}

export interface MembershipPeriodRecord {
  id: string;
  member_code: string;
  user_id: string;
  application_id: string | null;
  start_date: string;
  expiry_date: string;
  status: string;
  created_at: string;
}

