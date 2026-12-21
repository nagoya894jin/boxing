import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { ClassItem, ClassSession } from "./data";

type ClassRow = {
  id: number;
  slug: string;
  tag: string;
  title: string;
  sub: string;
  body: string;
  category: string;
  level: string;
  intensity: number;
  duration: string;
  price: number;
  image: string;
  sort_order: number;
};

export function useClasses() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [classesRes, sessionsRes] = await Promise.all([
        supabase
          .from("classes")
          .select("id,slug,tag,title,sub,body,category,level,intensity,duration,price,image,sort_order")
          .eq("status", "active")
          .order("sort_order", { ascending: true }),
        supabase
          .from("class_sessions")
          .select("id,class_id,day,date_label,time_label,duration,coach,capacity,spots_left,sort_order")
          .order("sort_order", { ascending: true }),
      ]);

      if (classesRes.error) throw classesRes.error;
      if (sessionsRes.error) throw sessionsRes.error;

      const sessionMap = new Map<number, ClassSession[]>();
      (sessionsRes.data || []).forEach((s) => {
        const arr = sessionMap.get(s.class_id) || [];
        arr.push(s as ClassSession);
        sessionMap.set(s.class_id, arr);
      });

      const merged: ClassItem[] = (classesRes.data || []).map((c: ClassRow) => ({
        ...c,
        price: Number(c.price),
        sessions: sessionMap.get(c.id) || [],
      }));
      setClasses(merged);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load classes";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { classes, loading, error, reload: load };
}