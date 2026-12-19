import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import type { AdminActionRequest, EventInput, EventItem } from "../admin-types";
import { EVENT_CATEGORIES } from "../demo-data";
import { useAdminStore } from "../use-admin-store";
import { formatDemoDate, isHttpUrl } from "../admin-utils";
import { AdminPageHeader } from "./AdminPageHeader";
import { ContentStatusBadge } from "./ContentStatusBadge";
import { AdminField } from "./AdminField";
import { AdminFormDialog } from "./AdminFormDialog";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { AdminEmptyState } from "./AdminEmptyState";
import { DemoMediaPicker } from "./DemoMediaPicker";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
function emptyEvent(): EventInput {
  return { title:"", slug:"", category:"", date:"", endDate:"", time:"", timezone:"PKT (UTC+5)", locationType:"Virtual", location:"", description:"", status:"draft", registrationUrl:"", imageId:null, speakerName:"", speakerTitle:"", format:"Online", eventType:"Webinar", registrationOpen:false, priceAmount:null, currency:"PKR", paymentEnabled:false, memberPriceAmount:null, memberFree:false, whoCanRegister:"everyone", registrationDeadline:"", seatLimit:null, certificateEnabled:false, recordingEnabled:false, joinLink:"", paymentInstructions:"", recordingUrl:"" };
}
const num = (v: string) => v.trim() === "" ? null : Number(v);

export function EventsManager({ request, clearRequest }: { request?: AdminActionRequest; clearRequest: () => void; }) {
  const { events, media, createEvent, updateEvent, deleteEvent, toggleEventStatus } = useAdminStore();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventInput>(emptyEvent());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const openCreate = () => { setEditingId(null); setForm(emptyEvent()); setErrors({}); setDialogOpen(true); };
  const openEdit = (event: EventItem) => { setEditingId(event.id); setForm({ ...event, registrationDeadline: event.registrationDeadline ? event.registrationDeadline.slice(0,16) : "" }); setErrors({}); setDialogOpen(true); };
  useEffect(() => { if (!request || request.section !== "events") return; if (request.kind === "edit" && request.id) { const e = events.find((x)=>x.id===request.id); if (e) openEdit(e); } else openCreate(); clearRequest(); }, [request?.nonce]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => !q || e.title.toLowerCase().includes(q) || e.slug.toLowerCase().includes(q)).sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999"));
  }, [events, search]);

  const validate = () => {
    const next: Record<string,string> = {};
    if (!form.title.trim()) next.title = "Title is required.";
    if (!form.slug.trim()) next.slug = "Slug is required.";
    if (!form.description.trim()) next.description = "Description is required.";
    if (form.registrationUrl && !isHttpUrl(form.registrationUrl)) next.registrationUrl = "Use a full http(s) URL or leave empty.";
    if (form.paymentEnabled && (form.priceAmount == null || Number.isNaN(form.priceAmount))) next.priceAmount = "Set a price or disable payment.";
    setErrors(next); return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    try {
      const payload = { ...form, slug: slugify(form.slug || form.title) };
      if (editingId) { await updateEvent(editingId, payload); toast({ title: "Event saved" }); }
      else { await createEvent(payload); toast({ title: "Event created" }); }
      setDialogOpen(false);
    } catch (error) { toast({ title: "Could not save event", description: error instanceof Error ? error.message : "Unknown error.", variant: "destructive" }); }
  };

  return (
    <>
      <AdminPageHeader eyebrow="Content" title="Events" description="Create/edit events. Join link and payment instructions are private (approved users/admin only)." action={<Button onClick={openCreate} className="bg-accent text-accent-foreground hover:bg-accent/90"><Plus size={16} /> Create event</Button>} />
      <div className="mb-6 relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search events by title or slug" className="pl-9 bg-card" />
      </div>
      {filtered.length === 0 ? <AdminEmptyState icon={<CalendarDays size={28} strokeWidth={1.2} />} title="No events" description="Create an event." action={<Button variant="outline" onClick={openCreate}>Create event</Button>} /> : (
        <div className="border-[1px] border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Event</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Registration</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.map((event) => (
                <TableRow key={event.id}>
                  <TableCell><p className="font-medium">{event.title}</p><p className="text-xs text-muted-foreground">/{event.slug}</p></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDemoDate(event.date)}{event.time ? ` · ${event.time}` : ""}</TableCell>
                  <TableCell><ContentStatusBadge status={event.status} /></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{event.registrationOpen ? "Open" : "Closed"}{event.paymentEnabled ? " · Paid" : " · No payment"}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(event)}><Pencil size={14} /></Button>
                      <Button size="sm" variant="outline" onClick={async ()=>{ try{ await toggleEventStatus(event.id);} catch(e:any){ toast({title:"Error",description:e.message,variant:"destructive"});} }}>{event.status==="published"?"Unpublish":"Publish"}</Button>
                      <Button size="sm" variant="outline" onClick={() => setDeleteTarget(event)}><Trash2 size={14} /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AdminFormDialog open={dialogOpen} onOpenChange={setDialogOpen} title={editingId ? "Edit event" : "Create event"} description="Sensitive join/payment/recording fields are stored privately." onSubmit={submit} submitLabel={editingId ? "Save changes" : "Create event"} formId="event-form">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AdminField label="Title" htmlFor="ev-title" required error={errors.title}><Input id="ev-title" value={form.title} onChange={(e)=>setForm((c)=>({...c,title:e.target.value, slug: c.slug || slugify(e.target.value)}))} /></AdminField>
          <AdminField label="Slug" htmlFor="ev-slug" required error={errors.slug}><Input id="ev-slug" value={form.slug} onChange={(e)=>setForm({...form,slug:slugify(e.target.value)})} /></AdminField>
          <AdminField label="Category" htmlFor="ev-cat"><Select value={form.category || "_none"} onValueChange={(v)=>setForm({...form,category:v==="_none"?"":v})}><SelectTrigger id="ev-cat"><SelectValue placeholder="Select category" /></SelectTrigger><SelectContent><SelectItem value="_none">None</SelectItem>{EVENT_CATEGORIES.map((c)=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></AdminField>
          <AdminField label="Event type" htmlFor="ev-type"><Input id="ev-type" value={form.eventType} onChange={(e)=>setForm({...form,eventType:e.target.value})} placeholder="Webinar / Workshop / Conference" /></AdminField>
          <AdminField label="Speaker name" htmlFor="ev-speaker"><Input id="ev-speaker" value={form.speakerName} onChange={(e)=>setForm({...form,speakerName:e.target.value})} /></AdminField>
          <AdminField label="Speaker title" htmlFor="ev-speaker-title"><Input id="ev-speaker-title" value={form.speakerTitle} onChange={(e)=>setForm({...form,speakerTitle:e.target.value})} /></AdminField>
          <AdminField label="Date" htmlFor="ev-date"><Input id="ev-date" type="date" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} /></AdminField>
          <AdminField label="Time" htmlFor="ev-time"><Input id="ev-time" type="time" value={form.time} onChange={(e)=>setForm({...form,time:e.target.value})} /></AdminField>
          <AdminField label="Timezone" htmlFor="ev-tz"><Input id="ev-tz" value={form.timezone} onChange={(e)=>setForm({...form,timezone:e.target.value})} placeholder="PKT (UTC+5)" /></AdminField>
          <AdminField label="Format" htmlFor="ev-format"><Input id="ev-format" value={form.format} onChange={(e)=>setForm({...form,format:e.target.value, locationType: e.target.value.toLowerCase().includes("person") ? "In person" : "Virtual"})} placeholder="Online / In person / Hybrid" /></AdminField>
          <AdminField label="Status" htmlFor="ev-status"><Select value={form.status} onValueChange={(v)=>setForm({...form,status:v as "draft"|"published"})}><SelectTrigger id="ev-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="published">Published</SelectItem></SelectContent></Select></AdminField>
          <AdminField label="Who can register" htmlFor="ev-who"><Select value={form.whoCanRegister} onValueChange={(v)=>setForm({...form,whoCanRegister:v as "everyone"|"members_only"})}><SelectTrigger id="ev-who"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="everyone">Everyone</SelectItem><SelectItem value="members_only">Members only</SelectItem></SelectContent></Select></AdminField>
          <AdminField label="Registration open" htmlFor="ev-open"><label className="flex items-center gap-2 text-sm"><input id="ev-open" type="checkbox" checked={form.registrationOpen} onChange={(e)=>setForm({...form,registrationOpen:e.target.checked})} /> Open registration</label></AdminField>
          <AdminField label="Payment enabled" htmlFor="ev-pay"><label className="flex items-center gap-2 text-sm"><input id="ev-pay" type="checkbox" checked={form.paymentEnabled} onChange={(e)=>setForm({...form,paymentEnabled:e.target.checked})} /> Payment required</label></AdminField>
          <AdminField label="Price amount" htmlFor="ev-price" error={errors.priceAmount}><Input id="ev-price" type="number" min="0" step="0.01" value={form.priceAmount ?? ""} onChange={(e)=>setForm({...form,priceAmount:num(e.target.value)})} /></AdminField>
          <AdminField label="Currency" htmlFor="ev-currency"><Input id="ev-currency" value={form.currency} onChange={(e)=>setForm({...form,currency:e.target.value})} /></AdminField>
          <AdminField label="Member price amount" htmlFor="ev-mprice"><Input id="ev-mprice" type="number" min="0" step="0.01" value={form.memberPriceAmount ?? ""} onChange={(e)=>setForm({...form,memberPriceAmount:num(e.target.value)})} /></AdminField>
          <AdminField label="Member free" htmlFor="ev-mfree"><label className="flex items-center gap-2 text-sm"><input id="ev-mfree" type="checkbox" checked={form.memberFree} onChange={(e)=>setForm({...form,memberFree:e.target.checked})} /> Members register free</label></AdminField>
          <AdminField label="Registration deadline" htmlFor="ev-deadline"><Input id="ev-deadline" type="datetime-local" value={form.registrationDeadline} onChange={(e)=>setForm({...form,registrationDeadline:e.target.value})} /></AdminField>
          <AdminField label="Seat limit (blank = unlimited)" htmlFor="ev-seats"><Input id="ev-seats" type="number" min="1" step="1" value={form.seatLimit ?? ""} onChange={(e)=>setForm({...form,seatLimit:num(e.target.value)})} /></AdminField>
          <AdminField label="Certificate enabled" htmlFor="ev-cert"><label className="flex items-center gap-2 text-sm"><input id="ev-cert" type="checkbox" checked={form.certificateEnabled} onChange={(e)=>setForm({...form,certificateEnabled:e.target.checked})} /> Enable certificate</label></AdminField>
          <AdminField label="Recording enabled" htmlFor="ev-rec"><label className="flex items-center gap-2 text-sm"><input id="ev-rec" type="checkbox" checked={form.recordingEnabled} onChange={(e)=>setForm({...form,recordingEnabled:e.target.checked})} /> Enable recording access</label></AdminField>
          <div className="md:col-span-2"><AdminField label="Description" htmlFor="ev-desc" required error={errors.description}><Textarea id="ev-desc" value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} rows={5} /></AdminField></div>
          <div className="md:col-span-2"><AdminField label="Payment instructions (private)" htmlFor="ev-payinst"><Textarea id="ev-payinst" value={form.paymentInstructions} onChange={(e)=>setForm({...form,paymentInstructions:e.target.value})} rows={3} placeholder="Bank/easypaisa details shown only after sign-in on event page" /></AdminField></div>
          <AdminField label="Join link (private, locked)" htmlFor="ev-join"><Input id="ev-join" value={form.joinLink} onChange={(e)=>setForm({...form,joinLink:e.target.value})} placeholder="Zoom/Meet link" /></AdminField>
          <AdminField label="Recording URL (private)" htmlFor="ev-recurl"><Input id="ev-recurl" value={form.recordingUrl} onChange={(e)=>setForm({...form,recordingUrl:e.target.value})} /></AdminField>
          <div className="md:col-span-2"><AdminField label="Flyer image" htmlFor="ev-flyer"><DemoMediaPicker id="ev-flyer" media={media} value={form.imageId} onChange={(imageId)=>setForm({...form,imageId})} imagesOnly /></AdminField></div>
        </div>
      </AdminFormDialog>

      <ConfirmDeleteDialog open={Boolean(deleteTarget)} onOpenChange={(o)=>{ if(!o) setDeleteTarget(null); }} itemLabel={deleteTarget?.title || ""} onConfirm={async ()=>{ if(!deleteTarget) return; try{ await deleteEvent(deleteTarget.id); toast({title:"Event deleted"});} catch(e:any){ toast({title:"Could not delete event",description:e.message,variant:"destructive"});} finally { setDeleteTarget(null);} }} />
    </>
  );
}
