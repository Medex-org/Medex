import { useEffect, useMemo, useState } from "react";
import { useRoute, Link } from "wouter";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/admin/auth/AuthProvider";
import { supabase } from "@/lib/supabase";
import { formatFileSize } from "@/admin/admin-utils";

type AccessPayload = {
  event: any;
  registration: any;
  access: { unlocked: boolean; join_link: string | null; recording_url: string | null; payment_instructions: string | null };
};

export default function EventDetail() {
  const [, params] = useRoute("/events/:slug");
  const slug = (params as any)?.slug || "";
  const { session, user, profile } = useAuth();
  const [data, setData] = useState<AccessPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", campus: "", country: "", city: "", transactionId: "" });
  const [proof, setProof] = useState<File | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!slug) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      const { data, error } = await supabase.rpc("get_event_access", { p_slug: slug });
      if (!active) return;
      if (error) setError(error.message);
      setData((data as AccessPayload) || null);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [slug, session?.user?.id]);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      name: f.name || profile?.full_name || "",
      email: f.email || user.email || profile?.email || "",
      whatsapp: f.whatsapp || (profile as any)?.whatsapp_contact || "",
      campus: f.campus || (profile as any)?.campus || "",
      country: f.country || (profile as any)?.country || "",
      city: f.city || (profile as any)?.city || "",
    }));
  }, [user, profile]);

  const event = data?.event;
  const reg = data?.registration;
  const access = data?.access;

  const amountLabel = useMemo(() => {
    if (!event) return "";
    if (event.member_free) return `Members: free · Others: ${event.price_amount ?? "TBA"} ${event.currency || "PKR"}`;
    if (event.member_price_amount != null) return `Member: ${event.member_price_amount} ${event.currency || "PKR"} · Standard: ${event.price_amount ?? "TBA"} ${event.currency || "PKR"}`;
    if (event.price_amount != null) return `${event.price_amount} ${event.currency || "PKR"}`;
    return "Amount set by admin";
  }, [event]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!event || !user) return;
    setSaving(true); setError(""); setNotice("");
    try {
      let proofPath: string | null = null;
      const needsPayment = Boolean(event.payment_enabled) && !((event.member_free && false)); // server decides actual amount; require proof when payment enabled & user provided? handled by server
      if (proof) {
        if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(proof.type)) throw new Error("Proof must be an image (JPG/PNG/WebP) or PDF.");
        if (proof.size > 10 * 1024 * 1024) throw new Error("Proof must be 10 MB or less.");
        const safe = proof.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        proofPath = `${user.id}/${event.id}/${Date.now()}-${safe}`;
        const up = await supabase.storage.from("proofs").upload(proofPath, proof, { upsert: false, contentType: proof.type });
        if (up.error) throw up.error;
      }
      // save profile fields for convenience
      await supabase.from("profiles").update({
        full_name: form.name,
        email: form.email,
        whatsapp_contact: form.whatsapp,
        campus: form.campus,
        country: form.country,
        city: form.city,
        updated_at: new Date().toISOString(),
      }).eq("id", user.id);

      const { error } = await supabase.rpc("submit_event_registration", {
        p_event_id: event.id,
        p_name: form.name,
        p_email: form.email,
        p_whatsapp: form.whatsapp,
        p_campus: form.campus,
        p_country: form.country,
        p_city: form.city,
        p_transaction_id: form.transactionId || null,
        p_payment_proof_path: proofPath,
      });
      if (error) throw error;
      setNotice("Registration submitted. Check your dashboard for status.");
      const refreshed = await supabase.rpc("get_event_access", { p_slug: slug });
      if (!refreshed.error) setData((refreshed.data as AccessPayload) || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit registration.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <PageMeta title={event?.title ? `${event.title} | Events` : "Event"} description={event?.description || "MEDX event registration."} />
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          {loading ? <p className="text-sm text-muted-foreground">Loading event...</p> : null}
          {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
          {!loading && !event ? <p className="text-sm text-muted-foreground">Event not found.</p> : null}
          {event && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-3">{event.event_type || event.category || "Event"}</p>
                <h1 className="text-3xl md:text-4xl font-semibold text-primary mb-4">{event.title}</h1>
                {event.speaker_name && <p className="font-sans text-lg text-primary mb-1">{event.speaker_name}</p>}
                {event.speaker_title && <p className="text-sm text-muted-foreground mb-4">{event.speaker_title}</p>}
                <div className="font-mono text-xs uppercase tracking-widest text-secondary space-y-2 mb-6">
                  <p>{[event.date, event.time, event.timezone].filter(Boolean).join(" · ") || "Date/time TBA"}</p>
                  <p>{event.format || event.location_type || "Online"}</p>
                  <p>{event.who_can_register === "members_only" ? "Members only" : "Open to everyone"}</p>
                  <p>{amountLabel}</p>
                  {event.registration_deadline ? <p>Deadline: {new Date(event.registration_deadline).toLocaleString()}</p> : null}
                  {event.seat_limit ? <p>Seats: {event.seat_limit}</p> : null}
                </div>
                <p className="font-sans text-muted-foreground leading-relaxed whitespace-pre-line">{event.description}</p>

                {reg && (
                  <div className="mt-8 border-[1px] border-border bg-card p-5">
                    <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-2">Your registration</p>
                    <p className="text-sm"><strong>ID:</strong> {reg.registration_code}</p>
                    <p className="text-sm"><strong>Status:</strong> {reg.status}</p>
                    <p className="text-sm"><strong>Payment:</strong> {reg.payment_status} ({reg.amount_due} {reg.currency})</p>
                    {reg.status === "pending" && (
                      <>
                        {access?.payment_instructions && (
                          <div className="mt-3 border-[1px] border-border bg-muted/30 p-3 text-sm">
                            <p className="font-mono text-[10px] uppercase tracking-widest text-secondary mb-1">Payment instructions</p>
                            <p className="whitespace-pre-line text-muted-foreground">{access.payment_instructions}</p>
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                          Use your account email and full name as the payment reference. Give registration ID <span className="font-mono">{reg.registration_code}</span> to MEDX admin for matching.
                        </p>
                      </>
                    )}
                    {access?.unlocked && access.join_link ? (
                      <p className="text-sm mt-3"><strong>Join link:</strong> <a className="text-accent underline" href={access.join_link} target="_blank" rel="noreferrer">{access.join_link}</a></p>
                    ) : (
                      <p className="text-sm mt-3 text-muted-foreground">Join link unlocks after approval.</p>
                    )}
                    {access?.unlocked && access.recording_url ? (
                      <p className="text-sm mt-2"><strong>Recording:</strong> <a className="text-accent underline" href={access.recording_url} target="_blank" rel="noreferrer">Open recording</a></p>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="border-[1px] border-border bg-card p-6">
                <h2 className="text-xl font-semibold mb-2">Register</h2>
                {!session ? (
                  <div className="text-sm text-muted-foreground">
                    <p className="mb-4">Create an account or sign in to register for this event.</p>
                    <div className="flex gap-3">
                      <Link href="/login" className="px-4 py-2 bg-accent text-accent-foreground text-xs font-semibold uppercase tracking-widest">Sign in</Link>
                      <Link href="/signup" className="px-4 py-2 border-[1px] border-border text-xs font-semibold uppercase tracking-widest">Create account</Link>
                    </div>
                  </div>
                ) : reg ? (
                  <p className="text-sm text-muted-foreground">You already registered. See your status on the left or in <Link href="/dashboard" className="text-accent underline">your dashboard</Link>.</p>
                ) : !event.registration_open ? (
                  <p className="text-sm text-muted-foreground">Registration is not open for this event yet.</p>
                ) : (
                  <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5"><Label htmlFor="name">Name *</Label><Input id="name" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} required /></div>
                    <div className="space-y-1.5"><Label htmlFor="email">Email *</Label><Input id="email" type="email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} required /></div>
                    <div className="space-y-1.5"><Label htmlFor="wa">WhatsApp Contact *</Label><Input id="wa" value={form.whatsapp} onChange={(e)=>setForm({...form,whatsapp:e.target.value})} required /></div>
                    <div className="space-y-1.5"><Label htmlFor="campus">Campus *</Label><Input id="campus" value={form.campus} onChange={(e)=>setForm({...form,campus:e.target.value})} required /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label htmlFor="country">Country *</Label><Input id="country" value={form.country} onChange={(e)=>setForm({...form,country:e.target.value})} required /></div>
                      <div className="space-y-1.5"><Label htmlFor="city">City *</Label><Input id="city" value={form.city} onChange={(e)=>setForm({...form,city:e.target.value})} required /></div>
                    </div>
                    {access?.payment_instructions && (
                      <div className="border-[1px] border-border bg-muted/30 p-3 text-sm">
                        <p className="font-mono text-[10px] uppercase tracking-widest text-secondary mb-1">Payment instructions</p>
                        <p className="whitespace-pre-line text-muted-foreground">{access.payment_instructions}</p>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label htmlFor="tx">Transaction ID {event.payment_enabled ? "*" : "(if applicable)"}</Label>
                      <Input id="tx" value={form.transactionId} onChange={(e)=>setForm({...form,transactionId:e.target.value})} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proof">Payment proof {event.payment_enabled ? "*" : "(if applicable)"} (image/PDF, max 10 MB)</Label>
                      <Input id="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e)=>setProof(e.target.files?.[0] || null)} />
                      {proof ? <p className="text-xs text-muted-foreground">{proof.name} ({formatFileSize(proof.size)})</p> : null}
                    </div>
                    {notice && <p className="text-sm text-accent">{notice}</p>}
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" disabled={saving} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">{saving ? "Submitting..." : "Submit registration"}</Button>
                    <p className="text-xs text-muted-foreground">If payment is required, your registration stays pending until admin approves. If no payment is due, it is approved automatically.</p>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
