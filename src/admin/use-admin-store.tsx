import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import type {
  AdminDepartment,
  AdminDepartmentInput,
  AdminRepresentative,
  AdminRepresentativeInput,
  Course,
  CourseInput,
  EventInput,
  EventItem,
  MediaAsset,
  MediaInput,
  NewsUpdate,
  NewsUpdateInput,
  ManagedContentItem,
  ManagedContentType,
  JobApplication,
  ApplicationStatus,
} from "./admin-types";
import { formatFileSize, formatSupabaseError } from "./admin-utils";
import { formatUploadError, resolveMimeType, validateUpload } from "./media-utils";
import {
  DEPARTMENT_SYNC_MARKER,
  ROSTER_SYNC_MARKER,
  STATIC_ROSTER,
  isRosterMarker,
  rosterKey,
} from "@/data/leadership";
import { DEPARTMENT_ROSTERS, departmentRosterKey } from "@/data/department-roster";
import { useAuth } from "./auth/AuthProvider";

interface AdminStoreValue {
  courses: Course[];
  news: NewsUpdate[];
  events: EventItem[];
  media: MediaAsset[];
  applications: JobApplication[];
  siteDepartments: AdminDepartment[];
  siteRepresentatives: AdminRepresentative[];
  loading: boolean;
  createCourse: (input: CourseInput) => Promise<void>;
  updateCourse: (id: string, patch: CourseInput) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;
  toggleCourseStatus: (id: string) => Promise<void>;
  createNews: (input: NewsUpdateInput) => Promise<void>;
  updateNews: (id: string, patch: NewsUpdateInput) => Promise<void>;
  deleteNews: (id: string) => Promise<void>;
  toggleNewsStatus: (id: string) => Promise<void>;
  createEvent: (input: EventInput) => Promise<void>;
  updateEvent: (id: string, patch: EventInput) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  toggleEventStatus: (id: string) => Promise<void>;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  deleteApplication: (id: string) => Promise<void>;
  addMedia: (input: MediaInput) => Promise<void>;
  removeMedia: (id: string) => Promise<void>;
  uploadMedia: (file: File) => Promise<MediaAsset>;
  uploadMediaFiles: (files: File[]) => Promise<MediaAsset[]>;
  refresh: () => Promise<void>;
  managedContent: Record<ManagedContentType, ManagedContentItem[]>;
  leadershipSynced: boolean;
  departmentsSynced: boolean;
  createManagedContent: (type: ManagedContentType, item: Omit<ManagedContentItem, "id">) => Promise<void>;
  updateManagedContent: (type: ManagedContentType, id: string, item: Omit<ManagedContentItem, "id">) => Promise<void>;
  reorderManagedContent: (type: ManagedContentType, orderedIds: string[], startAt?: number) => Promise<void>;
  deleteManagedContent: (type: ManagedContentType, id: string) => Promise<void>;
  createDepartment: (input: AdminDepartmentInput) => Promise<void>;
  updateDepartment: (id: string, input: AdminDepartmentInput) => Promise<void>;
  setDepartmentActive: (id: string, isActive: boolean) => Promise<void>;
  reorderDepartments: (orderedIds: string[]) => Promise<void>;
  createRepresentative: (input: AdminRepresentativeInput) => Promise<void>;
  updateRepresentative: (id: string, input: AdminRepresentativeInput) => Promise<void>;
  setRepresentativeActive: (id: string, isActive: boolean) => Promise<void>;
  reorderRepresentatives: (orderedIds: string[]) => Promise<void>;
  syncLeadershipRoster: () => Promise<{ inserted: number; alreadySynced: boolean }>;
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null);

function getPublicUrl(bucketPath: string | null): string | null {
  if (!bucketPath) return null;
  const { data } = supabase.storage.from('media').getPublicUrl(bucketPath);
  return data.publicUrl;
}

function newStorageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function AdminStoreProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [news, setNews] = useState<NewsUpdate[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [siteDepartments, setSiteDepartments] = useState<AdminDepartment[]>([]);
  const [siteRepresentatives, setSiteRepresentatives] = useState<AdminRepresentative[]>([]);
  const [loading, setLoading] = useState(true);
  const [managedContent, setManagedContent] = useState<Record<ManagedContentType, ManagedContentItem[]>>({
    achievements: [], "news-highlights": [], webinars: [], banners: [], partners: [], officers: [],
  });
  const [leadershipSynced, setLeadershipSynced] = useState(false);
  const [departmentsSynced, setDepartmentsSynced] = useState(false);
  const rosterSyncInFlight = useRef<Promise<{ inserted: number; alreadySynced: boolean }> | null>(null);

  const managedTables: Record<ManagedContentType, string> = {
    achievements: "achievements",
    "news-highlights": "news_highlights",
    webinars: "webinars",
    banners: "event_banners",
    partners: "partners",
    officers: "global_officers",
  };

  const uploadOne = async (file: File): Promise<MediaAsset> => {
    const validationError = validateUpload(file);
    if (validationError) throw new Error(validationError);
    const mimeType = resolveMimeType(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const bucketPath = `uploads/${newStorageId()}-${safeName}`;
    const upload = await supabase.storage.from("media").upload(bucketPath, file, {
      contentType: mimeType,
      upsert: false,
    });
    if (upload.error) throw new Error(formatUploadError(upload.error));
    const { data, error } = await supabase.from("media").insert({
      file_name: file.name,
      bucket_path: bucketPath,
      mime_type: mimeType,
      size_bytes: file.size,
      uploaded_by: profile?.id || null,
      used_in: [],
    }).select("id").single();
    if (error) {
      await supabase.storage.from("media").remove([bucketPath]);
      throw new Error(formatUploadError(error));
    }
    return {
      id: data.id,
      bucketPath,
      fileName: file.name,
      type: mimeType,
      sizeLabel: formatFileSize(file.size),
      src: getPublicUrl(bucketPath) || "",
      usedIn: [],
      isLocal: false,
    };
  };

  const uploadMediaFiles = async (files: File[]): Promise<MediaAsset[]> => {
    const uploaded: MediaAsset[] = [];
    const failures: string[] = [];
    for (const file of files) {
      try {
        uploaded.push(await uploadOne(file));
      } catch (error) {
        failures.push(`${file.name}: ${formatUploadError(error)}`);
      }
    }
    if (uploaded.length) await fetchAll();
    if (failures.length) throw new Error(failures.join(" · "));
    return uploaded;
  };

  const uploadMedia = async (file: File): Promise<MediaAsset> => {
    const [asset] = await uploadMediaFiles([file]);
    return asset;
  };

  const fetchAll = async () => {
    setLoading(true);
    const [coursesRes, newsRes, eventsRes, mediaRes, applicationsRes, ...otherResults] = await Promise.all([
      supabase.from('courses').select('*').order('created_at', { ascending: false }),
      supabase.from('news_updates').select('*').order('created_at', { ascending: false }),
      supabase.from('events').select('*').order('date', { ascending: true }),
      supabase.from('media').select('*').order('created_at', { ascending: false }),
      supabase.from('applications').select('*').order('created_at', { ascending: false }),
      ...Object.values(managedTables).map((table) => supabase.from(table).select('*').order('sort_order')),
      supabase.from('departments').select('*').order('sort_order'),
      supabase.from('regional_representatives').select('*').order('sort_order'),
      supabase.from('event_private_settings').select('*'),
    ]);
    const managedResults = otherResults.slice(0, Object.keys(managedTables).length);
    const departmentsRes = otherResults[managedResults.length];
    const representativesRes = otherResults[managedResults.length + 1];
    const eventPrivateRes = otherResults[managedResults.length + 2];
    const privateMap = new Map<string, any>((eventPrivateRes?.data || []).map((r:any)=>[r.event_id,r]));

    const mediaMap = new Map<string, MediaAsset>();
    (mediaRes.data || []).forEach((m: any) => {
      mediaMap.set(m.id, {
        id: m.id,
        bucketPath: m.bucket_path,
        fileName: m.file_name,
        type: m.mime_type || '',
        sizeLabel: m.size_bytes ? formatFileSize(Number(m.size_bytes)) : '',
        src: getPublicUrl(m.bucket_path) || '',
        usedIn: [],
        isLocal: false,
      });
    });
    setMedia(Array.from(mediaMap.values()));
    const mediaIdForPath = (path: string | null) =>
      path ? Array.from(mediaMap.values()).find((asset) => asset.bucketPath === path)?.id || path : null;
    const references = new Map<string, string[]>();
    const addReference = (path: string | null, label: string) => {
      if (!path) return;
      const asset = Array.from(mediaMap.values()).find((entry) => entry.id === path || entry.bucketPath === path);
      if (!asset) return;
      const current = references.get(asset.id) || [];
      references.set(asset.id, [...current, label]);
    };
    (coursesRes.data || []).forEach((item: any) => addReference(item.image_path, `Course: ${item.title}`));
    (newsRes.data || []).forEach((item: any) => addReference(item.image_path, `News: ${item.title}`));
    (eventsRes.data || []).forEach((item: any) => addReference(item.image_path, `Event: ${item.title}`));
    managedResults.forEach((result, index) => (result.data || []).forEach((item: any) => addReference(item.image_path, `${Object.keys(managedTables)[index]}: ${item.title || item.label || item.name}`)));
    (departmentsRes?.data || []).forEach((item: any) => addReference(item.image_path, `Department: ${item.name}`));
    (representativesRes?.data || []).forEach((item: any) => addReference(item.image_path, `Representative: ${item.name}`));
    mediaMap.forEach((asset) => { asset.usedIn = references.get(asset.id) || []; });

    setCourses((coursesRes.data || []).map((c: any) => ({
      id: c.id,
      title: c.title,
      category: c.category || '',
      description: c.description || '',
      startDate: c.start_date || '',
      status: c.status,
      lastUpdated: c.updated_at || c.created_at,
      imageId: mediaIdForPath(c.image_path),
      registrationUrl: c.registration_url || '',
    })));

    setNews((newsRes.data || []).map((n: any) => ({
      id: n.id,
      title: n.title,
      category: n.category || '',
      body: n.body || '',
      date: n.date || '',
      status: n.status,
      lastUpdated: n.updated_at || n.created_at,
      imageId: mediaIdForPath(n.image_path),
    })));

    setEvents((eventsRes.data || []).map((e: any) => {
      const priv = privateMap.get(e.id) || {};
      return {
        id: e.id,
        title: e.title,
        slug: e.slug || '',
        category: e.category || '',
        date: e.date || '',
        endDate: e.end_date || '',
        time: e.time || '',
        timezone: e.timezone || '',
        locationType: e.location_type,
        location: e.location || '',
        description: e.description || '',
        status: e.status,
        lastUpdated: e.updated_at || e.created_at,
        registrationUrl: e.registration_url || '',
        imageId: mediaIdForPath(e.image_path),
        speakerName: e.speaker_name || '',
        speakerTitle: e.speaker_title || '',
        format: e.format || '',
        eventType: e.event_type || '',
        registrationOpen: Boolean(e.registration_open),
        priceAmount: e.price_amount === null || e.price_amount === undefined ? null : Number(e.price_amount),
        currency: e.currency || 'PKR',
        paymentEnabled: Boolean(e.payment_enabled),
        memberPriceAmount: e.member_price_amount === null || e.member_price_amount === undefined ? null : Number(e.member_price_amount),
        memberFree: Boolean(e.member_free),
        whoCanRegister: e.who_can_register === 'members_only' ? 'members_only' : 'everyone',
        registrationDeadline: e.registration_deadline || '',
        seatLimit: e.seat_limit === null || e.seat_limit === undefined ? null : Number(e.seat_limit),
        certificateEnabled: Boolean(e.certificate_enabled),
        recordingEnabled: Boolean(e.recording_enabled),
        joinLink: priv.join_link || '',
        paymentInstructions: priv.payment_instructions || '',
        recordingUrl: priv.recording_url || '',
      };
    }));

    setApplications((applicationsRes.data || []).map((a: any) => ({
      id: a.id,
      name: a.name,
      email: a.email,
      position: a.position,
      department: a.department || null,
      message: a.message || null,
      portfolio_url: a.portfolio_url || null,
      status: a.status || 'new',
      created_at: a.created_at,
      updated_at: a.updated_at || a.created_at,
    })));
    setSiteDepartments((departmentsRes?.data || []).map((d: any) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      shortName: d.short_name || d.name,
      tagline: d.tagline || "",
      description: d.description || "",
      iconKey: d.icon_key || "flask",
      link: d.link || "",
      linkLabel: d.link_label || "",
      imageId: mediaIdForPath(d.image_path),
      sortOrder: d.sort_order || 0,
      isActive: d.is_active !== false,
    })));
    setSiteRepresentatives((representativesRes?.data || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      role: r.role === "Country Representative" || r.role === "Campus Ambassador" ? r.role : "City Representative",
      country: r.country || "",
      state: r.state || "",
      city: r.city || "",
      campus: r.campus || "",
      imageId: mediaIdForPath(r.image_path),
      sortOrder: r.sort_order || 0,
      isActive: r.is_active !== false,
    })));

    const managedTypes = Object.keys(managedTables) as ManagedContentType[];
    const officerIndex = managedTypes.indexOf("officers");
    const officerRows = managedResults[officerIndex]?.data || [];
    setLeadershipSynced(officerRows.some((item) => item.name === ROSTER_SYNC_MARKER));
    setDepartmentsSynced(officerRows.some((item) => item.name === DEPARTMENT_SYNC_MARKER));
    const nextManaged = {} as Record<ManagedContentType, ManagedContentItem[]>;
    managedTypes.forEach((type, index) => {
      nextManaged[type] = (managedResults[index]?.data || [])
        .filter((item: any) => type !== "officers" || !isRosterMarker(item.name))
        .map((item: any) => ({
          id: item.id,
          title: item.title || item.label || item.name || "",
          secondary: item.badge || item.cadence || item.role || (type === "partners" ? item.linkedin_url : "") || "",
          description: item.description || item.intro || "",
          link: item.href || item.linkedin_url || "",
          imagePath: mediaIdForPath(item.image_path) || "",
          sortOrder: item.sort_order || 0,
          scope: item.scope === "department" ? "department" : "global",
          departmentSlug: item.department_slug || null,
          levelKey: item.level_key || null,
          personKey: item.person_key || null,
          supervisorKey: item.supervisor_key || null,
          isActive: item.is_active !== false,
        }));
    });
    setManagedContent(nextManaged);

    setLoading(false);
  };

  const managedPayload = (type: ManagedContentType, item: Omit<ManagedContentItem, "id">): Record<string, string | number | boolean | null> => {
    const selectedMedia = media.find((asset) => asset.id === item.imagePath);
    const imagePath = selectedMedia?.bucketPath || item.imagePath || null;
    const sortOrder = item.sortOrder;
    if (type === "achievements") {
      return {
        sort_order: sortOrder,
        image_path: imagePath,
        title: item.title,
        badge: item.secondary || null,
        description: item.description,
      };
    }
    if (type === "news-highlights") {
      return { sort_order: sortOrder, title: item.title, description: item.description };
    }
    if (type === "webinars") {
      return {
        sort_order: sortOrder,
        title: item.title,
        cadence: item.secondary || null,
        description: item.description,
      };
    }
    if (type === "banners") {
      return { sort_order: sortOrder, image_path: imagePath, label: item.title, href: item.link || null };
    }
    if (type === "partners") {
      return {
        sort_order: sortOrder,
        image_path: imagePath,
        name: item.title,
        description: item.description,
        linkedin_url: item.link || null,
      };
    }
    if (type === "officers") {
      return {
        sort_order: sortOrder,
        image_path: imagePath,
        name: item.title,
        role: item.secondary,
        intro: item.description,
        linkedin_url: item.link || null,
        scope: item.scope || "global",
        department_slug: item.departmentSlug || null,
        level_key: item.levelKey || null,
        person_key: item.personKey || rosterKey(item.title, item.secondary),
        supervisor_key: item.supervisorKey || null,
        is_active: item.isActive !== false,
      };
    }
    return { sort_order: sortOrder, image_path: imagePath, title: item.title, description: item.description };
  };

  const siteImagePath = (imageId: string | null) =>
    imageId ? media.find((asset) => asset.id === imageId)?.bucketPath || imageId : null;

  const departmentPayload = (item: AdminDepartmentInput): Record<string, string | number | boolean | null> => ({
    slug: item.slug,
    name: item.name,
    short_name: item.shortName,
    tagline: item.tagline,
    description: item.description,
    icon_key: item.iconKey,
    link: item.link || null,
    link_label: item.linkLabel || null,
    image_path: siteImagePath(item.imageId),
    sort_order: item.sortOrder,
    is_active: item.isActive,
  });

  const representativePayload = (item: AdminRepresentativeInput): Record<string, string | number | boolean | null> => ({
    name: item.name,
    role: item.role,
    country: item.country,
    state: item.state,
    city: item.city,
    campus: item.campus,
    image_path: siteImagePath(item.imageId),
    sort_order: item.sortOrder,
    is_active: item.isActive,
  });

  const throwIfError = (error: unknown) => {
    if (error) throw new Error(formatSupabaseError(error));
  };

  const timestamp = () => new Date().toISOString();

  const createManagedContent = async (type: ManagedContentType, item: Omit<ManagedContentItem, "id">) => {
    const { error } = await supabase.from(managedTables[type]).insert(managedPayload(type, item) as never);
    throwIfError(error);
    await fetchAll();
  };

  const updateManagedContent = async (type: ManagedContentType, id: string, item: Omit<ManagedContentItem, "id">) => {
    const { error } = await supabase
      .from(managedTables[type])
      .update({ ...managedPayload(type, item), updated_at: timestamp() } as never)
      .eq("id", id);
    throwIfError(error);
    await fetchAll();
  };

  const reorderManagedContent = async (type: ManagedContentType, orderedIds: string[], startAt = 0) => {
    const results = await Promise.all(
      orderedIds.map((id, index) =>
        supabase
          .from(managedTables[type])
          .update({ sort_order: startAt + index, updated_at: timestamp() } as never)
          .eq("id", id),
      ),
    );
    throwIfError(results.find((result) => result.error)?.error ?? null);
    await fetchAll();
  };

  const deleteManagedContent = async (type: ManagedContentType, id: string) => {
    const { error } = await supabase.from(managedTables[type]).delete().eq("id", id);
    throwIfError(error);
    await fetchAll();
  };

  const createDepartment = async (input: AdminDepartmentInput) => {
    const { error } = await supabase.from("departments").insert(departmentPayload(input) as never);
    throwIfError(error);
    await fetchAll();
  };

  const updateDepartment = async (id: string, input: AdminDepartmentInput) => {
    const { error } = await supabase
      .from("departments")
      .update({ ...departmentPayload(input), updated_at: timestamp() } as never)
      .eq("id", id);
    throwIfError(error);
    await fetchAll();
  };

  const setDepartmentActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from("departments")
      .update({ is_active: isActive, updated_at: timestamp() } as never)
      .eq("id", id);
    throwIfError(error);
    await fetchAll();
  };

  const reorderDepartments = async (orderedIds: string[]) => {
    const results = await Promise.all(orderedIds.map((id, index) =>
      supabase.from("departments").update({ sort_order: index, updated_at: timestamp() } as never).eq("id", id),
    ));
    throwIfError(results.find((result) => result.error)?.error ?? null);
    await fetchAll();
  };

  const createRepresentative = async (input: AdminRepresentativeInput) => {
    const { error } = await supabase.from("regional_representatives").insert(representativePayload(input) as never);
    throwIfError(error);
    await fetchAll();
  };

  const updateRepresentative = async (id: string, input: AdminRepresentativeInput) => {
    const { error } = await supabase
      .from("regional_representatives")
      .update({ ...representativePayload(input), updated_at: timestamp() } as never)
      .eq("id", id);
    throwIfError(error);
    await fetchAll();
  };

  const setRepresentativeActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from("regional_representatives")
      .update({ is_active: isActive, updated_at: timestamp() } as never)
      .eq("id", id);
    throwIfError(error);
    await fetchAll();
  };

  const reorderRepresentatives = async (orderedIds: string[]) => {
    const results = await Promise.all(orderedIds.map((id, index) =>
      supabase.from("regional_representatives").update({ sort_order: index, updated_at: timestamp() } as never).eq("id", id),
    ));
    throwIfError(results.find((result) => result.error)?.error ?? null);
    await fetchAll();
  };

  const syncLeadershipRoster = () => {
    if (rosterSyncInFlight.current) return rosterSyncInFlight.current;
    const run = (async () => {
      const { data, error } = await supabase
        .from("global_officers")
        .select("name,role,scope,department_slug");
      throwIfError(error);
      const rows = data || [];
      const globalSynced = rows.some((row) => row.name === ROSTER_SYNC_MARKER);
      const departmentsSynced = rows.some((row) => row.name === DEPARTMENT_SYNC_MARKER);
      let inserted = 0;

      if (!globalSynced) {
        const existing = new Set(
          rows
            .filter((row) => row.scope !== "department" && !isRosterMarker(row.name))
            .map((row) => rosterKey(row.name, row.role)),
        );
        const missing = STATIC_ROSTER.filter((row) => !existing.has(rosterKey(row.name, row.role)));
        if (missing.length) {
          const { error: insertError } = await supabase.from("global_officers").insert(
            missing.map((row) => ({
              name: row.name,
              role: row.role,
              intro: row.intro || null,
              linkedin_url: null,
              image_path: null,
              sort_order: row.sortOrder,
              scope: "global",
              person_key: rosterKey(row.name, row.role),
              is_active: true,
            })) as never,
          );
          throwIfError(insertError);
          inserted += missing.length;
        }

        const { error: markerError } = await supabase.from("global_officers").insert({
          name: ROSTER_SYNC_MARKER,
          role: "system",
          intro: "Internal marker used to keep the leadership roster in sync.",
          linkedin_url: null,
          image_path: null,
          sort_order: -1,
          scope: "global",
          level_key: "system",
        } as never);
        throwIfError(markerError);
      }

      if (!departmentsSynced) {
        const existingDepartmentRows = new Set(
          rows
            .filter((row) => row.scope === "department")
            .map((row) => departmentRosterKey(row.department_slug, row.name, row.role)),
        );
        const missingDepartmentRows = Object.entries(DEPARTMENT_ROSTERS).flatMap(([slug, people]) =>
          people
            .filter((person) => !existingDepartmentRows.has(departmentRosterKey(slug, person.name, person.role)))
            .map((person) => ({
              name: person.name,
              role: person.role,
              intro: person.intro || null,
              linkedin_url: person.linkedinUrl || null,
              image_path: null,
              sort_order: person.sortOrder,
              scope: "department",
              department_slug: slug,
              level_key: person.levelKey,
              person_key: person.personKey,
              supervisor_key: person.supervisorKey || null,
              is_active: true,
            })),
        );

        if (missingDepartmentRows.length) {
          const { error: insertError } = await supabase
            .from("global_officers")
            .insert(missingDepartmentRows as never);
          throwIfError(insertError);
          inserted += missingDepartmentRows.length;
        }

        const { error: markerError } = await supabase.from("global_officers").insert({
          name: DEPARTMENT_SYNC_MARKER,
          role: "system",
          intro: "Internal marker used to keep department teams in sync.",
          linkedin_url: null,
          image_path: null,
          sort_order: -2,
          scope: "department",
          level_key: "system",
        } as never);
        throwIfError(markerError);
      }

      await fetchAll();
      return { inserted, alreadySynced: globalSynced && departmentsSynced };
    })();
    rosterSyncInFlight.current = run.finally(() => {
      rosterSyncInFlight.current = null;
    });
    return rosterSyncInFlight.current;
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const createCourse = async (input: CourseInput) => {
    const imagePath = media.find((asset) => asset.id === input.imageId)?.bucketPath || input.imageId;
    const { error } = await supabase.from('courses').insert({
      title: input.title,
      category: input.category,
      description: input.description,
      start_date: input.startDate || null,
      status: input.status,
      image_path: imagePath,
      registration_url: input.registrationUrl || null,
      created_by: profile?.id,
    });
    throwIfError(error);
    await fetchAll();
  };

  const updateCourse = async (id: string, patch: CourseInput) => {
    const imagePath = media.find((asset) => asset.id === patch.imageId)?.bucketPath || patch.imageId;
    const { error } = await supabase.from('courses').update({
      title: patch.title,
      category: patch.category,
      description: patch.description,
      start_date: patch.startDate || null,
      status: patch.status,
      image_path: imagePath,
      registration_url: patch.registrationUrl || null,
      updated_at: timestamp(),
    }).eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const deleteCourse = async (id: string) => {
    const { error } = await supabase.from('courses').delete().eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const toggleCourseStatus = async (id: string) => {
    const course = courses.find(c => c.id === id);
    if (!course) return;
    const { error } = await supabase.from('courses').update({ status: course.status === 'published' ? 'draft' : 'published', updated_at: timestamp() }).eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const createNews = async (input: NewsUpdateInput) => {
    const imagePath = media.find((asset) => asset.id === input.imageId)?.bucketPath || input.imageId;
    const { error } = await supabase.from('news_updates').insert({
      title: input.title,
      category: input.category,
      body: input.body,
      date: input.date || null,
      status: input.status,
      image_path: imagePath,
      created_by: profile?.id,
    });
    throwIfError(error);
    await fetchAll();
  };

  const updateNews = async (id: string, patch: NewsUpdateInput) => {
    const imagePath = media.find((asset) => asset.id === patch.imageId)?.bucketPath || patch.imageId;
    const { error } = await supabase.from('news_updates').update({
      title: patch.title,
      category: patch.category,
      body: patch.body,
      date: patch.date || null,
      status: patch.status,
      image_path: imagePath,
      updated_at: timestamp(),
    }).eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const deleteNews = async (id: string) => {
    const { error } = await supabase.from('news_updates').delete().eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const toggleNewsStatus = async (id: string) => {
    const item = news.find(n => n.id === id);
    if (!item) return;
    const { error } = await supabase.from('news_updates').update({ status: item.status === 'published' ? 'draft' : 'published', updated_at: timestamp() }).eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const createEvent = async (input: EventInput) => {
    const imagePath = media.find((asset) => asset.id === input.imageId)?.bucketPath || input.imageId;
    const { data, error } = await supabase.from('events').insert({
      title: input.title,
      slug: input.slug || null,
      category: input.category,
      date: input.date || null,
      end_date: input.endDate || null,
      time: input.time || null,
      timezone: input.timezone,
      location_type: input.locationType,
      location: input.location,
      description: input.description,
      status: input.status,
      registration_url: input.registrationUrl || null,
      image_path: imagePath,
      created_by: profile?.id,
      speaker_name: input.speakerName || null,
      speaker_title: input.speakerTitle || null,
      format: input.format || null,
      event_type: input.eventType || null,
      registration_open: input.registrationOpen,
      price_amount: input.priceAmount,
      currency: input.currency || 'PKR',
      payment_enabled: input.paymentEnabled,
      member_price_amount: input.memberPriceAmount,
      member_free: input.memberFree,
      who_can_register: input.whoCanRegister,
      registration_deadline: input.registrationDeadline || null,
      seat_limit: input.seatLimit,
      certificate_enabled: input.certificateEnabled,
      recording_enabled: input.recordingEnabled,
    }).select('id').single();
    throwIfError(error);
    if (data?.id) {
      const { error: pErr } = await supabase.from('event_private_settings').upsert({
        event_id: data.id,
        join_link: input.joinLink || null,
        payment_instructions: input.paymentInstructions || null,
        recording_url: input.recordingUrl || null,
        updated_at: timestamp(),
      }, { onConflict: 'event_id' });
      throwIfError(pErr);
    }
    await fetchAll();
  };

  const updateEvent = async (id: string, patch: EventInput) => {
    const imagePath = media.find((asset) => asset.id === patch.imageId)?.bucketPath || patch.imageId;
    const { error } = await supabase.from('events').update({
      title: patch.title,
      slug: patch.slug || null,
      category: patch.category,
      date: patch.date || null,
      end_date: patch.endDate || null,
      time: patch.time || null,
      timezone: patch.timezone,
      location_type: patch.locationType,
      location: patch.location,
      description: patch.description,
      status: patch.status,
      registration_url: patch.registrationUrl || null,
      image_path: imagePath,
      speaker_name: patch.speakerName || null,
      speaker_title: patch.speakerTitle || null,
      format: patch.format || null,
      event_type: patch.eventType || null,
      registration_open: patch.registrationOpen,
      price_amount: patch.priceAmount,
      currency: patch.currency || 'PKR',
      payment_enabled: patch.paymentEnabled,
      member_price_amount: patch.memberPriceAmount,
      member_free: patch.memberFree,
      who_can_register: patch.whoCanRegister,
      registration_deadline: patch.registrationDeadline || null,
      seat_limit: patch.seatLimit,
      certificate_enabled: patch.certificateEnabled,
      recording_enabled: patch.recordingEnabled,
      updated_at: timestamp(),
    }).eq('id', id);
    throwIfError(error);
    const { error: pErr } = await supabase.from('event_private_settings').upsert({
      event_id: id,
      join_link: patch.joinLink || null,
      payment_instructions: patch.paymentInstructions || null,
      recording_url: patch.recordingUrl || null,
      updated_at: timestamp(),
    }, { onConflict: 'event_id' });
    throwIfError(pErr);
    await fetchAll();
  };

  const deleteEvent = async (id: string) => {
    const { error } = await supabase.from('events').delete().eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const toggleEventStatus = async (id: string) => {
    const event = events.find(e => e.id === id);
    if (!event) return;
    const { error } = await supabase.from('events').update({ status: event.status === 'published' ? 'draft' : 'published', updated_at: timestamp() }).eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const updateApplicationStatus = async (id: string, status: ApplicationStatus) => {
    const { error } = await supabase.from('applications').update({ status, updated_at: timestamp() }).eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const deleteApplication = async (id: string) => {
    const { error } = await supabase.from('applications').delete().eq('id', id);
    throwIfError(error);
    await fetchAll();
  };

  const addMedia = async (input: MediaInput) => {
    // For now just refresh - actual upload handled separately
    await fetchAll();
  };

  const removeMedia = async (id: string) => {
    const asset = media.find((item) => item.id === id);
    if (asset?.bucketPath) {
      const { error } = await supabase.storage.from("media").remove([asset.bucketPath]);
      if (error) throw new Error(formatUploadError(error));
    }
    const { error } = await supabase.from('media').delete().eq('id', id);
    if (error) throw new Error(formatSupabaseError(error));
    await fetchAll();
  };

  const value = useMemo<AdminStoreValue>(() => ({
    courses, news, events, media, applications, siteDepartments, siteRepresentatives, loading,
    createCourse, updateCourse, deleteCourse, toggleCourseStatus,
    createNews, updateNews, deleteNews, toggleNewsStatus,
    createEvent, updateEvent, deleteEvent, toggleEventStatus,
    updateApplicationStatus, deleteApplication,
    addMedia, removeMedia, refresh: fetchAll, managedContent, leadershipSynced, departmentsSynced,
    createManagedContent, updateManagedContent, reorderManagedContent, deleteManagedContent,
    createDepartment, updateDepartment, setDepartmentActive, reorderDepartments,
    createRepresentative, updateRepresentative, setRepresentativeActive, reorderRepresentatives,
    uploadMedia, uploadMediaFiles, syncLeadershipRoster,
  }), [courses, news, events, media, applications, siteDepartments, siteRepresentatives, loading, managedContent, leadershipSynced, departmentsSynced]);

  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>;
}

export function useAdminStore(): AdminStoreValue {
  const context = useContext(AdminStoreContext);
  if (!context) throw new Error('useAdminStore must be used inside AdminStoreProvider');
  return context;
}
