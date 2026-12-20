import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { supabase } from "@/lib/supabase";

type CardData = {
  found: boolean;
  member_code?: string;
  status?: "active" | "expired" | "revoked" | string;
  start_date?: string;
  expiry_date?: string;
  profile_public?: boolean;
  profile?: {
    full_name: string | null; avatar_path: string | null; headline: string | null; bio: string | null;
    institution: string | null; campus: string | null; country: string | null; city: string | null;
    linkedin_url: string | null; instagram_url: string | null;
  };
};

function avatarUrl(path: string | null | undefined) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

export default function MemberCard() {
  const [, params] = useRoute("/member/:code");
  const code = (params as { code?: string } | null)?.code || "";
  const [data, setData] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase.rpc("get_public_member_card", { p_member_code: code });
      if (active) { setData((data as CardData) || { found: false }); setLoading(false); }
    })();
    return () => { active = false; };
  }, [code]);

  const p = data?.profile;
  const name = p?.full_name || "MEDX Member";
  const avatar = avatarUrl(p?.avatar_path);
  const location = [p?.city, p?.country].filter(Boolean).join(", ");
  const place = p?.institution || p?.campus || null;
  const activeMember = data?.found && data.status === "active";
  const statusLabel = !data?.found ? "Not found" : data.status === "active" ? "Active member" : data.status === "expired" ? "Expired membership" : "Membership not active";
  const statusColor = activeMember ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-amber-800 bg-amber-50 border-amber-200";
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <Layout>
      <PageMeta title={data?.found ? `${name} | MEDX Member` : "Member verification | MEDX"} description="Verify a MEDX member profile." />
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Member verification</p>
          <h1 className="text-3xl font-semibold text-primary mb-6">MEDX Member Profile</h1>

          {loading ? <p className="text-sm text-muted-foreground">Loading...</p> : !data?.found ? (
            <div className="border-[1px] border-border bg-card p-8">
              <p className="font-semibold text-primary mb-2">Member not found</p>
              <p className="text-sm text-muted-foreground">This member ID could not be verified. Check the link or QR code and try again.</p>
            </div>
          ) : (
            <div className="border-[1px] border-border bg-card overflow-hidden">
              <div className="p-6 sm:p-8 border-b-[1px] border-border bg-gradient-to-br from-accent/10 to-transparent">
                <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                  <div className="w-24 h-24 rounded-full bg-muted overflow-hidden border-[2px] border-background shadow-sm flex items-center justify-center text-2xl font-semibold text-muted-foreground shrink-0">
                    {avatar ? <img src={avatar} alt={name} className="w-full h-full object-cover" /> : name.slice(0,1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${statusColor}`}>
                        {activeMember ? "Verified" : "Status"}: {statusLabel}
                      </span>
                      {data.profile_public ? <span className="inline-flex items-center border border-border px-2 py-0.5 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Public profile</span> : null}
                    </div>
                    <h2 className="text-2xl font-semibold text-primary">{name}</h2>
                    {p?.headline && <p className="text-sm text-muted-foreground mt-1">{p.headline}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {place && <span>{place}</span>}
                      {location && <span>{location}</span>}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Member ID</p>
                    <p className="font-mono text-sm font-semibold text-primary mt-1">{data.member_code}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Membership</p>
                    <p className="text-sm"><span className="font-medium text-primary">Valid until:</span> <span className="text-muted-foreground">{data.expiry_date ? new Date(data.expiry_date).toLocaleDateString() : "—"}</span></p>
                    {data.start_date && <p className="text-sm mt-1"><span className="font-medium text-primary">Member since:</span> <span className="text-muted-foreground">{new Date(data.start_date).toLocaleDateString()}</span></p>}
                  </div>
                  {p?.bio && (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-1">About</p>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{p.bio}</p>
                    </div>
                  )}
                  {(p?.linkedin_url || p?.instagram_url) && (
                    <div className="flex flex-wrap gap-3">
                      {p.linkedin_url && <a href={p.linkedin_url} target="_blank" rel="noreferrer" className="text-sm text-accent underline underline-offset-2">LinkedIn</a>}
                      {p.instagram_url && <a href={p.instagram_url} target="_blank" rel="noreferrer" className="text-sm text-accent underline underline-offset-2">Instagram</a>}
                    </div>
                  )}
                  {!data.profile_public && (
                    <p className="text-xs text-muted-foreground">This member has limited their public profile details. Membership status and ID are verified by MEDX.</p>
                  )}
                </div>

                <div className="sm:border-l-[1px] sm:border-border sm:pl-6">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Verify this card</p>
                  <p className="text-sm text-muted-foreground mb-3">Scan or open this link to confirm this member ID is issued by MEDX.</p>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=${encodeURIComponent(shareUrl)}`}
                    alt="Member verification QR code"
                    width={160}
                    height={160}
                    className="border-[1px] border-border bg-white p-2"
                    loading="lazy"
                  />
                  <p className="mt-3 text-[11px] text-muted-foreground break-all">{shareUrl}</p>
                </div>
              </div>

              <div className="px-6 sm:px-8 py-4 border-t-[1px] border-border bg-muted/30 flex items-center justify-between gap-4">
                <p className="text-[11px] text-muted-foreground">Issued by <span className="font-semibold text-primary">MEDX</span> · medx.org.pk</p>
                <Link href="/join" className="text-[11px] font-semibold uppercase tracking-widest text-accent">Join MEDX</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
