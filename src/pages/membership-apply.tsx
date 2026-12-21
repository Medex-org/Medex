import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/admin/auth/AuthProvider";
import { supabase } from "@/lib/supabase";
import { formatFileSize } from "@/admin/admin-utils";

type Settings = {
  price_amount: number | null;
  currency: string;
  duration_months: number | null;
  is_lifetime: boolean;
  applications_open: boolean;
  payment_instructions: string;
};

const DEFAULT_SETTINGS: Settings = {
  price_amount: null,
  currency: "PKR",
  duration_months: null,
  is_lifetime: false,
  applications_open: false,
  payment_instructions: "",
};

export default function MembershipApply() {
  const { session, user, profile } = useAuth();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", campus: "", country: "", city: "", transactionId: "" });
  const [proof, setProof] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingApp, setPendingApp] = useState<any>(null);
  const [submittedCode, setSubmittedCode] = useState("");

  useEffect(() => {
    supabase.from("settings").select("key,value").in("key", [
      "membership.price_amount",
      "membership.currency",
      "membership.duration_months",
      "membership.is_lifetime",
      "membership.applications_open",
      "membership.payment_instructions",
    ]).then(({ data }) => {
      const next = { ...DEFAULT_SETTINGS };
      (data || []).forEach((r: any) => {
        if (r.key === "membership.price_amount") next.price_amount = r.value?.value == null ? null : Number(r.value.value);
        if (r.key === "membership.currency") next.currency = String(r.value?.value || "PKR");
        if (r.key === "membership.duration_months") next.duration_months = r.value?.value == null ? null : Number(r.value.value);
        if (r.key === "membership.is_lifetime") next.is_lifetime = Boolean(r.value?.value);
        if (r.key === "membership.applications_open") next.applications_open = Boolean(r.value?.value);
        if (r.key === "membership.payment_instructions") next.payment_instructions = String(r.value?.value || "");
      });
      setSettings(next);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, name: f.name || profile?.full_name || "", email: f.email || user.email || profile?.email || "", whatsapp: f.whatsapp || (profile as any)?.whatsapp_contact || "", campus: f.campus || (profile as any)?.campus || "", country: f.country || (profile as any)?.country || "", city: f.city || (profile as any)?.city || "" }));
    supabase.from("membership_applications").select("application_code,status,created_at").eq("user_id", user.id).eq("status", "pending").order("created_at", { ascending: false }).limit(1).then(({ data }) => {
      setPendingApp((data || [])[0] || null);
    });
  }, [user, profile]);

  const configured = settings.price_amount != null && Number(settings.price_amount) > 0
    && settings.payment_instructions.trim().length > 0
    && (settings.is_lifetime || (settings.duration_months != null && Number(settings.duration_months) > 0));
  const open = configured && settings.applications_open;
  const paymentRefName = form.name.trim() || "Your full name";
  const paymentRefEmail = form.email.trim() || "your account email";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true); setError(""); setNotice("");
    try {
      if (!proof) throw new Error("Payment proof is required.");
      if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(proof.type)) throw new Error("Proof must be an image (JPG/PNG/WebP) or PDF.");
      if (proof.size > 10 * 1024 * 1024) throw new Error("Proof must be 10 MB or less.");
      const safe = proof.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const proofPath = `${user.id}/membership/${Date.now()}-${safe}`;
      const up = await supabase.storage.from("proofs").upload(proofPath, proof, { upsert: false, contentType: proof.type });
      if (up.error) throw up.error;
      await supabase.from("profiles").update({ full_name: form.name, email: form.email, whatsapp_contact: form.whatsapp, campus: form.campus, country: form.country, city: form.city, updated_at: new Date().toISOString() }).eq("id", user.id);
      const { data, error } = await supabase.rpc("submit_membership_application", {
        p_name: form.name, p_email: form.email, p_whatsapp: form.whatsapp, p_campus: form.campus, p_country: form.country, p_city: form.city, p_transaction_id: form.transactionId || null, p_payment_proof_path: proofPath,
      });
      if (error) throw error;
      const code = (data as any)?.application_code || "";
      setSubmittedCode(code);
      setPendingApp({ application_code: code, status: "pending" });
      setNotice("Membership application submitted. Status will appear in your dashboard.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not submit application.";
      setError(msg);
      if (/pending membership application/i.test(msg)) {
        const { data } = await supabase.from("membership_applications").select("application_code,status,created_at").eq("user_id", user.id).eq("status", "pending").order("created_at", { ascending: false }).limit(1);
        setPendingApp((data || [])[0] || null);
      }
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <PageMeta title="Membership application" description="Apply for MEDX membership." />
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Membership</p>
          <h1 className="text-3xl font-semibold text-primary mb-3">Apply for MEDX membership</h1>
          <p className="text-sm text-muted-foreground mb-4">
            {configured
              ? `Price: ${settings.price_amount} ${settings.currency || "PKR"} · ${settings.is_lifetime ? "Lifetime (no expiry)" : `Duration: ${settings.duration_months} month(s)`}.`
              : "Membership applications are not open yet."}
          </p>

          <div className="mb-6 border-[1px] border-border bg-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-primary mb-3">How payment works</h2>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
              <li>Create an account and apply for membership.</li>
              <li>Pay using the payment instructions.</li>
              <li>Upload your payment proof and enter the transaction ID.</li>
              <li>An admin verifies your payment and approves your application.</li>
              <li>Your member ID and lifetime e-card activate.</li>
            </ol>
            {!settings.payment_instructions.trim() ? (
              <p className="text-sm text-muted-foreground mt-4">
                Payment details will be added by admin before applications open.
              </p>
            ) : null}
          </div>

          {session && settings.payment_instructions.trim() ? (
            <div className="mb-6 border-[1px] border-border bg-card p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-secondary mb-2">Payment instructions</p>
              <p className="text-sm text-muted-foreground whitespace-pre-line">{settings.payment_instructions}</p>
              <p className="text-sm text-primary mt-3">
                <strong>Payment reference:</strong> use your account email and full name (<span className="font-mono">{paymentRefEmail}</span> / <span className="font-mono">{paymentRefName}</span>).
              </p>
              <p className="text-xs text-muted-foreground mt-2">Your Application ID (shown after submission) is for admin matching/support, not the payment reference.</p>
            </div>
          ) : null}

          {!session ? (
            <p className="text-sm text-muted-foreground">Please <Link href="/login" className="text-accent underline">sign in</Link> or <Link href="/signup" className="text-accent underline">create an account</Link> first.</p>
          ) : pendingApp ? (
            <div className="border-[1px] border-border bg-card p-6 space-y-2">
              <p className="text-sm font-medium text-primary">You already have a pending membership application.</p>
              <p className="text-sm"><strong>Application ID:</strong> <span className="font-mono">{pendingApp.application_code || "Pending"}</span></p>
              <p className="text-sm text-muted-foreground">Status: pending approval. Use your account email and full name as the payment reference. Share the Application ID with MEDX admin only for matching/support.</p>
              {submittedCode ? <p className="text-sm text-accent">{notice}</p> : null}
              <Link href="/dashboard" className="inline-block text-sm text-accent underline mt-2">Go to dashboard</Link>
            </div>
          ) : !open ? (
            <div className="border-[1px] border-border bg-card p-6">
              <p className="text-sm text-muted-foreground">Membership applications are closed right now. Please check back after admin opens applications.</p>
            </div>
          ) : (
            <div className="border-[1px] border-border bg-card p-6">
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5"><Label>Name *</Label><Input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} required /></div>
                <div className="space-y-1.5"><Label>Email *</Label><Input type="email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} required /></div>
                <div className="space-y-1.5"><Label>WhatsApp Contact *</Label><Input value={form.whatsapp} onChange={(e)=>setForm({...form,whatsapp:e.target.value})} required /></div>
                <div className="space-y-1.5"><Label>Campus *</Label><Input value={form.campus} onChange={(e)=>setForm({...form,campus:e.target.value})} required /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label>Country *</Label><Input value={form.country} onChange={(e)=>setForm({...form,country:e.target.value})} required /></div>
                  <div className="space-y-1.5"><Label>City *</Label><Input value={form.city} onChange={(e)=>setForm({...form,city:e.target.value})} required /></div>
                </div>
                <div className="space-y-1.5"><Label>Transaction ID *</Label><Input value={form.transactionId} onChange={(e)=>setForm({...form,transactionId:e.target.value})} required /></div>
                <div className="space-y-1.5"><Label>Payment proof * (image/PDF, max 10 MB)</Label><Input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e)=>setProof(e.target.files?.[0]||null)} required />{proof ? <p className="text-xs text-muted-foreground">{proof.name} ({formatFileSize(proof.size)})</p> : null}</div>
                <p className="text-xs text-muted-foreground">Payment reference: use your account email and full name. Keep your Application ID after submission for admin matching/support.</p>
                {error && <p className="text-sm text-destructive">{error}</p>}
                {notice && <p className="text-sm text-accent">{notice}</p>}
                <Button type="submit" disabled={saving} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">{saving?"Submitting...":"Submit application"}</Button>
              </form>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
