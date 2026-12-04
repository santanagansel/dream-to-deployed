import { useEffect, useState, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { computeAccess, todayISO, type AccessState } from "@/lib/access";
import type { Database } from "@/integrations/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isMaster, setIsMaster] = useState(false);
  const [isSchool, setIsSchool] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<{ is_member: boolean; status: Profile["status"]; expires_at: string | null; owner_name: string } | null>(null);

  const load = useCallback(async (s: Session | null) => {
    setSession(s);
    if (!s) {
      setProfile(null);
      setIsMaster(false);
      setIsSchool(false);
      setLoading(false);
      return;
    }
    const [{ data: p }, { data: roles }, { data: t }, { data: sch }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", s.user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", s.user.id),
      supabase.rpc("tenant_access"),
      supabase.from("school_accounts").select("user_id").eq("user_id", s.user.id).maybeSingle(),
    ]);
    setIsSchool(!!sch);
    setTenant(t?.[0] ?? null);
    setProfile(p ?? null);
    setIsMaster(!!roles?.some((r) => r.role === "master"));
    setLoading(false);
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => void load(s), 0);
    });
    void supabase.auth.getSession().then(({ data: d }) => load(d.session));
    return () => data.subscription.unsubscribe();
  }, [load]);

  // Team members inherit the owner's approval and due date.
  const isMember = !!tenant?.is_member;
  const access: AccessState | null = profile
    ? computeAccess(isMember && tenant
      ? { isMaster: false, status: tenant.status, expiresAt: tenant.expires_at }
      : { isMaster, status: profile.status, expiresAt: profile.expires_at }, todayISO())
    : null;

  const expiresAt = isMember && tenant ? tenant.expires_at : profile?.expires_at ?? null;
  return { session, profile, isMaster: isMaster && !isMember, isMember, isSchool, access, expiresAt, loading, reload: () => load(session) };
}
