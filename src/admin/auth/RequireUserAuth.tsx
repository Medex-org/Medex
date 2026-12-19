import { Redirect } from "wouter";
import { useAuth } from "./AuthProvider";
import { Spinner } from "@/components/ui/spinner";

export function RequireUserAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner className="size-6 text-accent" />
      </div>
    );
  }
  if (!session) return <Redirect to="/login" />;
  return <>{children}</>;
}
