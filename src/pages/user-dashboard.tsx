import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/admin/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

type ProfileForm = {
  fullName: string; headline: string; bio: string; email: string; phone: string; whatsapp: string;
  campus: string; institution: string; degreeProgram: string; yearOfStudy: string; country: string; city: string;
  linkedinUrl: string; instagramUrl: string; profilePublic: boolean;
};

const emptyForm: ProfileForm = { fullName:"",headline:"",bio:"",email:"",phone:"",whatsapp:"",campus:"",institution:"",degreeProgram:"",yearOfStudy:"",country:"",city:"",linkedinUrl:"",instagramUrl:"",profilePublic:false };

function formFrom(profile: any, user: any): ProfileForm {
  return {
    fullName: profile?.full_name || "", headline: profile?.headline || "", bio: profile?.bio || "",
    email: user?.email || profile?.email || "", phone: profile?.phone || "", whatsapp: profile?.whatsapp_contact || "",
    campus: profile?.campus || "", institution: profile?.institution || "", degreeProgram: profile?.degree_program || "",
    yearOfStudy: profile?.year_of_study || "", country: profile?.country || "", city: profile?.city || "",
    linkedinUrl: profile?.linkedin_url || "", instagramUrl: profile?.instagram_url || "", profilePublic: !!profile?.profile_public,
  };
}

function avatarUrl(path: string | null | undefined) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

export default function UserDashboard() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.rpc("get_my_dashboard");
    if (error) setError(error.message);
    else { setData(data); setForm(formFrom(data?.profile || profile, user)); }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { if (!loading && (profile || user) && !data) setForm(formFrom(profile, user)); }, [loading, profile?.id, user?.id]);
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);

  const source = data?.profile || profile || {};
  const avatar = avatarPreview || avatarUrl(source.avatar_path);

  async function onAvatarChange(file: File | null) {
    setAvatarFile(file);
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarPreview(file ? URL.createObjectURL(file) : null);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true); setSaveErr(""); setSaveMsg("");
    try {
      const fullName = form.fullName.trim();
      const email = form.email.trim();
      if (!fullName) throw new Error("Full name is required.");
      if (!email) throw new Error("Email is required.");

      let avatar_path = (source.avatar_path as string | null) || null;
      if (avatarFile) {
        if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(avatarFile.type)) throw new Error("Avatar must be a JPG, PNG, or WebP image.");
        if (avatarFile.size > 5 * 1024 * 1024) throw new Error("Avatar must be 5 MB or less.");
        const ext = (avatarFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `${user.id}/avatar-${Date.now()}.${ext}`;
        const up = await supabase.storage.from("avatars").upload(path, avatarFile, { upsert: true, contentType: avatarFile.type });
        if (up.error) throw up.error;
        avatar_path = path;
      }

      const { error } = await supabase.from("profiles").update({
        full_name: fullName, email, phone: form.phone.trim() || null, whatsapp_contact: form.whatsapp.trim() || null,
        campus: form.campus.trim() || null, institution: form.institution.trim() || null, degree_program: form.degreeProgram.trim() || null,
        year_of_study: form.yearOfStudy.trim() || null, country: form.country.trim() || null, city: form.city.trim() || null,
        headline: form.headline.trim() || null, bio: form.bio.trim() || null,
        linkedin_url: form.linkedinUrl.trim() || null, instagram_url: form.instagramUrl.trim() || null,
        profile_public: !!form.profilePublic,
        avatar_path, updated_at: new Date().toISOString(),
      }).eq("id", user.id);
      if (error) throw error;

      const authUpdate: { email?: string; password?: string; data?: any } = { data: { full_name: fullName } };
      if (email !== (user.email || "")) authUpdate.email = email;
      const { error: authErr } = await supabase.auth.updateUser(authUpdate);
      if (authErr) throw authErr;

      await refreshProfile();
      await load();
      setAvatarFile(null);
      if (avatarPreview) { URL.revokeObjectURL(avatarPreview); setAvatarPreview(null); }
      setSaveMsg(email !== (user.email || "") ? "Profile saved. If you changed your email, confirm it from the link sent to the new address." : "Profile saved.");
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : "Could not save profile.");
    } finally { setSaving(false); }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwErr(""); setPwMsg("");
    if (newPassword.length < 6) { setPwErr("Password must be at least 6 characters."); return; }
    if (newPassword !== confirmPassword) { setPwErr("Passwords do not match."); return; }
    setPwSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwSaving(false);
    if (error) { setPwErr(error.message); return; }
    setNewPassword(""); setConfirmPassword(""); setPwMsg("Password updated.");
  }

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
          {loading ? <p className="text-sm text-muted-foreground">Loading...</p> : (<>
            {(() => {
              const checks = [profile?.full_name, profile?.headline, profile?.bio, profile?.campus || profile?.institution, profile?.country || profile?.city, profile?.avatar_path, profile?.phone || profile?.whatsapp_contact, profile?.linkedin_url || profile?.instagram_url];
              const done = checks.filter(Boolean).length;
              const pct = Math.round((done / checks.length) * 100);
              return (
                <div className="mb-6 border-[1px] border-border bg-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-primary">Profile completeness</p>
                    <p className="text-xs text-muted-foreground mt-0.5">A complete profile makes your member card and verification page more useful.</p>
                  </div>
                  <div className="min-w-[220px]">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1"><span>{done}/{checks.length} completed</span><span>{pct}%</span></div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
                  </div>
                </div>
              );
            })()}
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
                          <RegAccess slug={r.event_slug} status={r.status} registrationCode={r.registration_code} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-[1px] border-border bg-card p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 className="text-lg font-semibold">Notifications</h2>
                    {notifications.some((n:any)=>!n.read_at) && (
                      <button
                        type="button"
                        className="text-xs font-semibold uppercase tracking-widest text-accent hover:underline"
                        onClick={async () => {
                          const unread = notifications.filter((n:any)=>!n.read_at).map((n:any)=>n.id);
                          if (unread.length===0) return;
                          const now = new Date().toISOString();
                          await supabase.from("notifications").update({ read_at: now }).in("id", unread);
                          setData((d:any)=> d ? ({...d, notifications: (d.notifications||[]).map((n:any)=> ({...n, read_at: n.read_at || now}))}) : d);
                        }}
                      >Mark all read</button>
                    )}
                  </div>
                  {notifications.length === 0 ? <p className="text-sm text-muted-foreground">No notifications yet.</p> : (
                    <div className="space-y-3">
                      {notifications.map((n: any) => (
                        <div key={n.id} className={`border-b-[1px] border-border pb-3 last:border-0 last:pb-0 ${n.read_at ? "opacity-70" : ""}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium">{!n.read_at && <span className="inline-block h-2 w-2 rounded-full bg-accent mr-2 align-middle" />}{n.title}</p>
                              <p className="text-sm text-muted-foreground">{n.body}</p>
                              <p className="text-[11px] text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
                            </div>
                            {!n.read_at && <button type="button" className="text-[11px] text-accent hover:underline shrink-0" onClick={async ()=>{ const now=new Date().toISOString(); await supabase.from('notifications').update({read_at:now}).eq('id',n.id); setData((d:any)=> d ? ({...d, notifications:(d.notifications||[]).map((x:any)=>x.id===n.id?{...x,read_at:now}:x)}) : d); }}>Read</button>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="border-[1px] border-border bg-card p-6">
                  <h2 className="text-lg font-semibold mb-1">My MEDX ID card</h2>
                  <p className="text-xs text-muted-foreground mb-4">Your virtual MEDX member card. Share it as proof of membership.</p>
                  {(() => {
                    const memberCode = membership?.member_code || (profile as any)?.member_code || null;
                    const cardUrl = memberCode ? `${window.location.origin}/member/${memberCode}` : "";
                    return memberCode ? (
                    <div className="space-y-2 text-sm">
                      <p><strong>Status:</strong> <span className="text-emerald-700 font-medium">Active member</span></p>
                      <p><strong>Member ID:</strong> <span className="font-mono">{memberCode}</span></p>
                      <p><strong>Member since:</strong> {new Date((membership?.start_date || (user as any)?.created_at || Date.now()) as any).toLocaleDateString()}</p>
                      {membership?.is_lifetime ? <p><strong>Membership term:</strong> Lifetime</p> : membership?.expiry_date ? <p><strong>Valid until:</strong> {new Date(membership.expiry_date).toLocaleDateString()}</p> : null}
                      <div className="mt-4 border-[1px] border-accent/30 bg-accent/5 p-4 print-card">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-accent/10 overflow-hidden border-[2px] border-background shadow-sm flex items-center justify-center text-2xl sm:text-3xl font-semibold text-accent shrink-0">
                              {avatar ? <img src={avatar} alt={profile?.full_name || "Member"} className="h-full w-full object-cover" /> : (profile?.full_name || user?.email || "?").slice(0, 1).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-widest text-accent mb-1">MEDX Member Card</p>
                              <p className="font-semibold">{profile?.full_name || user?.email}</p>
                              <p className="text-xs text-muted-foreground font-mono">{memberCode}</p>
                              <p className="text-[11px] text-emerald-700 mt-2 font-medium">Verified MEDX Member</p>
                            </div>
                          </div>
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=96x96&margin=0&data=${encodeURIComponent(cardUrl)}`}
                            alt="Verification QR"
                            width={96}
                            height={96}
                            className="border border-border bg-white p-1 shrink-0"
                            loading="lazy"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-3 no-print">
                        <Link href={`/member/${memberCode}`} className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Open card</Link>
                        <button type="button" onClick={() => { navigator.clipboard?.writeText(cardUrl); }} className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Copy link</button>
                        <button type="button" onClick={() => { navigator.clipboard?.writeText(`My MEDX member card: ${cardUrl}`); }} className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Copy share message</button>
                        <button type="button" onClick={() => window.print()} className="inline-flex items-center border-[1px] border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest hover:border-accent/40">Print</button>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-2 no-print">{form.profilePublic ? "Public profile is on — your card link shows the profile details you filled in." : "Your card verifies your member ID. Turn on “Public profile” below if you want this link to also show your profile/socials."}</p>
                    </div>
                    ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">Your member card will appear here once your account is ready. Try refreshing, or sign out and back in.</p>
                    </div>
                    );
                  })()}
                </div>

                <div className="border-[1px] border-border bg-card p-6">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-16 h-16 rounded-full bg-muted overflow-hidden border-[1px] border-border flex items-center justify-center text-lg font-semibold text-muted-foreground shrink-0">
                      {avatar ? <img src={avatar} alt="Avatar" className="w-full h-full object-cover" /> : (form.fullName || user?.email || "?").slice(0,1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold leading-tight">{source.full_name || "Your profile"}</h2>
                      <p className="text-xs text-muted-foreground truncate">{source.email || user?.email}</p>
                      {source.headline ? <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{source.headline}</p> : null}
                    </div>
                  </div>

                  <form onSubmit={saveProfile} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="avatar">Profile photo</Label>
                      <Input id="avatar" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e)=>onAvatarChange(e.target.files?.[0]||null)} />
                      <p className="text-[11px] text-muted-foreground">JPG/PNG/WebP, max 5 MB.</p>
                    </div>
                    <div className="space-y-1.5"><Label htmlFor="fullName">Full name *</Label><Input id="fullName" value={form.fullName} onChange={(e)=>setForm({...form,fullName:e.target.value})} required /></div>
                    <div className="space-y-1.5"><Label htmlFor="headline">Headline</Label><Input id="headline" value={form.headline} onChange={(e)=>setForm({...form,headline:e.target.value})} placeholder="e.g. MBBS student, researcher" /></div>
                    <div className="space-y-1.5"><Label htmlFor="bio">Bio</Label><Textarea id="bio" value={form.bio} onChange={(e)=>setForm({...form,bio:e.target.value})} rows={3} placeholder="A short bio" /></div>
                    <div className="space-y-1.5"><Label htmlFor="pemail">Email *</Label><Input id="pemail" type="email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} required /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label htmlFor="phone">Phone</Label><Input id="phone" value={form.phone} onChange={(e)=>setForm({...form,phone:e.target.value})} /></div>
                      <div className="space-y-1.5"><Label htmlFor="wa">WhatsApp</Label><Input id="wa" value={form.whatsapp} onChange={(e)=>setForm({...form,whatsapp:e.target.value})} /></div>
                    </div>
                    <div className="space-y-1.5"><Label htmlFor="institution">Institution</Label><Input id="institution" value={form.institution} onChange={(e)=>setForm({...form,institution:e.target.value})} /></div>
                    <div className="space-y-1.5"><Label htmlFor="campus">Campus</Label><Input id="campus" value={form.campus} onChange={(e)=>setForm({...form,campus:e.target.value})} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label htmlFor="degree">Degree / Program</Label><Input id="degree" value={form.degreeProgram} onChange={(e)=>setForm({...form,degreeProgram:e.target.value})} /></div>
                      <div className="space-y-1.5"><Label htmlFor="yos">Year of study</Label><Input id="yos" value={form.yearOfStudy} onChange={(e)=>setForm({...form,yearOfStudy:e.target.value})} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label htmlFor="country">Country</Label><Input id="country" value={form.country} onChange={(e)=>setForm({...form,country:e.target.value})} /></div>
                      <div className="space-y-1.5"><Label htmlFor="city">City</Label><Input id="city" value={form.city} onChange={(e)=>setForm({...form,city:e.target.value})} /></div>
                    </div>
                    <div className="space-y-1.5"><Label htmlFor="linkedin">LinkedIn URL</Label><Input id="linkedin" value={form.linkedinUrl} onChange={(e)=>setForm({...form,linkedinUrl:e.target.value})} placeholder="https://..." /></div>
                    <div className="space-y-1.5"><Label htmlFor="instagram">Instagram URL</Label><Input id="instagram" value={form.instagramUrl} onChange={(e)=>setForm({...form,instagramUrl:e.target.value})} placeholder="https://..." /></div>
                    <label className="flex items-start gap-3 border-[1px] border-border p-3 text-sm">
                      <input type="checkbox" className="mt-1" checked={form.profilePublic} onChange={(e)=>setForm({...form,profilePublic:e.target.checked})} />
                      <span><span className="font-medium text-primary">Make my profile public</span><span className="block text-xs text-muted-foreground mt-0.5">Your member card/ID is always verifiable. Turn this on to also show your photo, headline, bio, campus/institution, location and social links on your card link. Email/phone/WhatsApp are never shown.</span></span>
                    </label>
                    {saveErr && <p className="text-sm text-destructive">{saveErr}</p>}
                    {saveMsg && <p className="text-sm text-accent">{saveMsg}</p>}
                    <Button type="submit" disabled={saving} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">{saving ? "Saving..." : "Save profile"}</Button>
                  </form>

                  <div className="mt-6 pt-6 border-t-[1px] border-border">
                    <h3 className="text-sm font-semibold mb-3">Change password</h3>
                    <form onSubmit={changePassword} className="space-y-3">
                      <div className="space-y-1.5"><Label htmlFor="newpw">New password</Label><Input id="newpw" type="password" value={newPassword} onChange={(e)=>setNewPassword(e.target.value)} minLength={6} autoComplete="new-password" /></div>
                      <div className="space-y-1.5"><Label htmlFor="confpw">Confirm new password</Label><Input id="confpw" type="password" value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} minLength={6} autoComplete="new-password" /></div>
                      {pwErr && <p className="text-sm text-destructive">{pwErr}</p>}
                      {pwMsg && <p className="text-sm text-accent">{pwMsg}</p>}
                      <Button type="submit" variant="outline" disabled={pwSaving} className="w-full">{pwSaving ? "Updating..." : "Update password"}</Button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </>)}
        </div>
      </section>
    </Layout>
  );
}

function RegAccess({ slug, status, registrationCode }: { slug: string; status: string; registrationCode: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [paymentInstructions, setPaymentInstructions] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    supabase.rpc("get_event_access", { p_slug: slug }).then(({ data }) => {
      if (!active) return;
      const access = (data as any)?.access;
      setLink(status === "approved" && access?.unlocked ? access.join_link : null);
      setPaymentInstructions(status === "pending" ? access?.payment_instructions || null : null);
    });
    return () => { active = false; };
  }, [slug, status]);
  if (status !== "approved") return (
    <div className="mt-2 space-y-1">
      {paymentInstructions && <p className="text-xs text-muted-foreground whitespace-pre-line"><strong>Payment instructions:</strong> {paymentInstructions}</p>}
      <p className="text-xs text-muted-foreground">Use your account email and full name as the payment reference. Give registration ID <span className="font-mono">{registrationCode}</span> to MEDX admin for matching. Access is locked until approval.</p>
    </div>
  );
  if (!link) return <p className="text-xs text-muted-foreground mt-2">Approved. Join link will appear here when set by admin.</p>;
  return <p className="text-xs mt-2"><span className="text-muted-foreground">Join link: </span><a className="text-accent underline break-all" href={link} target="_blank" rel="noreferrer">{link}</a></p>;
}
