/** Mini program UI kit — same visual language (and mostly the same class names) as the web app. */
import { Button as TButton, Image, Input, Switch as TSwitch, Text, Textarea, View } from "@tarojs/components";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { assetUrl } from "@/lib/api";
import { svgDataUri } from "@/lib/base64";
import { ICONS, type IconName } from "./icon-data";
import { yuan } from "@shared/format";
import mascotHappy from "@/assets/mascot-happy.png";
import mascotSad from "@/assets/mascot-sad.png";
import mascotWink from "@/assets/mascot-wink.png";
import mascotCheer from "@/assets/mascot-cheer.png";

export { cn };

/* ───────── icons & mascot ───────── */

const iconCache = new Map<string, string>();

export function Icon({ name, size = 18, color = "#1f1f24", strokeWidth = 2, className }: { name: IconName; size?: number; color?: string; strokeWidth?: number; className?: string }) {
  const key = `${name}|${color}|${strokeWidth}`;
  let src = iconCache.get(key);
  if (!src) {
    src = svgDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ""}</svg>`,
    );
    iconCache.set(key, src);
  }
  return <Image src={src} className={cn("shrink-0", className)} style={{ width: `${size}px`, height: `${size}px` }} />;
}

const MASCOT = { happy: mascotHappy, sad: mascotSad, wink: mascotWink, cheer: mascotCheer };

export function Mascot({ size = 96, mood = "happy", className }: { size?: number; mood?: keyof typeof MASCOT; className?: string }) {
  return <Image src={MASCOT[mood]} className={cn("shrink-0", className)} style={{ width: `${size}px`, height: `${size}px` }} />;
}

/* ───────── layout ───────── */

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <View className={cn("rounded-card bg-white shadow-card", className)} onClick={onClick}>
      {children}
    </View>
  );
}

export function Section({ title, more, onMore, children, className }: { title: ReactNode; more?: string; onMore?: () => void; children: ReactNode; className?: string }) {
  return (
    <Card className={cn("p-4", className)}>
      <View className="mb-3 flex items-center justify-between">
        <Text className="text-[16px] font-bold">{title}</Text>
        {more && (
          <View className="flex items-center text-[12px] text-muted" onClick={onMore}>
            {more}
            <Icon name="chevron-right" size={14} color="#8a8a93" />
          </View>
        )}
      </View>
      {children}
    </Card>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-600 border-brand-200",
  solid: "bg-brand-500 text-white border-transparent",
  green: "bg-emerald-50 text-emerald-600 border-emerald-200",
  orange: "bg-orange-50 text-orange-500 border-orange-200",
  blue: "bg-blue-50 text-blue-600 border-blue-200",
  purple: "bg-violet-50 text-violet-600 border-violet-200",
  gray: "bg-gray-100 text-gray-500 border-gray-200",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "brand", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <Text className={cn("inline-flex shrink-0 items-center rounded-md border border-solid px-1.5 py-0.5 text-[11px] leading-none whitespace-nowrap", TONES[tone], className)}>{children}</Text>;
}

export function Price({ cents, className, suffix, size = "md" }: { cents: number; className?: string; suffix?: string; size?: "sm" | "md" | "lg" }) {
  const [int, dec] = yuan(cents).split(".");
  const big = size === "lg" ? "text-[26px]" : size === "md" ? "text-[18px]" : "text-[14px]";
  return (
    <Text className={cn("font-bold text-brand-500", className)}>
      <Text className="text-[12px]">¥</Text>
      <Text className={big}>{int}</Text>
      {dec !== "00" && <Text className="text-[12px]">.{dec}</Text>}
      {suffix && <Text className="ml-0.5 text-[11px] font-normal text-muted">{suffix}</Text>}
    </Text>
  );
}

/** Image with `emoji:` placeholders and a mascot fallback. Always give it a size via className. */
export function Img({ src, className, mode = "aspectFill" }: { src?: string | null; className?: string; mode?: "aspectFill" | "widthFix" | "aspectFit" }) {
  if (!src) {
    return (
      <View className={cn("flex items-center justify-center overflow-hidden bg-brand-50", className)}>
        <Mascot size={44} />
      </View>
    );
  }
  if (src.startsWith("emoji:")) {
    return (
      <View className={cn("flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 to-orange-50", className)}>
        <Text className="text-[40px]">{src.slice(6)}</Text>
      </View>
    );
  }
  return <Image src={assetUrl(src)} mode={mode} lazyLoad className={cn("block overflow-hidden", className)} />;
}

const AVATAR_COLORS = ["bg-rose-400", "bg-orange-400", "bg-amber-400", "bg-emerald-400", "bg-sky-400", "bg-violet-400", "bg-pink-400"];

export function Avatar({ name, src, size = 36, className }: { name?: string | null; src?: string | null; size?: number; className?: string }) {
  const style = { width: `${size}px`, height: `${size}px` };
  if (src) return <Image src={assetUrl(src)} mode="aspectFill" className={cn("shrink-0 rounded-full", className)} style={style} />;
  if (!name)
    return (
      <View className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50", className)} style={style}>
        <Mascot size={size} />
      </View>
    );
  const code = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <View className={cn("flex shrink-0 items-center justify-center rounded-full font-bold text-white", AVATAR_COLORS[code % AVATAR_COLORS.length], className)} style={{ ...style, fontSize: `${size * 0.42}px` }}>
      {[...name][0]}
    </View>
  );
}

export function Empty({ title = "暂无内容", desc, action, mood = "happy", className }: { title?: string; desc?: ReactNode; action?: ReactNode; mood?: "happy" | "sad" | "wink"; className?: string }) {
  return (
    <View className={cn("flex flex-col items-center px-8 py-12 text-center", className)}>
      <Mascot size={110} mood={mood} />
      <Text className="mt-4 text-[16px] font-bold">{title}</Text>
      {desc && <View className="mt-1.5 text-[13px] leading-relaxed text-muted">{desc}</View>}
      {action && <View className="mt-6 w-full">{action}</View>}
    </View>
  );
}

export function Loading({ className }: { className?: string }) {
  return (
    <View className={cn("flex flex-col items-center py-16", className)}>
      <Mascot size={80} />
      <Text className="mt-2 text-[14px] font-semibold text-brand-500">内容加载中...</Text>
      <Text className="text-[12px] text-muted">精彩内容即将呈现，请稍候～</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <View className="flex flex-col items-center px-10 py-16 text-center">
      <Mascot size={130} mood="sad" />
      <Text className="mt-5 text-[18px] font-bold">网络开小差了，内容加载失败</Text>
      <Text className="mt-2 text-[13px] text-muted">{message || "请检查网络连接后重试"}</Text>
      {onRetry && (
        <Button className="mt-8 w-full" size="lg" onClick={onRetry}>
          重新加载
        </Button>
      )}
    </View>
  );
}

export function Cell({ icon, label, value, onClick, arrow = !!onClick, className }: { icon?: ReactNode; label: ReactNode; value?: ReactNode; onClick?: () => void; arrow?: boolean; className?: string }) {
  return (
    <View className={cn("flex items-center gap-3 py-3.5", className)} onClick={onClick}>
      {icon}
      <Text className="shrink-0 text-[14px]">{label}</Text>
      <View className="ml-auto min-w-0 truncate text-right text-[13px] text-gray-500">{value}</View>
      {arrow && <Icon name="chevron-right" size={16} color="#d1d5db" />}
    </View>
  );
}

/* ───────── buttons ───────── */

type Variant = "primary" | "outline" | "ghost" | "white" | "blue" | "green" | "danger" | "wechat";
type Size = "xs" | "sm" | "md" | "lg";

export function btnClass(variant: Variant = "primary", size: Size = "md") {
  return cn(
    "flex items-center justify-center rounded-full font-medium",
    size === "xs" && "h-7 px-3 text-[12px]",
    size === "sm" && "h-8 px-3.5 text-[13px]",
    size === "md" && "h-10 px-5 text-[14px]",
    size === "lg" && "h-12 px-6 text-[16px] font-semibold",
    variant === "primary" && "bg-brand-gradient text-white shadow-float",
    variant === "outline" && "border border-solid border-brand-400 bg-white text-brand-500",
    variant === "ghost" && "border border-solid border-gray-200 bg-white text-gray-700",
    variant === "white" && "bg-white text-brand-500",
    variant === "blue" && "bg-sky-gradient text-white",
    variant === "green" && "border border-solid border-emerald-500 bg-white text-emerald-600",
    variant === "danger" && "border border-solid border-red-400 bg-white text-red-500",
    variant === "wechat" && "bg-[#07c160] text-white",
  );
}

export function Button({
  variant = "primary",
  size = "md",
  disabled,
  loading,
  className,
  children,
  onClick,
  openType,
  onGetPhoneNumber,
}: {
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  openType?: "getPhoneNumber";
  onGetPhoneNumber?: (e: { detail: { code?: string; errMsg: string } }) => void;
}) {
  const off = disabled || loading;
  if (openType) {
    // Native button is required for open capabilities (getPhoneNumber)
    return (
      <TButton openType={openType} onGetPhoneNumber={onGetPhoneNumber} disabled={off} className={cn(btnClass(variant, size), "m-0 border-none leading-none after:border-none", off && "opacity-50", className)}>
        {children}
      </TButton>
    );
  }
  return (
    <View className={cn(btnClass(variant, size), off && "opacity-50", className)} onClick={() => !off && onClick?.()}>
      {loading ? "处理中…" : children}
    </View>
  );
}

/* ───────── form controls ───────── */

export function Field({ label, required, children, hint, className, inline = true }: { label: ReactNode; required?: boolean; children: ReactNode; hint?: ReactNode; className?: string; inline?: boolean }) {
  return (
    <View className={cn(inline ? "flex items-start gap-3 py-2.5" : "py-2.5", className)}>
      <View className={cn("shrink-0 text-[14px] text-gray-700", inline ? "w-[84px] pt-2.5" : "mb-2")}>
        {required && <Text className="mr-0.5 text-brand-500">*</Text>}
        {label}
      </View>
      <View className="min-w-0 flex-1">
        {children}
        {hint && <View className="mt-1.5 text-[12px] text-muted">{hint}</View>}
      </View>
    </View>
  );
}

const inputCls = "box-border h-10 w-full rounded-lg border border-solid border-gray-200 bg-white px-3 text-[14px]";

export function TextField({
  value,
  onChange,
  placeholder,
  maxLength = 140,
  type = "text",
  className,
  counter,
  password,
  focus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  type?: "text" | "number" | "idcard" | "digit";
  className?: string;
  counter?: boolean;
  password?: boolean;
  focus?: boolean;
}) {
  return (
    <View className="relative">
      <Input
        value={value}
        type={type}
        password={password}
        focus={focus}
        maxlength={maxLength}
        placeholder={placeholder}
        placeholderClass="text-gray-400"
        onInput={(e) => onChange(e.detail.value)}
        className={cn(inputCls, counter && "pr-14", className)}
      />
      {counter && (
        <Text className="absolute top-1/2 right-3 -translate-y-1/2 text-[12px] text-gray-400">
          {value.length}/{maxLength}
        </Text>
      )}
    </View>
  );
}

export function TextArea({ value, onChange, placeholder, maxLength = 300, className }: { value: string; onChange: (v: string) => void; placeholder?: string; maxLength?: number; className?: string }) {
  return (
    <View className="relative">
      <Textarea
        value={value}
        maxlength={maxLength}
        placeholder={placeholder}
        placeholderClass="text-gray-400"
        onInput={(e) => onChange(e.detail.value)}
        className={cn("box-border h-28 w-full rounded-lg border border-solid border-gray-200 bg-white p-3 text-[14px] leading-relaxed", className)}
      />
      <Text className="absolute right-3 bottom-2 text-[12px] text-gray-400">
        {value.length}/{maxLength}
      </Text>
    </View>
  );
}

export function Switch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <TSwitch checked={checked} disabled={disabled} color="#fc2a74" onChange={(e) => onChange(e.detail.value)} />;
}

export function Stepper({ value, onChange, min = 0, max = 9999, step = 1, className }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; className?: string }) {
  return (
    <View className={cn("inline-flex h-9 items-stretch overflow-hidden rounded-lg border border-solid border-gray-200", className)}>
      <View className={cn("flex w-9 items-center justify-center", value <= min && "opacity-30")} onClick={() => onChange(Math.max(min, value - step))}>
        <Icon name="minus" size={15} color="#6b7280" />
      </View>
      <Input
        type="number"
        value={String(value)}
        onInput={(e) => {
          const n = Number(e.detail.value.replace(/\D/g, ""));
          if (Number.isFinite(n)) onChange(Math.min(max, n));
        }}
        onBlur={() => onChange(Math.max(min, Math.min(max, value)))}
        className="h-full w-12 border-0 border-x border-solid border-gray-200 text-center text-[14px]"
      />
      <View className={cn("flex w-9 items-center justify-center", value >= max && "opacity-30")} onClick={() => onChange(Math.min(max, value + step))}>
        <Icon name="plus" size={15} color="#6b7280" />
      </View>
    </View>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className, size = "md" }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string; size?: "sm" | "md" }) {
  return (
    <View className={cn("flex gap-2", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <View
            key={o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex flex-1 items-center justify-center rounded-lg border border-solid px-1",
              size === "sm" ? "h-8 text-[12px]" : "h-10 text-[13px]",
              on ? "border-brand-400 bg-brand-50 font-medium text-brand-600" : "border-gray-200 bg-white text-gray-600",
            )}
          >
            {o.label}
            {on && <Text className="absolute right-0 bottom-0 rounded-tl-md bg-brand-500 px-0.5 text-[8px] leading-tight text-white">✓</Text>}
          </View>
        );
      })}
    </View>
  );
}

export function Checkbox({ checked, onChange, children, className }: { checked: boolean; onChange: (v: boolean) => void; children?: ReactNode; className?: string }) {
  return (
    <View className={cn("flex items-center gap-2", className)} onClick={() => onChange(!checked)}>
      <View className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded border border-solid", checked ? "border-brand-500 bg-brand-500" : "border-gray-300 bg-white")}>
        {checked && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}
      </View>
      <View className="text-[13px]">{children}</View>
    </View>
  );
}

/* ───────── overlays & bars ───────── */

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  if (!open) return null;
  return (
    <View className="fixed inset-0 z-50 flex flex-col justify-end" catchMove>
      <View className="absolute inset-0 bg-black/50" onClick={onClose} />
      <View className="relative flex max-h-[85vh] flex-col rounded-t-3xl bg-white">
        <View className="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-200" />
        {title !== undefined && (
          <View className="flex items-center px-5 pt-3 pb-2">
            <Text className="flex-1 text-[17px] font-bold">{title}</Text>
            <View className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100" onClick={onClose}>
              <Icon name="x" size={16} color="#6b7280" />
            </View>
          </View>
        )}
        <View className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</View>
        {footer && <View className="border-0 border-t border-solid border-line px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">{footer}</View>}
      </View>
    </View>
  );
}

/** Fixed bottom action bar with safe-area padding (renders a spacer so content isn't covered) */
export function BottomBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <>
      <View className="h-[88px]" />
      <View className={cn("fixed right-0 bottom-0 left-0 z-40 bg-white px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)]", className)}>{children}</View>
    </>
  );
}

export function Tabs<T extends string>({ value, onChange, items, className, tone = "brand" }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; badge?: number }[]; className?: string; tone?: "brand" | "blue" }) {
  return (
    <View className={cn("flex overflow-x-auto whitespace-nowrap", className)}>
      {items.map((it) => {
        const on = it.value === value;
        return (
          <View key={it.value} onClick={() => onChange(it.value)} className={cn("relative flex h-11 shrink-0 items-center gap-1 px-3 text-[15px]", on ? "font-bold text-ink" : "text-gray-500")}>
            {it.label}
            {!!it.badge && <Text className={cn("rounded-full px-1.5 text-[10px] leading-4 text-white", tone === "blue" ? "bg-sky-brand" : "bg-brand-400")}>{it.badge}</Text>}
            {on && <View className={cn("absolute bottom-1 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full", tone === "blue" ? "bg-sky-brand" : "bg-brand-500")} />}
          </View>
        );
      })}
    </View>
  );
}

/** "较昨日 ↑12.5%" */
export function Delta({ now, prev, pct = false }: { now: number; prev: number; pct?: boolean }) {
  const diff = now - prev;
  const up = diff >= 0;
  const text = pct ? (prev === 0 ? (now > 0 ? "100%" : "0%") : `${Math.abs((diff / prev) * 100).toFixed(1)}%`) : String(Math.abs(diff));
  return <Text className={up ? "text-brand-500" : "text-emerald-500"}>{`${up ? "↑" : "↓"} ${text}`}</Text>;
}
