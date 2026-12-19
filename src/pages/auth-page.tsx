import { useState } from "react";
import { Link, useLocation } from "wouter";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { Layout } from "@/components/layout";
import { PageMeta } from "@/components/ui/page-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/admin/auth/AuthProvider";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const { session } = useAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  if (session) {
    navigate("/dashboard");
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!supabaseConfigured) {
      setError("Supabase is not configured for this deployment.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() || undefined },
            emailRedirectTo: `${window.location.origin}/dashboard`,
          },
        });
        if (error) throw error;
        // Email confirmation both ways:
        // - if session is returned, user is logged in now
        // - if not, confirmation email was sent
        if (data.session) {
          navigate("/dashboard");
          return;
        }
        setNotice("Account created. Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  const isSignup = mode === "signup";
  return (
    <Layout>
      <PageMeta title={isSignup ? "Create account" : "Sign in"} description="MEDX member account access." noindex />
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-md mx-auto">
          <p className="font-mono text-xs uppercase tracking-widest text-secondary mb-4">Member account</p>
          <h1 className="text-3xl font-semibold text-primary mb-2">{isSignup ? "Create your account" : "Sign in"}</h1>
          <p className="text-sm text-muted-foreground mb-8">
            {isSignup ? "Use your email and a password. You'll use this account for event registrations and membership." : "Access your registrations, membership, and event links."}
          </p>
          <div className="border-[1px] border-border bg-card p-6">
            <form onSubmit={onSubmit} className="space-y-4">
              {isSignup && (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={isSignup ? "new-password" : "current-password"} />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              {notice && <p className="text-sm text-accent">{notice}</p>}
              <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={loading}>
                {loading ? "Please wait..." : isSignup ? "Create account" : "Sign in"}
              </Button>
            </form>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {isSignup ? (
              <>Already have an account? <Link href="/login" className="text-accent underline underline-offset-2">Sign in</Link></>
            ) : (
              <>Need an account? <Link href="/signup" className="text-accent underline underline-offset-2">Create one</Link></>
            )}
          </p>
        </div>
      </section>
    </Layout>
  );
}
