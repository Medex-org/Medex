import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AdminPageHeader } from "./AdminPageHeader";
import { Button } from "@/components/ui/button";

export function NotificationsManager() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true);
    const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
    setRows(data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  async function markRead(id: string) {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    setRows((r) => r.map((n) => n.id === id ? { ...n, read_at: n.read_at || new Date().toISOString() } : n));
  }
  async function markAllRead() {
    const unread = rows.filter((n) => !n.read_at).map((n) => n.id);
    if (unread.length === 0) return;
    const now = new Date().toISOString();
    await supabase.from("notifications").update({ read_at: now }).in("id", unread);
    setRows((r) => r.map((n) => ({ ...n, read_at: n.read_at || now })));
  }
  const unread = rows.filter((n) => !n.read_at).length;
  return (
    <div>
      <AdminPageHeader eyebrow="System" title="Notifications" description="In-site notification log (phase 1). Email is a no-op hook." action={unread > 0 ? <Button variant="outline" onClick={markAllRead}>Mark all read ({unread})</Button> : undefined} />
      <div className="space-y-3">
        {rows.map((n) => (
          <div key={n.id} className={`border-[1px] border-border bg-card p-4 ${n.read_at ? "opacity-70" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{n.title} <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground ml-2">{n.type}</span>{!n.read_at && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-accent align-middle" />}</p>
                <p className="text-sm text-muted-foreground mt-1">{n.body}</p>
                <p className="text-xs text-muted-foreground mt-2">{new Date(n.created_at).toLocaleString()}</p>
              </div>
              {!n.read_at && <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>Mark read</Button>}
            </div>
          </div>
        ))}
        {!loading && rows.length === 0 && <p className="text-sm text-muted-foreground">No notifications yet.</p>}
      </div>
    </div>
  );
}
