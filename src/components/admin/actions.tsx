"use client";

import { api } from "@/lib/api";
import { confirmDialog, promptDialog, useAction } from "../client";
import { cn } from "../ui";

type Variant = "primary" | "danger" | "ghost" | "green";
const CLS: Record<Variant, string> = {
  primary: "bg-brand-500 text-white hover:bg-brand-600",
  danger: "bg-white text-red-500 ring-1 ring-red-200 hover:bg-red-50",
  ghost: "bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50",
  green: "bg-emerald-500 text-white hover:bg-emerald-600",
};

/** Small table-row action button: optional confirm / reason prompt, then API call + refresh */
export function RowAction({
  path,
  method = "POST",
  body,
  label,
  variant = "ghost",
  confirm,
  prompt,
  promptKey = "reason",
  success,
}: {
  path: string;
  method?: string;
  body?: Record<string, unknown>;
  label: string;
  variant?: Variant;
  confirm?: string;
  prompt?: string;
  promptKey?: string;
  success?: string;
}) {
  const [run, pending] = useAction((extra: Record<string, unknown>) => api(path, { method, body: { ...(body ?? {}), ...extra } }), { success: success ?? "操作成功" });
  return (
    <button
      disabled={pending}
      onClick={async () => {
        let extra = {};
        if (prompt) {
          const v = await promptDialog(prompt, "请输入原因");
          if (v === null) return;
          extra = { [promptKey]: v };
        } else if (confirm && !(await confirmDialog(confirm))) return;
        await run(extra);
      }}
      className={cn("h-7 rounded-md px-2.5 text-xs whitespace-nowrap disabled:opacity-50", CLS[variant])}
    >
      {pending ? "处理中…" : label}
    </button>
  );
}
