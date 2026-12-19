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

export default function MembershipApply() {
  const { session, user, profile } = useAuth();
  const [settings, setSettings] = useState<any>(null);
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", campus: "", country: "", city: "", transactionId: "" });
  const [proof, setProof] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("settings").select("key,value").in("key", ["membership.price_amount","membership.currency","membership.duration_months"]).then(({ data }) => {
      const map: any = {}; (data || []).forEach((r: any) => { map[r.key] = r.value?.value ?? null; });
      setSettings(map);
    });
  }, []);
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, name: f.name || profile?.full_name || "", email: f.email || user.email || profile?.email || "", whatsapp: f.whatsapp || (profile as any)?.whatsapp_contact || "", campus: f.campus || (profile as any)?.campus || "", country: f.country || (profile as any)?.country || "", city: f.city || (profile as any)?.city || "" }));
  }, [user, profile]);

  const configured = settings && settings["membership.price_amount"] != null && Number(settings["membership.price_amount"]) > 0 && settings["membership.duration_months"] != null && Number(settings["membership.duration_months"]) > 0;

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
      const { error } = await supabase.rpc("submit_membership_application", {
        p_name: form.name, p_email: form.email, p_whatsapp: form.whatsapp, p_campus: form.campus, p_country: form.country, p_city: form.city, p_transaction_id: form.transactionId || null, p_payment_proof_path: proofPath,
      });
      if (error) throw error;
      setNotice("Membership application submitted. Status will appear in your dashboard.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit application.");
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <PageMeta title="Membership application" description="Apply for MEDX membership." />
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Membership</p>
          <h1 className="text-3xl font-semibold text-primary mb-3">Apply for MEDX membership</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {configured ? `Price: ${settings["membership.price_amount"]} ${settings["membership.currency"] || "PKR"} · Duration: ${settings["membership.duration_months"]} month(s).` : "Membership applications are not open yet. Admin must set price and duration first."}
          </p>
          {!session ? (
            <p className="text-sm text-muted-foreground">Please <Link href="/login" className="text-accent underline">sign in</Link> or <Link href="/signup" className="text-accent underline">create an account</Link> first.</p>
          ) : !configured ? null : (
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
