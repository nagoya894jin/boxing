import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Coach } from "./data";

export function useCoaches() {
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: e } = await supabase
        .from("coaches")
        .select(
          "id,slug,name,handle,role,spec,bio,hometown,years,signature_class,certifications,philosophy,image,sort_order",
        )
        .eq("status", "active")
        .order("sort_order", { ascending: true });
      if (e) throw e;
      const normalized: Coach[] = (data || []).map((c) => ({
        ...c,
        certifications: Array.isArray(c.certifications) ? (c.certifications as string[]) : [],
      }));
      setCoaches(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load coaches");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { coaches, loading, error, reload: load };
}

export function useCoach(slug: string | undefined) {
  const [coach, setCoach] = useState<Coach | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const { data, error: e } = await supabase
          .from("coaches")
          .select(
            "id,slug,name,handle,role,spec,bio,hometown,years,signature_class,certifications,philosophy,image,sort_order",
          )
          .eq("slug", slug)
          .maybeSingle();
        if (e) throw e;
        if (cancelled) return;
        if (!data) {
          setCoach(null);
        } else {
          setCoach({
            ...data,
            certifications: Array.isArray(data.certifications)
              ? (data.certifications as string[])
              : [],
          });
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load coach");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return { coach, loading, error };
}