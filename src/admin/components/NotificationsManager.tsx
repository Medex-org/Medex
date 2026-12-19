import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AdminPageHeader } from "./AdminPageHeader";

export function NotificationsManager() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100).then(({ data }) => setRows(data || []));
  }, []);
  return (
    <div>
      <AdminPageHeader eyebrow="System" title="Notifications" description="In-site notification log (phase 1). Email is a no-op hook." />
      <div className="space-y-3">
        {rows.map((n) => (
          <div key={n.id} className="border-[1px] border-border bg-card p-4">
            <p className="text-sm font-medium">{n.title} <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground ml-2">{n.type}</span></p>
            <p className="text-sm text-muted-foreground mt-1">{n.body}</p>
            <p className="text-xs text-muted-foreground mt-2">{new Date(n.created_at).toLocaleString()}</p>
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No notifications yet.</p>}
      </div>
    </div>
  );
}
