import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/admin/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

export default function UserDashboard() {
  const { user, profile, signOut } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.rpc("get_my_dashboard");
    if (error) setError(error.message);
    else setData(data);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const regs = data?.registrations || [];
  const membership = data?.active_membership;
  const applications = data?.membership_applications || [];
  const notifications = data?.notifications || [];

  return (
    <Layout>
      <PageMeta title="My dashboard" description="Your MEDX registrations and membership." noindex />
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-3">My dashboard</p>
              <h1 className="text-3xl font-semibold text-primary">Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}</h1>
              <p className="text-sm text-muted-foreground mt-2">{user?.email}</p>
            </div>
            <Button variant="outline" onClick={() => signOut()}>Sign out</Button>
          </div>
          {error && <p className="text-sm text-destructive mb-4">{error}</p>}
          {loading ? <p className="text-sm text-muted-foreground">Loading...</p> : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="border-[1px] border-border bg-card p-6">
                  <h2 className="text-lg font-semibold mb-4">My registrations</h2>
                  {regs.length === 0 ? <p className="text-sm text-muted-foreground">No registrations yet. <Link href="/events/" className="text-accent underline">Browse events</Link>.</p> : (
                    <div className="space-y-3">
                      {regs.map((r: any) => (
                        <div key={r.id} className="border-[1px] border-border p-4">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="font-medium">{r.event_title}</p>
                              <p className="text-xs text-muted-foreground font-mono mt-1">{r.registration_code} · {r.status} · {r.payment_status}</p>
                              <p className="text-xs text-muted-foreground mt-1">{[r.event_date,r.event_time,r.event_timezone].filter(Boolean).join(" · ")}</p>
                            </div>
                            <Link href={`/events/${r.event_slug}`} className="text-xs font-semibold uppercase tracking-widest text-accent">Open</Link>
                          </div>
                          <RegAccess slug={r.event_slug} status={r.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-[1px] border-border bg-card p-6">
                  <h2 className="text-lg font-semibold mb-4">Notifications</h2>
                  {notifications.length === 0 ? <p className="text-sm text-muted-foreground">No notifications yet.</p> : (
                    <div className="space-y-3">
                      {notifications.map((n: any) => (
                        <div key={n.id} className="border-b-[1px] border-border pb-3 last:border-0 last:pb-0">
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="text-sm text-muted-foreground">{n.body}</p>
                          <p className="text-[11px] text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="border-[1px] border-border bg-card p-6">
                  <h2 className="text-lg font-semibold mb-4">Membership</h2>
                  {membership ? (
                    <div className="space-y-2 text-sm">
                      <p><strong>Status:</strong> Active</p>
                      <p><strong>Member ID:</strong> {membership.member_code}</p>
                      <p><strong>Start:</strong> {new Date(membership.start_date).toLocaleDateString()}</p>
                      <p><strong>Expiry:</strong> {new Date(membership.expiry_date).toLocaleDateString()}</p>
                      <div className="mt-4 border-[1px] border-accent/30 bg-accent/5 p-4">
                        <p className="font-mono text-[10px] uppercase tracking-widest text-accent mb-1">MEDX E-Card</p>
                        <p className="font-semibold">{profile?.full_name || user?.email}</p>
                        <p className="text-xs text-muted-foreground">{membership.member_code}</p>
                        <p className="text-xs text-muted-foreground">Valid until {new Date(membership.expiry_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">
                      <p className="mb-3">No active membership.</p>
                      {applications[0] ? <p className="mb-3">Latest application: <span className="font-mono text-xs">{applications[0].application_code}</span> ({applications[0].status})</p> : null}
                      <Link href="/membership" className="text-accent underline">Apply for membership</Link>
                    </div>
                  )}
                </div>

                <div className="border-[1px] border-border bg-card p-6">
                  <h2 className="text-lg font-semibold mb-3">Profile</h2>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>{profile?.full_name || "—"}</p>
                    <p>{profile?.email || user?.email}</p>
                    <p>{(profile as any)?.campus || "Campus not set"}</p>
                    <p>{[(profile as any)?.city, (profile as any)?.country].filter(Boolean).join(", ") || "Location not set"}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}

function RegAccess({ slug, status }: { slug: string; status: string }) {
  const [link, setLink] = useState<string | null>(null);
  useEffect(() => {
    if (status !== "approved") return;
    let active = true;
    supabase.rpc("get_event_access", { p_slug: slug }).then(({ data }) => {
      if (!active) return;
      const access = (data as any)?.access;
      setLink(access?.unlocked ? access.join_link : null);
    });
    return () => { active = false; };
  }, [slug, status]);
  if (status !== "approved") return <p className="text-xs text-muted-foreground mt-2">Access locked until approval.</p>;
  if (!link) return <p className="text-xs text-muted-foreground mt-2">Approved. Join link will appear here when set by admin.</p>;
  return <p className="text-xs mt-2"><span className="text-muted-foreground">Join link: </span><a className="text-accent underline break-all" href={link} target="_blank" rel="noreferrer">{link}</a></p>;
}
