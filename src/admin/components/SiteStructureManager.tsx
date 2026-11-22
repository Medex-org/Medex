import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DEPARTMENT_ICON_KEYS } from "@/data/department-icons";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from "lucide-react";
import type {
  AdminDepartmentInput,
  AdminRepresentativeInput,
  AdminRepresentativeRole,
} from "../admin-types";
import { AdminEmptyState } from "./AdminEmptyState";
import { AdminFormDialog } from "./AdminFormDialog";
import { AdminPageHeader } from "./AdminPageHeader";
import { DemoMediaPicker } from "./DemoMediaPicker";
import { useAdminStore } from "../use-admin-store";

const ROLE_OPTIONS: AdminRepresentativeRole[] = [
  "Country Representative",
  "City Representative",
  "Campus Ambassador",
];

const ICON_LABELS: Record<string, string> = {
  flask: "Flask / Research",
  graduation: "Graduation / Education",
  globe: "Globe / Exchange",
  cpu: "Chip / Technology",
  handshake: "Handshake / Partnerships",
  heart: "Heart / Wellbeing",
};

const RESERVED_SLUGS = [
  "about",
  "admin",
  "city-reps",
  "education",
  "events",
  "join",
  "medical-exchange",
  "medx-minds",
  "partnerships",
  "research",
  "technology",
  "team",
  "updates",
];

type Tab = "departments" | "representatives";

type PendingAction = {
  kind: Tab;
  id: string;
  label: string;
  isActive: boolean;
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function SiteStructureManager() {
  const {
    media,
    siteDepartments,
    siteRepresentatives,
    createDepartment,
    updateDepartment,
    setDepartmentActive,
    reorderDepartments,
    createRepresentative,
    updateRepresentative,
    setRepresentativeActive,
    reorderRepresentatives,
  } = useAdminStore();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("departments");
  const [departmentOpen, setDepartmentOpen] = useState(false);
  const [departmentEditing, setDepartmentEditing] = useState<string | null>(null);
  const [representativeOpen, setRepresentativeOpen] = useState(false);
  const [representativeEditing, setRepresentativeEditing] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [saving, setSaving] = useState(false);
  const [departmentForm, setDepartmentForm] = useState<AdminDepartmentInput>({
    slug: "",
    name: "",
    shortName: "",
    tagline: "",
    description: "",
    iconKey: "flask",
    link: "",
    linkLabel: "",
    imageId: null,
    sortOrder: 0,
    isActive: true,
  });
  const [representativeForm, setRepresentativeForm] = useState<AdminRepresentativeInput>({
    name: "",
    role: "City Representative",
    country: "",
    state: "",
    city: "",
    campus: "",
    imageId: null,
    sortOrder: 0,
    isActive: true,
  });

  const orderedDepartments = [...siteDepartments].sort((a, b) => a.sortOrder - b.sortOrder);
  const orderedRepresentatives = [...siteRepresentatives].sort((a, b) => a.sortOrder - b.sortOrder);

  const openDepartmentCreate = () => {
    setDepartmentEditing(null);
    setDepartmentForm({
      slug: "",
      name: "",
      shortName: "",
      tagline: "",
      description: "",
      iconKey: "flask",
      link: "",
      linkLabel: "",
      imageId: null,
      sortOrder: orderedDepartments.length,
      isActive: true,
    });
    setDepartmentOpen(true);
  };

  const openDepartmentEdit = (department: (typeof orderedDepartments)[number]) => {
    setDepartmentEditing(department.id);
    setDepartmentForm({
      slug: department.slug,
      name: department.name,
      shortName: department.shortName,
      tagline: department.tagline,
      description: department.description,
      iconKey: department.iconKey,
      link: department.link,
      linkLabel: department.linkLabel,
      imageId: department.imageId,
      sortOrder: department.sortOrder,
      isActive: department.isActive,
    });
    setDepartmentOpen(true);
  };

  const openRepresentativeCreate = () => {
    setRepresentativeEditing(null);
    setRepresentativeForm({
      name: "",
      role: "City Representative",
      country: "",
      state: "",
      city: "",
      campus: "",
      imageId: null,
      sortOrder: orderedRepresentatives.length,
      isActive: true,
    });
    setRepresentativeOpen(true);
  };

  const openRepresentativeEdit = (representative: (typeof orderedRepresentatives)[number]) => {
    setRepresentativeEditing(representative.id);
    setRepresentativeForm({
      name: representative.name,
      role: representative.role,
      country: representative.country,
      state: representative.state,
      city: representative.city,
      campus: representative.campus,
      imageId: representative.imageId,
      sortOrder: representative.sortOrder,
      isActive: representative.isActive,
    });
    setRepresentativeOpen(true);
  };

  const saveDepartment = async () => {
    const slug = slugify(departmentForm.slug);
    if (!departmentForm.name.trim() || !departmentForm.shortName.trim() || !slug) {
      toast({ title: "Name, short name, and URL slug are required", variant: "destructive" });
      return;
    }
    if (siteDepartments.some((department) => department.slug === slug && department.id !== departmentEditing)) {
      toast({ title: "That URL slug is already in use", variant: "destructive" });
      return;
    }
    if (RESERVED_SLUGS.includes(slug) && !siteDepartments.some((department) => department.slug === slug)) {
      toast({ title: "That URL slug is reserved by an existing page", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...departmentForm, slug };
      if (departmentEditing) await updateDepartment(departmentEditing, payload);
      else await createDepartment(payload);
      setDepartmentOpen(false);
      toast({ title: "Department saved", description: "The public site now uses this record." });
    } catch (error) {
      toast({
        title: "Could not save department",
        description: error instanceof Error ? error.message : "Unknown error.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveRepresentative = async () => {
    if (!representativeForm.name.trim() || !representativeForm.country.trim()) {
      toast({ title: "Name and country are required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      if (representativeEditing) await updateRepresentative(representativeEditing, representativeForm);
      else await createRepresentative(representativeForm);
      setRepresentativeOpen(false);
      toast({ title: "Representative saved", description: "The public reps page now uses this record." });
    } catch (error) {
      toast({
        title: "Could not save representative",
        description: error instanceof Error ? error.message : "Unknown error.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmPending = async () => {
    if (!pending) return;
    setSaving(true);
    try {
      if (pending.kind === "departments") {
        await setDepartmentActive(pending.id, !pending.isActive);
      } else {
        await setRepresentativeActive(pending.id, !pending.isActive);
      }
      toast({
        title: pending.isActive ? "Removed from public site" : "Restored on public site",
        description: `${pending.label} was ${pending.isActive ? "deactivated" : "reactivated"}.`,
      });
      setPending(null);
    } catch (error) {
      toast({
        title: "Could not update record",
        description: error instanceof Error ? error.message : "Unknown error.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const moveDepartment = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedDepartments.length) return;
    const next = [...orderedDepartments];
    [next[index], next[target]] = [next[target], next[index]];
    try {
      await reorderDepartments(next.map((department) => department.id));
    } catch (error) {
      toast({ title: "Could not reorder departments", description: error instanceof Error ? error.message : "Unknown error.", variant: "destructive" });
    }
  };

  const moveRepresentative = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedRepresentatives.length) return;
    const next = [...orderedRepresentatives];
    [next[index], next[target]] = [next[target], next[index]];
    try {
      await reorderRepresentatives(next.map((representative) => representative.id));
    } catch (error) {
      toast({ title: "Could not reorder representatives", description: error instanceof Error ? error.message : "Unknown error.", variant: "destructive" });
    }
  };

  const actionButton = tab === "departments" ? openDepartmentCreate : openRepresentativeCreate;

  return (
    <>
      <AdminPageHeader
        eyebrow="Site structure"
        title="Departments & representatives"
        description="Add, edit, reorder, and remove departments and representatives. Removed records stay in Supabase but disappear from the public site."
        action={
          <Button onClick={actionButton} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Plus size={16} /> Add {tab === "departments" ? "department" : "representative"}
          </Button>
        }
      />

      <div className="mb-6 flex gap-2 border-b-[1px] border-border">
        <button
          type="button"
          onClick={() => setTab("departments")}
          className={`flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium ${
            tab === "departments" ? "border-accent text-primary" : "border-transparent text-muted-foreground hover:text-primary"
          }`}
        >
          <Building2 size={15} /> Departments ({orderedDepartments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("representatives")}
          className={`flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium ${
            tab === "representatives" ? "border-accent text-primary" : "border-transparent text-muted-foreground hover:text-primary"
          }`}
        >
          <Users size={15} /> Representatives ({orderedRepresentatives.length})
        </button>
      </div>

      {tab === "departments" ? (
        orderedDepartments.length === 0 ? (
          <AdminEmptyState
            icon={<Building2 size={20} />}
            title="No departments yet"
            description="Add a department to create a new public department page automatically."
            action={<Button onClick={openDepartmentCreate}>Add department</Button>}
          />
        ) : (
          <div className="space-y-3">
            {orderedDepartments.map((department, index) => {
              const image = media.find((asset) => asset.id === department.imageId);
              return (
                <article
                  key={department.id}
                  className={`border border-border bg-card p-5 ${department.isActive ? "" : "opacity-60"}`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex gap-4">
                      {image ? <img src={image.src} alt="" className="h-16 w-24 flex-shrink-0 border border-border object-cover" /> : null}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-primary">{department.name}</h3>
                          <span className={`font-mono text-[10px] uppercase tracking-widest ${
                            department.isActive ? "bg-secondary/10 text-secondary" : "bg-muted text-muted-foreground"
                          } px-2 py-1`}>
                            {department.isActive ? "Live" : "Removed"}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-secondary mt-1">/{department.slug}/</p>
                        {department.tagline ? <p className="text-sm text-muted-foreground mt-2">{department.tagline}</p> : null}
                        {department.description ? <p className="text-sm text-muted-foreground mt-2 max-w-3xl">{department.description}</p> : null}
                        {department.link ? <p className="text-xs text-accent mt-2 break-all">{department.link}</p> : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button variant="outline" size="icon" onClick={() => moveDepartment(index, -1)} disabled={index === 0} aria-label={`Move ${department.name} up`}><ArrowUp size={14} /></Button>
                      <Button variant="outline" size="icon" onClick={() => moveDepartment(index, 1)} disabled={index === orderedDepartments.length - 1} aria-label={`Move ${department.name} down`}><ArrowDown size={14} /></Button>
                      <Button variant="outline" size="sm" onClick={() => openDepartmentEdit(department)}><Pencil size={14} /> Edit</Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPending({ kind: "departments", id: department.id, label: department.name, isActive: department.isActive })}
                      >
                        {department.isActive ? <Trash2 size={14} /> : <RotateCcw size={14} />}
                        {department.isActive ? "Remove" : "Restore"}
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : orderedRepresentatives.length === 0 ? (
        <AdminEmptyState
          icon={<Users size={20} />}
          title="No representatives yet"
          description="Add city, campus, or country representatives to the public reps dashboard."
          action={<Button onClick={openRepresentativeCreate}>Add representative</Button>}
        />
      ) : (
        <div className="space-y-3">
          {orderedRepresentatives.map((representative, index) => {
            const image = media.find((asset) => asset.id === representative.imageId);
            return (
              <article
                key={representative.id}
                className={`border border-border bg-card p-5 ${representative.isActive ? "" : "opacity-60"}`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-4">
                    {image ? <img src={image.src} alt="" className="h-16 w-16 flex-shrink-0 rounded-full border border-border object-cover" /> : null}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-primary">{representative.name}</h3>
                        <span className="bg-secondary/10 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-secondary">{representative.role}</span>
                        <span className={`font-mono text-[10px] uppercase tracking-widest ${
                          representative.isActive ? "bg-secondary/10 text-secondary" : "bg-muted text-muted-foreground"
                        } px-2 py-1`}>
                          {representative.isActive ? "Live" : "Removed"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        {[representative.city, representative.state, representative.country].filter(Boolean).join(", ")}
                      </p>
                      {representative.campus ? <p className="text-xs text-secondary mt-1">{representative.campus}</p> : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button variant="outline" size="icon" onClick={() => moveRepresentative(index, -1)} disabled={index === 0} aria-label={`Move ${representative.name} up`}><ArrowUp size={14} /></Button>
                    <Button variant="outline" size="icon" onClick={() => moveRepresentative(index, 1)} disabled={index === orderedRepresentatives.length - 1} aria-label={`Move ${representative.name} down`}><ArrowDown size={14} /></Button>
                    <Button variant="outline" size="sm" onClick={() => openRepresentativeEdit(representative)}><Pencil size={14} /> Edit</Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPending({ kind: "representatives", id: representative.id, label: representative.name, isActive: representative.isActive })}
                    >
                      {representative.isActive ? <Trash2 size={14} /> : <RotateCcw size={14} />}
                      {representative.isActive ? "Remove" : "Restore"}
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AdminFormDialog
        open={departmentOpen}
        onOpenChange={setDepartmentOpen}
        title={`${departmentEditing ? "Edit" : "Add"} department`}
        description="Departments are published automatically as public department pages."
        onSubmit={saveDepartment}
        submitLabel={saving ? "Saving..." : "Save department"}
        formId="site-department-form"
      >
        <label className="block space-y-2 text-sm font-medium">
          Department name
          <Input
            value={departmentForm.name}
            onChange={(event) => {
              const name = event.target.value;
              setDepartmentForm((current) => ({
                ...current,
                name,
                slug: departmentEditing ? current.slug : slugify(name),
              }));
            }}
          />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Short name
          <Input value={departmentForm.shortName} onChange={(event) => setDepartmentForm({ ...departmentForm, shortName: event.target.value })} />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          URL slug
          <Input
            value={departmentForm.slug}
            onChange={(event) => setDepartmentForm({ ...departmentForm, slug: slugify(event.target.value) })}
            placeholder="medical-exchange"
          />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Tagline
          <Input value={departmentForm.tagline} onChange={(event) => setDepartmentForm({ ...departmentForm, tagline: event.target.value })} />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Description
          <Textarea value={departmentForm.description} onChange={(event) => setDepartmentForm({ ...departmentForm, description: event.target.value })} />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Icon
          <select
            value={departmentForm.iconKey}
            onChange={(event) => setDepartmentForm({ ...departmentForm, iconKey: event.target.value })}
            className="flex h-10 w-full border-[1px] border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            {DEPARTMENT_ICON_KEYS.map((key) => <option key={key} value={key}>{ICON_LABELS[key] || key}</option>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            Link (optional)
            <Input value={departmentForm.link} onChange={(event) => setDepartmentForm({ ...departmentForm, link: event.target.value })} placeholder="https://..." />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            Link label
            <Input value={departmentForm.linkLabel} onChange={(event) => setDepartmentForm({ ...departmentForm, linkLabel: event.target.value })} placeholder="Apply now" />
          </label>
        </div>
        <div className="space-y-2 text-sm font-medium">
          <span>Image (optional)</span>
          <DemoMediaPicker
            id="site-department-image"
            media={media}
            value={departmentForm.imageId}
            onChange={(imageId) => setDepartmentForm({ ...departmentForm, imageId })}
            imagesOnly
          />
        </div>
        <label className="block space-y-2 text-sm font-medium">
          Display order
          <Input type="number" value={departmentForm.sortOrder} onChange={(event) => setDepartmentForm({ ...departmentForm, sortOrder: Number(event.target.value) || 0 })} />
        </label>
      </AdminFormDialog>

      <AdminFormDialog
        open={representativeOpen}
        onOpenChange={setRepresentativeOpen}
        title={`${representativeEditing ? "Edit" : "Add"} representative`}
        description="Country reps, city reps, and campus ambassadors all appear on the public reps page."
        onSubmit={saveRepresentative}
        submitLabel={saving ? "Saving..." : "Save representative"}
        formId="site-representative-form"
      >
        <label className="block space-y-2 text-sm font-medium">
          Name
          <Input value={representativeForm.name} onChange={(event) => setRepresentativeForm({ ...representativeForm, name: event.target.value })} />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Role
          <select
            value={representativeForm.role}
            onChange={(event) => setRepresentativeForm({ ...representativeForm, role: event.target.value as AdminRepresentativeRole })}
            className="flex h-10 w-full border-[1px] border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            Country
            <Input value={representativeForm.country} onChange={(event) => setRepresentativeForm({ ...representativeForm, country: event.target.value })} />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            State / province
            <Input value={representativeForm.state} onChange={(event) => setRepresentativeForm({ ...representativeForm, state: event.target.value })} />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            City
            <Input value={representativeForm.city} onChange={(event) => setRepresentativeForm({ ...representativeForm, city: event.target.value })} />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            Campus
            <Input value={representativeForm.campus} onChange={(event) => setRepresentativeForm({ ...representativeForm, campus: event.target.value })} />
          </label>
        </div>
        <div className="space-y-2 text-sm font-medium">
          <span>Image (optional)</span>
          <DemoMediaPicker
            id="site-representative-image"
            media={media}
            value={representativeForm.imageId}
            onChange={(imageId) => setRepresentativeForm({ ...representativeForm, imageId })}
            imagesOnly
          />
        </div>
        <label className="block space-y-2 text-sm font-medium">
          Display order
          <Input type="number" value={representativeForm.sortOrder} onChange={(event) => setRepresentativeForm({ ...representativeForm, sortOrder: Number(event.target.value) || 0 })} />
        </label>
      </AdminFormDialog>

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.isActive ? "Remove from public site?" : "Restore to public site?"}</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pending?.label}&rdquo; will {pending?.isActive ? "no longer appear" : "appear again"} on the public website. The record stays in Supabase.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPending} className="bg-accent text-accent-foreground hover:bg-accent/90">
              {pending?.isActive ? "Remove" : "Restore"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
