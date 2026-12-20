import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "./AdminPageHeader";
import { Button } from "@/components/ui/button";
import { isSuperAdmin } from "../auth/access";
import { useAuth } from "../auth/AuthProvider";

export function RegistrationsManager({ mode }: { mode: "registrations" | "payments" }) {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("registrations")
      .select("*, events(title)")
      .order("created_at", { ascending: false });
    if (error) toast({ title: "Could not load registrations", description: error.message, variant: "destructive" });
    setRows((data || []).map((r: any) => ({ ...r, event_title: r.events?.title || r.event_id })));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const base = useMemo(() => mode === "payments" ? rows.filter((r) => r.payment_status !== "not_required" || r.transaction_id || r.payment_proof_path) : rows, [rows, mode]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return base.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!needle) return true;
      return [r.name, r.email, r.registration_code, r.event_title, r.whatsapp_contact, r.campus, r.city, r.country, r.transaction_id, r.payment_status].some((v) => String(v || "").toLowerCase().includes(needle));
    });
  }, [base, q, statusFilter]);

  async function review(id: string, action: "approve" | "reject") {
    const { error } = await supabase.rpc("review_event_registration", { p_registration_id: id, p_action: action });
    if (error) toast({ title: "Action failed", description: error.message, variant: "destructive" });
    else { toast({ title: action === "approve" ? "Registration approved" : "Registration rejected" }); load(); }
  }

  async function openProof(path: string | null) {
    if (!path) return;
    const { data, error } = await supabase.storage.from("proofs").createSignedUrl(path, 120);
    if (error || !data?.signedUrl) { toast({ title: "Could not open proof", description: error?.message, variant: "destructive" }); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  function copyMessage(r: any) {
    const msg = `Hi ${r.name}, your MEDX registration (${r.registration_code}) for ${r.event_title} is ${r.status}.`;
    navigator.clipboard.writeText(msg);
    toast({ title: "Message copied" });
  }
  function whatsapp(r: any) {
    const msg = `Hi ${r.name}, your MEDX registration (${r.registration_code}) for ${r.event_title} is ${r.status}.`;
    const phone = String(r.whatsapp_contact || "").replace(/[^\d]/g, "");
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  const canApprove = isSuperAdmin(profile?.role);

  return (
    <div>
      <AdminPageHeader eyebrow="Events" title={mode === "payments" ? "Payments" : "Participants"} description={mode === "payments" ? "Review payment proofs and transaction IDs." : "All event registrations. Approve or reject pending registrations."} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, code, event..." className="w-full sm:max-w-sm border-[1px] border-border bg-background px-3 py-2 text-sm" />
        <select value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="border-[1px] border-border bg-background px-3 py-2 text-sm">
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      {loading ? <p className="text-sm text-muted-foreground">Loading...</p> : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="border-[1px] border-border bg-card p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-2 items-center">
                    <p className="font-medium">{r.name}</p>
                    <span className="font-mono text-[10px] uppercase tracking-widest border px-2 py-0.5">{r.status}</span>
                    <span className="font-mono text-[10px] uppercase tracking-widest border px-2 py-0.5">{r.payment_status}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{r.event_title}</p>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">{r.registration_code} · {r.amount_due} {r.currency}</p>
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
          {filtered.length === 0 && <p className="text-sm text-muted-foreground">No records found.</p>}
        </div>
      )}
    </div>
  );
}
