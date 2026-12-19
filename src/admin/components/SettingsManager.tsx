import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "./AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isSuperAdmin } from "../auth/access";
import { useAuth } from "../auth/AuthProvider";

export function SettingsManager() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [months, setMonths] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("settings").select("key,value").in("key", ["membership.price_amount","membership.currency","membership.duration_months"]).then(({ data }) => {
      (data || []).forEach((r: any) => {
        if (r.key === "membership.price_amount") setPrice(r.value?.value == null ? "" : String(r.value.value));
        if (r.key === "membership.currency") setCurrency(r.value?.value || "PKR");
        if (r.key === "membership.duration_months") setMonths(r.value?.value == null ? "" : String(r.value.value));
      });
    });
  }, []);

  async function save() {
    if (!isSuperAdmin(profile?.role)) { toast({ title: "Only super admins can save settings", variant: "destructive" }); return; }
    setSaving(true);
    const rows = [
      { key: "membership.price_amount", value: { value: price === "" ? null : Number(price) }, updated_at: new Date().toISOString() },
      { key: "membership.currency", value: { value: currency || "PKR" }, updated_at: new Date().toISOString() },
      { key: "membership.duration_months", value: { value: months === "" ? null : Number(months) }, updated_at: new Date().toISOString() },
    ];
    const { error } = await supabase.from("settings").upsert(rows as any, { onConflict: "key" });
    setSaving(false);
    if (error) toast({ title: "Could not save settings", description: error.message, variant: "destructive" });
    else toast({ title: "Settings saved" });
  }

  return (
    <div>
      <AdminPageHeader eyebrow="Settings" title="System settings" description="Membership price/currency/duration. Event prices and payment instructions are configured per event." />
      <div className="max-w-xl border-[1px] border-border bg-card p-6 space-y-4">
        <div className="space-y-1.5"><Label>Membership price amount</Label><Input type="number" min="0" step="0.01" value={price} onChange={(e)=>setPrice(e.target.value)} placeholder="e.g. 2000" /></div>
        <div className="space-y-1.5"><Label>Membership currency</Label><Input value={currency} onChange={(e)=>setCurrency(e.target.value)} placeholder="PKR" /></div>
        <div className="space-y-1.5"><Label>Membership duration (months)</Label><Input type="number" min="1" step="1" value={months} onChange={(e)=>setMonths(e.target.value)} placeholder="e.g. 12" /></div>
        <p className="text-xs text-muted-foreground">Membership applications are blocked until price and duration are set.</p>
        <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button>
      </div>
    </div>
  );
}
