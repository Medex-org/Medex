import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { supabase } from "@/lib/supabase";

type CardData = {
  found: boolean;
  member_code?: string;
  status?: "active" | "expired" | "revoked" | "member" | string;
  start_date?: string | null;
  expiry_date?: string | null;
  is_lifetime?: boolean;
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
  const activeMember = data?.found && (data.status === "active" || data.status === "member");
  const statusLabel = !data?.found ? "Not found" : data.status === "active" || data.status === "member" ? "Active member" : data.status === "expired" ? "Expired membership" : "Membership not active";
  const statusColor = activeMember ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-amber-800 bg-amber-50 border-amber-200";
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <Layout>
      <PageMeta title={data?.found ? `${name} | MEDX Member` : "Member verification | MEDX"} description="Verify a MEDX member card." />
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-3">Member verification</p>
              <h1 className="text-3xl font-semibold text-primary">MEDX Member Card</h1>
            </div>
            {data?.found && <button onClick={() => window.print()} className="no-print border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Print</button>}
          </div>

          {loading ? <p className="text-sm text-muted-foreground">Loading...</p> : !data?.found ? (
            <div className="border-[1px] border-border bg-card p-8">
              <p className="font-semibold text-primary mb-2">Member not found</p>
              <p className="text-sm text-muted-foreground">This member ID could not be verified. Check the link or QR code and try again.</p>
            </div>
          ) : (
            <div className="border-[1px] border-border bg-card overflow-hidden print-card">
              <div className="p-6 sm:p-8 border-b-[1px] border-border bg-gradient-to-br from-accent/10 to-transparent">
                <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-accent/10 overflow-hidden border-[2px] border-background shadow-sm flex items-center justify-center text-3xl sm:text-4xl font-semibold text-accent shrink-0 self-center sm:self-start">
                    {avatar ? <img src={avatar} alt={name} className="w-full h-full object-cover" /> : name.slice(0,1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${statusColor}`}>
                        {activeMember ? "Verified" : "Status"}: {statusLabel}
                      </span>
                      {data.profile_public ? <span className="inline-flex items-center border border-border px-2 py-0.5 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Public profile</span> : null}
                    </div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-accent mb-1">MEDX Member Card</p>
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
                    <p className="text-sm"><span className="font-medium text-primary">Status:</span> <span className="text-muted-foreground">{activeMember ? "Active MEDX member" : statusLabel}</span></p>
                    {data.start_date && <p className="text-sm mt-1"><span className="font-medium text-primary">Member since:</span> <span className="text-muted-foreground">{new Date(data.start_date).toLocaleDateString()}</span></p>}
                    {data.is_lifetime
                      ? <p className="text-sm mt-1"><span className="font-medium text-primary">Membership term:</span> <span className="text-muted-foreground">Lifetime</span></p>
                      : data.expiry_date && <p className="text-sm mt-1"><span className="font-medium text-primary">Valid until:</span> <span className="text-muted-foreground">{new Date(data.expiry_date).toLocaleDateString()}</span></p>}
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
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=0&data=${encodeURIComponent(shareUrl)}`}
                    alt="Verification QR"
                    width={140}
                    height={140}
                    className="border border-border bg-white p-1"
                    loading="lazy"
                  />
                  <p className="text-[11px] text-muted-foreground mt-3 break-all">{shareUrl}</p>
                </div>
              </div>

              <div className="px-6 sm:px-8 py-4 border-t-[1px] border-border flex flex-wrap gap-2 no-print">
                <button type="button" onClick={() => { navigator.clipboard?.writeText(shareUrl); }} className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Copy link</button>
                <button type="button" onClick={() => { navigator.clipboard?.writeText(`My MEDX member card: ${shareUrl}`); }} className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Copy share message</button>
                <Link href="/" className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">medx.org.pk</Link>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground mt-6 no-print">This page verifies a MEDX member ID. Contact MEDX for confirmation.</p>
        </div>
      </section>
    </Layout>
  );
}
