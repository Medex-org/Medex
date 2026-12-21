import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "./AdminPageHeader";
import { Button } from "@/components/ui/button";
import { isSuperAdmin } from "../auth/access";
import { useAuth } from "../auth/AuthProvider";

export function MembershipsManager() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [q, setQ] = useState("");

  async function load() {
    const [apps, pers] = await Promise.all([
      supabase.from("membership_applications").select("*").order("created_at", { ascending: false }),
      supabase.from("membership_periods").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    if (apps.error) toast({ title: "Could not load applications", description: apps.error.message, variant: "destructive" });
    setRows(apps.data || []);
    setPeriods(pers.data || []);
  }
  useEffect(() => { load(); }, []);

  async function review(id: string, action: "approve" | "reject") {
    const { error } = await supabase.rpc("review_membership_application", { p_application_id: id, p_action: action });
    if (error) toast({ title: "Action failed", description: error.message, variant: "destructive" });
    else { toast({ title: action === "approve" ? "Membership approved" : "Membership rejected" }); load(); }
  }
  async function openProof(path: string | null) {
    if (!path) return;
    const { data, error } = await supabase.storage.from("proofs").createSignedUrl(path, 120);
    if (error || !data?.signedUrl) { toast({ title: "Could not open proof", description: error?.message, variant: "destructive" }); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }
  function copyMessage(r: any) {
    const msg = `Hi ${r.name}, your MEDX membership application (${r.application_code}) is ${r.status}.`;
    navigator.clipboard.writeText(msg); toast({ title: "Message copied" });
  }
  function whatsapp(r: any) {
    const msg = `Hi ${r.name}, your MEDX membership application (${r.application_code}) is ${r.status}.`;
    const phone = String(r.whatsapp_contact || "").replace(/[^\d]/g, "");
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  const canApprove = isSuperAdmin(profile?.role);
  const needle = q.trim().toLowerCase();
  const filteredRows = !needle ? rows : rows.filter((r) => [r.name, r.email, r.application_code, r.whatsapp_contact, r.campus, r.city, r.country, r.status].some((v) => String(v || "").toLowerCase().includes(needle)));
  const filteredPeriods = !needle ? periods : periods.filter((p) => [p.member_code, p.status, p.user_id].some((v) => String(v || "").toLowerCase().includes(needle)));
  return (
    <div>
      <AdminPageHeader eyebrow="Membership" title="Memberships" description="Review membership applications and active member periods." />
      <div className="mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search applications or member ID..." className="w-full max-w-md border-[1px] border-border bg-background px-3 py-2 text-sm" />
      </div>
      <div className="space-y-3">
        {filteredRows.map((r) => (
          <div key={r.id} className="border-[1px] border-border bg-card p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap gap-2 items-center">
                  <p className="font-medium">{r.name}</p>
                  <span className="font-mono text-[10px] uppercase tracking-widest border px-2 py-0.5">{r.status}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 font-mono">{r.application_code} · {r.amount_due} {r.currency}</p>
                <p className="text-xs text-muted-foreground mt-1">{r.email} · {r.whatsapp_contact} · {r.campus} · {r.city}, {r.country}</p>
                <p className="text-xs text-muted-foreground mt-1">Tx: {r.transaction_id || "—"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {r.payment_proof_path ? <Button size="sm" variant="outline" onClick={() => openProof(r.payment_proof_path)}>View proof</Button> : null}
                <Button size="sm" variant="outline" onClick={() => copyMessage(r)}>Copy message</Button>
                <Button size="sm" variant="outline" onClick={() => whatsapp(r)}>WhatsApp</Button>
                {canApprove && r.status === "pending" ? <>
                  <Button size="sm" onClick={() => review(r.id, "approve")}>Approve</Button>
                  <Button size="sm" variant="outline" onClick={() => review(r.id, "reject")}>Reject</Button>
                </> : null}
              </div>
            </div>
          </div>
        ))}
        {filteredRows.length === 0 && <p className="text-sm text-muted-foreground">{rows.length === 0 ? "No membership applications yet." : "No applications match this search."}</p>}
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-semibold mb-3">Membership periods / members</h3>
        <div className="space-y-2">
          {filteredPeriods.map((p) => {
            const active = p.status === "active" && (p.is_lifetime || (p.expiry_date && new Date(p.expiry_date).getTime() > Date.now()));
            return (
              <div key={p.id} className="border-[1px] border-border bg-card p-3 text-sm flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs">{p.member_code}</span>
                  <span className="text-muted-foreground"> · {p.is_lifetime ? "Lifetime" : `expires ${new Date(p.expiry_date).toLocaleDateString()}`}</span>
                </div>
                <span className={`font-mono text-[10px] uppercase tracking-widest border px-2 py-0.5 ${active ? "border-emerald-500/40 text-emerald-700 bg-emerald-500/5" : "border-border text-muted-foreground"}`}>{active ? "active" : (p.status === "active" ? "expired" : p.status)}</span>
              </div>
            );
          })}
          {filteredPeriods.length === 0 && <p className="text-sm text-muted-foreground">{periods.length === 0 ? "No membership periods yet." : "No members match this search."}</p>}
        </div>
      </div>
    </div>
  );
}
