"use client";
import { useQueryClient } from "@tanstack/react-query";
import { Bookmark, Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { api, useApi } from "@/lib/api";

export type SavedItem = { kind: string; ref: string; list_name: string };

export default function SaveButton({ kind, refId, list = "wishlist", label }: { kind: string; refId: string | number; list?: "wishlist" | "favourite"; label?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const me = useApi("/auth/me").data;
  const saved = useApi<SavedItem[]>(me ? "/me/saved" : null).data ?? [];
  const item = { kind, ref: String(refId), list_name: list };
  const on = saved.some((s) => s.kind === kind && s.ref === item.ref && s.list_name === list);
  const Icon = list === "wishlist" ? Bookmark : Heart;
  const name = label ?? (list === "wishlist" ? "Wishlist" : "Favourite");
  return (
    <button type="button" aria-pressed={on} aria-label={`${on ? "Remove from" : "Add to"} ${list}`} className="chip inline-flex items-center gap-1.5"
      onClick={async () => {
        if (!me) return router.push("/account");
        await api(on ? "/me/saved/remove" : "/me/saved", { method: on ? "POST" : "PUT", body: item });
        qc.invalidateQueries({ queryKey: ["/me/saved"] });
      }}>
      <Icon size={13} fill={on ? "currentColor" : "none"} /> {name}
    </button>
  );
}
