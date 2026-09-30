"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { CheckCircle2, ChevronLeft, CircleAlert, Home, ImagePlus, Loader2, Minus, MoreHorizontal, Plus, X } from "lucide-react";
import { cn, btnClass } from "./ui";
import { isTicketingPath } from "@/shared/industry";
import { api, uploadImage } from "@/lib/api";

/* ───────────────────────── Toast ───────────────────────── */

type ToastItem = { id: number; text: string; kind: "info" | "success" | "error" };
let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(text: string, kind: ToastItem["kind"] = "info") {
  const id = Date.now() + Math.random();
  toasts = [...toasts, { id, text, kind }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 2200);
}

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
    () => toasts,
  );
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[38%] z-[100] flex flex-col items-center gap-2">
      {list.map((t) => (
        <div key={t.id} className="flex max-w-[80vw] animate-pop items-center gap-2 rounded-xl bg-black/80 px-4 py-2.5 text-sm text-white shadow-lg">
          {t.kind === "success" && <CheckCircle2 size={16} className="text-emerald-400" />}
          {t.kind === "error" && <CircleAlert size={16} className="text-red-300" />}
          {t.text}
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Action hook ───────────────────────── */

/**
 * Run an async mutation with pending state, error toast and a router refresh.
 * `run` resolves to the action's result, or undefined on failure.
 */
export function useAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>, opts: { success?: string; refresh?: boolean } = {}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();
  const run = useCallback(
    async (...args: A): Promise<R | undefined> => {
      setPending(true);
      try {
        const r = await fn(...args);
        if (opts.success) toast(opts.success, "success");
        if (opts.refresh !== false) startTransition(() => router.refresh());
        return r;
      } catch (e) {
        toast(e instanceof Error ? e.message : "操作失败", "error");
        return undefined;
      } finally {
        setPending(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fn, router],
  );
  return [run, pending] as const;
}

/* ───────────────────────── Buttons ───────────────────────── */

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  ...rest
}: {
  variant?: Parameters<typeof btnClass>[0];
  size?: Parameters<typeof btnClass>[1];
  loading?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(btnClass(variant, size), className)} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

/** A button that calls the API and refreshes the page */
export function ApiButton({
  path,
  method = "POST",
  body,
  confirmText,
  success,
  onDone,
  children,
  ...btn
}: {
  path: string;
  method?: string;
  body?: unknown;
  confirmText?: string;
  success?: string;
  onDone?: (data: unknown) => void;
  children: ReactNode;
} & Omit<Parameters<typeof Button>[0], "onClick">) {
  const [run, pending] = useAction(() => api(path, { method, body: body ?? {} }), { success });
  return (
    <Button
      {...btn}
      loading={pending}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirmText && !(await confirmDialog(confirmText))) return;
        const r = await run();
        if (r !== undefined && onDone) onDone(r);
      }}
    >
      {children}
    </Button>
  );
}

/* ───────────────────────── Shell ───────────────────────── */

/** Which platform a page belongs to; /login follows the page it will return to */
export function useSection(): "ticketing" | "industry" {
  const path = usePathname();
  const sp = useSearchParams();
  const target = path === "/login" ? sp.get("next") || "/" : path;
  return isTicketingPath(target) ? "ticketing" : "industry";
}

export function ShellFrame({ children }: { children: ReactNode }) {
  const ticketing = useSection() === "ticketing";
  return (
    <div
      className={cn(
        "min-h-dvh",
        ticketing ? "bg-[#ecebef] sm:bg-[radial-gradient(circle_at_20%_10%,#ffe1ea_0,#ecebef_45%)]" : "bg-[#eceff4] sm:bg-[radial-gradient(circle_at_20%_10%,#d6e4ff_0,#eceff4_45%)]",
      )}
    >
      <div className="relative mx-auto min-h-dvh w-full max-w-[480px] bg-page sm:shadow-[0_0_40px_rgba(0,0,0,0.08)]">{children}</div>
    </div>
  );
}

/* ───────────────────────── Nav bar ───────────────────────── */

export function NavBar({
  title,
  back = true,
  home = false,
  right,
  tone = "white",
  className,
  capsule = true,
  backHref,
  fallbackHref,
}: {
  title?: ReactNode;
  back?: boolean;
  home?: boolean;
  right?: ReactNode;
  tone?: "white" | "brand" | "transparent" | "blue";
  className?: string;
  capsule?: boolean;
  /** Always navigate here instead of going back (e.g. leaving a payment result page) */
  backHref?: string;
  /** Go back through history, or here when there is no in-app history (defaults to the section's home) */
  fallbackHref?: string;
}) {
  const router = useRouter();
  const section = useSection();
  const dark = tone === "brand" || tone === "blue";
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-12 items-center px-2",
        tone === "white" && "bg-white/95 backdrop-blur",
        tone === "brand" && "bg-brand-gradient text-white",
        tone === "blue" && "bg-sky-gradient text-white",
        tone === "transparent" && "bg-transparent",
        className,
      )}
    >
      <div className="flex w-24 items-center gap-1">
        {back && (
          <button
            aria-label="返回"
            onClick={() => (backHref ? router.push(backHref) : goBack(router, fallbackHref ?? (section === "ticketing" ? "/ticketing" : "/")))}
            className={cn("flex h-8 w-8 items-center justify-center rounded-full", tone === "transparent" && "bg-black/25 text-white")}
          >
            <ChevronLeft size={24} />
          </button>
        )}
        {home && (
          <Link href="/ticketing" aria-label="首页" className={cn("flex h-8 w-8 items-center justify-center rounded-full", tone === "transparent" && "bg-black/25 text-white")}>
            <Home size={19} />
          </Link>
        )}
      </div>
      <h1 className="min-w-0 flex-1 truncate text-center text-[17px] font-semibold">{title}</h1>
      <div className="flex w-24 items-center justify-end gap-1">
        {right}
        {capsule && !right && <Capsule dark={dark || tone === "transparent"} />}
      </div>
    </header>
  );
}

/*
 * history.length can't tell whether the previous entry belongs to this site (a new tab already
 * counts as one entry), so count how many in-app pages sit behind the current one.
 */
let navDepth = 0;
let popped = false;
let skipNext = false;

/** Mounted once in the root layout */
export function NavTracker() {
  const path = usePathname();
  const last = useRef(path);
  useEffect(() => {
    const onPop = () => (popped = true);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    // Compare with the last path (not a first-run flag) so Strict Mode's double effect run is harmless
    if (path === last.current) return;
    last.current = path;
    if (skipNext) skipNext = false;
    else if (popped) navDepth = Math.max(0, navDepth - 1);
    else navDepth += 1;
    popped = false;
  }, [path]);
  return null;
}

/** Go back when the previous page is part of this site, otherwise navigate to `fallback` */
export function goBack(router: ReturnType<typeof useRouter>, fallback = "/") {
  let fromSite = navDepth > 0;
  if (!fromSite && !skipNext) {
    try {
      // First page of this load, reached from another page of the site (full page load)
      fromSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin && window.history.length > 1;
    } catch {
      /* malformed referrer */
    }
  }
  if (fromSite) return router.back();
  // replace, not push: a pushed fallback would put this page back in history and let two pages loop
  skipNext = true;
  router.replace(fallback);
}

/** Mimics the WeChat mini program capsule so the H5 feels identical to the future mini program. */
export function Capsule({ dark }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "flex h-8 items-center gap-2 rounded-full border px-2.5",
        dark ? "border-white/40 bg-black/10 text-white" : "border-gray-200 bg-white/80 text-ink",
      )}
      onClick={() => toast("小程序版即将上线，敬请期待")}
    >
      <MoreHorizontal size={18} />
      <span className={cn("h-4 w-px", dark ? "bg-white/40" : "bg-gray-200")} />
      <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border-2", dark ? "border-white" : "border-ink")}>
        <span className={cn("h-1.5 w-1.5 rounded-full", dark ? "bg-white" : "bg-ink")} />
      </span>
    </div>
  );
}

/* ───────────────────────── Sheet & dialogs ───────────────────────── */

function usePortal() {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.body), []);
  return el;
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const portal = usePortal();
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!open || !portal) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 animate-fade-in bg-black/50" onClick={onClose} />
      <div className={cn("relative flex max-h-[88dvh] w-full max-w-[480px] animate-sheet-up flex-col rounded-t-3xl bg-white", className)}>
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-200" />
        {title !== undefined && (
          <div className="flex items-center px-5 pt-3 pb-2">
            <h3 className="flex-1 text-[17px] font-bold">{title}</h3>
            <button onClick={onClose} aria-label="关闭" className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <X size={18} />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line px-5 pt-3">{footer}</div>}
      </div>
    </div>,
    portal,
  );
}

type DialogReq = { text: ReactNode; resolve: (v: boolean) => void; input?: { placeholder: string; resolve: (v: string | null) => void }; danger?: boolean };
let dialogReq: DialogReq | null = null;
const dialogListeners = new Set<() => void>();

export function confirmDialog(text: ReactNode, opts: { danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    dialogReq = { text, resolve, danger: opts.danger };
    dialogListeners.forEach((l) => l());
  });
}

export function promptDialog(text: ReactNode, placeholder = "请输入"): Promise<string | null> {
  return new Promise((resolve) => {
    dialogReq = { text, resolve: () => {}, input: { placeholder, resolve } };
    dialogListeners.forEach((l) => l());
  });
}

export function DialogHost() {
  const req = useSyncExternalStore(
    (l) => {
      dialogListeners.add(l);
      return () => dialogListeners.delete(l);
    },
    () => dialogReq,
    () => null,
  );
  const [value, setValue] = useState("");
  const close = (ok: boolean) => {
    if (!req) return;
    if (req.input) req.input.resolve(ok ? value : null);
    else req.resolve(ok);
    dialogReq = null;
    setValue("");
    dialogListeners.forEach((l) => l());
  };
  if (!req) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-8">
      <div className="absolute inset-0 animate-fade-in bg-black/50" onClick={() => close(false)} />
      <div className="relative w-full max-w-[320px] animate-pop rounded-2xl bg-white p-5 text-center">
        <div className="text-[15px] leading-relaxed">{req.text}</div>
        {req.input && (
          <textarea
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={req.input.placeholder}
            className="mt-3 h-20 w-full resize-none rounded-xl bg-gray-50 p-3 text-left text-sm"
          />
        )}
        <div className="mt-5 flex gap-3">
          <button className={cn(btnClass("ghost", "md"), "flex-1")} onClick={() => close(false)}>
            取消
          </button>
          <button className={cn(btnClass(req.danger ? "danger" : "primary", "md"), "flex-1", req.danger && "bg-red-500 text-white")} onClick={() => close(true)}>
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Form controls ───────────────────────── */

export function Switch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-brand-500" : "bg-gray-200", disabled && "opacity-50")}
    >
      <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export function Stepper({ value, onChange, min = 0, max = 9999, step = 1, className }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; className?: string }) {
  return (
    <div className={cn("inline-flex h-9 items-stretch overflow-hidden rounded-lg border border-gray-200", className)}>
      <button type="button" className="flex w-9 items-center justify-center text-gray-500 disabled:text-gray-300" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Minus size={15} />
      </button>
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ""));
          if (Number.isFinite(n)) onChange(Math.min(max, n));
        }}
        onBlur={() => onChange(Math.max(min, Math.min(max, value)))}
        className="w-12 border-x border-gray-200 text-center text-sm tabular-nums"
      />
      <button type="button" className="flex w-9 items-center justify-center text-gray-500 disabled:text-gray-300" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <Plus size={15} />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("grid gap-2", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "relative truncate rounded-lg border px-2 transition",
              size === "sm" ? "h-8 text-xs" : "h-10 text-[13px]",
              on ? "border-brand-400 bg-brand-50 font-medium text-brand-600" : "border-gray-200 bg-white text-gray-600",
            )}
          >
            {o.label}
            {on && (
              <span className="absolute -right-px -bottom-px flex h-3.5 w-3.5 items-center justify-center rounded-tl-md rounded-br-lg bg-brand-500 text-[8px] text-white">✓</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, required, children, hint, className, inline = true }: { label: ReactNode; required?: boolean; children: ReactNode; hint?: ReactNode; className?: string; inline?: boolean }) {
  return (
    <div className={cn(inline ? "flex items-start gap-3 py-2.5" : "py-2.5", className)}>
      <label className={cn("shrink-0 text-[14px] text-gray-700", inline ? "w-[86px] pt-2.5" : "mb-2 block")}>
        {required && <span className="mr-0.5 text-brand-500">*</span>}
        {label}
      </label>
      <div className="min-w-0 flex-1">
        {children}
        {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}

export const inputCls = "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[14px] placeholder:text-gray-400 focus:border-brand-400";

export function TextInput({ className, maxLength, value, counter, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { counter?: boolean }) {
  return (
    <div className="relative">
      <input className={cn(inputCls, counter && maxLength && "pr-14", className)} maxLength={maxLength} value={value} {...rest} />
      {counter && maxLength && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-gray-400">
          {String(value ?? "").length}/{maxLength}
        </span>
      )}
    </div>
  );
}

export function TextArea({ className, maxLength, value, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="relative">
      <textarea className={cn(inputCls, "h-28 resize-none py-2.5 leading-relaxed", className)} maxLength={maxLength} value={value} {...rest} />
      {maxLength && (
        <span className="pointer-events-none absolute right-3 bottom-2 text-xs text-gray-400">
          {String(value ?? "").length}/{maxLength}
        </span>
      )}
    </div>
  );
}

export function SelectInput({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputCls, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%239ca3af%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_12px_center] bg-no-repeat pr-8", className)} {...rest}>
      {children}
    </select>
  );
}

/** Image uploader (compresses client-side, then POST /api/v1/upload) */
export function ImagePicker({
  value,
  onChange,
  max = 1,
  className,
  tileClassName,
  label = "上传图片",
}: {
  value: string[];
  onChange: (v: string[]) => void;
  max?: number;
  className?: string;
  tileClassName?: string;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {value.map((src, i) => (
        <div key={src + i} className={cn("relative h-20 w-20 overflow-hidden rounded-xl bg-gray-100", tileClassName)}>
          {src.startsWith("emoji:") ? (
            <div className="flex h-full w-full items-center justify-center text-3xl">{src.slice(6)}</div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="h-full w-full object-cover" />
          )}
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white">
            <X size={12} />
          </button>
        </div>
      ))}
      {value.length < max && (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className={cn("flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 bg-gray-50 text-xs text-muted", tileClassName)}
        >
          {busy ? <Loader2 className="animate-spin" size={20} /> : <ImagePlus size={20} />}
          {busy ? "上传中" : label}
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple={max > 1}
        hidden
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []).slice(0, max - value.length);
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          try {
            const urls: string[] = [];
            for (const f of files) urls.push(await uploadImage(f));
            onChange([...value, ...urls]);
          } catch (err) {
            toast(err instanceof Error ? err.message : "上传失败", "error");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

/** Horizontal tabs with an underline indicator (URL-driven via hrefs or local state via onChange) */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className,
  tone = "brand",
}: {
  value: T;
  onChange?: (v: T) => void;
  items: { value: T; label: ReactNode; href?: string; badge?: number }[];
  className?: string;
  tone?: "brand" | "blue" | "ind";
}) {
  return (
    <div className={cn("no-scrollbar flex gap-1 overflow-x-auto", className)}>
      {items.map((it) => {
        const on = it.value === value;
        const inner = (
          <span className={cn("relative flex h-11 shrink-0 flex-col items-center justify-center px-3 text-[15px] whitespace-nowrap", on ? (tone === "ind" ? "font-bold text-ind-500" : "font-bold text-ink") : "text-gray-500")}>
            <span className="flex items-center gap-1">
              {it.label}
              {!!it.badge && <span className={cn("rounded-full px-1.5 text-[10px] leading-4 text-white", tone === "blue" ? "bg-sky-brand" : "bg-brand-400")}>{it.badge}</span>}
            </span>
            {on && <span className={cn("absolute bottom-1 h-[3px] rounded-full", tone === "ind" ? "w-8 bg-ind-500" : tone === "blue" ? "w-5 bg-sky-brand" : "w-5 bg-brand-500")} />}
          </span>
        );
        return it.href ? (
          <Link key={it.value} href={it.href} replace scroll={false}>
            {inner}
          </Link>
        ) : (
          <button key={it.value} type="button" onClick={() => onChange?.(it.value)}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}

/** Countdown "mm:ss" until `to` */
export function Countdown({ to, onEnd, className }: { to: number; onEnd?: () => void; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, to - now);
  const ended = left === 0;
  useEffect(() => {
    if (ended) onEnd?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return <span className={cn("tabular-nums", className)}>{`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`}</span>;
}
