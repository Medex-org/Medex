import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "./AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isSuperAdmin } from "../auth/access";
import { useAuth } from "../auth/AuthProvider";

const KEYS = [
  "membership.price_amount",
  "membership.currency",
  "membership.duration_months",
  "membership.is_lifetime",
  "membership.applications_open",
  "membership.payment_instructions",
] as const;

export function SettingsManager() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [months, setMonths] = useState("");
  const [isLifetime, setIsLifetime] = useState(false);
  const [applicationsOpen, setApplicationsOpen] = useState(false);
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("settings").select("key,value").in("key", [...KEYS]).then(({ data }) => {
      (data || []).forEach((r: any) => {
        if (r.key === "membership.price_amount") setPrice(r.value?.value == null ? "" : String(r.value.value));
        if (r.key === "membership.currency") setCurrency(r.value?.value || "PKR");
        if (r.key === "membership.duration_months") setMonths(r.value?.value == null ? "" : String(r.value.value));
        if (r.key === "membership.is_lifetime") setIsLifetime(Boolean(r.value?.value));
        if (r.key === "membership.applications_open") setApplicationsOpen(Boolean(r.value?.value));
        if (r.key === "membership.payment_instructions") setPaymentInstructions(String(r.value?.value || ""));
      });
    });
  }, []);

  async function save() {
    if (!isSuperAdmin(profile?.role)) {
      toast({ title: "Only super admins can save settings", variant: "destructive" });
      return;
    }
    const priceNum = price === "" ? null : Number(price);
    const monthsNum = months === "" ? null : Number(months);
    if (applicationsOpen) {
      if (priceNum == null || !Number.isFinite(priceNum) || priceNum <= 0) {
        toast({ title: "Set a valid price before opening applications", variant: "destructive" });
        return;
      }
      if (!paymentInstructions.trim()) {
        toast({ title: "Payment instructions are required before opening applications", variant: "destructive" });
        return;
      }
      if (!isLifetime && (monthsNum == null || !Number.isInteger(monthsNum) || monthsNum <= 0)) {
        toast({ title: "Set duration months or enable lifetime before opening applications", variant: "destructive" });
        return;
      }
    }

    setSaving(true);
    const rows = [
      { key: "membership.price_amount", value: { value: priceNum }, updated_at: new Date().toISOString() },
      { key: "membership.currency", value: { value: (currency || "PKR").trim().toUpperCase() }, updated_at: new Date().toISOString() },
      { key: "membership.duration_months", value: { value: isLifetime ? null : monthsNum }, updated_at: new Date().toISOString() },
      { key: "membership.is_lifetime", value: { value: isLifetime }, updated_at: new Date().toISOString() },
      { key: "membership.applications_open", value: { value: applicationsOpen }, updated_at: new Date().toISOString() },
      { key: "membership.payment_instructions", value: { value: paymentInstructions }, updated_at: new Date().toISOString() },
    ];
    const { error } = await supabase.from("settings").upsert(rows as any, { onConflict: "key" });
    setSaving(false);
    if (error) toast({ title: "Could not save settings", description: error.message, variant: "destructive" });
    else toast({ title: "Settings saved" });
  }

  return (
    <div>
      <AdminPageHeader eyebrow="Settings" title="System settings" description="Membership price/currency, lifetime or duration, payment instructions, and applications open toggle. Event settings are per event." />
      <div className="max-w-xl border-[1px] border-border bg-card p-6 space-y-4">
        <div className="space-y-1.5">
          <Label>Membership price amount</Label>
          <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 5" />
        </div>
        <div className="space-y-1.5">
          <Label>Membership currency</Label>
          <Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="USD" />
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={isLifetime} onChange={(e) => setIsLifetime(e.target.checked)} />
          Lifetime membership (no expiry)
        </label>
        <div className="space-y-1.5">
          <Label>Membership duration (months)</Label>
          <Input type="number" min="1" step="1" value={months} onChange={(e) => setMonths(e.target.value)} placeholder="e.g. 12" disabled={isLifetime} />
          <p className="text-xs text-muted-foreground">{isLifetime ? "Duration is disabled for lifetime memberships." : "Required for dated memberships."}</p>
        </div>
        <div className="space-y-1.5">
          <Label>Payment instructions</Label>
          <Textarea value={paymentInstructions} onChange={(e) => setPaymentInstructions(e.target.value)} placeholder="How to pay, where to send payment, and what reference to use (account email + full name)." rows={5} />
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={applicationsOpen} onChange={(e) => setApplicationsOpen(e.target.checked)} />
          Membership applications open
        </label>
        <p className="text-xs text-muted-foreground">
          You can save draft settings while applications are closed. To open applications: price &gt; 0, payment instructions filled, and lifetime ON or duration months set. Users must use account email and full name as payment reference.
        </p>
        <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button>
      </div>
    </div>
  );
}
