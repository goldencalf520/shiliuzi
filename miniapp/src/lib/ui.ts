import Taro from "@tarojs/taro";

export function toast(title: string, kind: "none" | "success" | "error" = "none") {
  Taro.showToast({ title, icon: kind === "success" ? "success" : kind === "error" ? "error" : "none", duration: 2000 });
  if (kind === "error" && title.length > 7) Taro.showToast({ title, icon: "none", duration: 2500 });
}

export async function confirm(content: string, opts: { title?: string; danger?: boolean; confirmText?: string } = {}): Promise<boolean> {
  const r = await Taro.showModal({
    title: opts.title ?? "提示",
    content,
    confirmColor: opts.danger ? "#ef4444" : "#fc2a74",
    confirmText: opts.confirmText ?? "确定",
  });
  return r.confirm;
}

/** Text prompt via editable modal (base library ≥ 2.17). Returns null when cancelled. */
export async function prompt(title: string, placeholder = "请输入"): Promise<string | null> {
  const r = await Taro.showModal({ title, editable: true, placeholderText: placeholder, confirmColor: "#fc2a74" } as Taro.showModal.Option);
  if (!r.confirm) return null;
  return ((r as unknown as { content?: string }).content ?? "").trim();
}

/** Run an async action with loading + error toast; resolves undefined on failure */
export async function run<T>(fn: () => Promise<T>, opts: { loading?: string; success?: string } = {}): Promise<T | undefined> {
  if (opts.loading) Taro.showLoading({ title: opts.loading, mask: true });
  try {
    const r = await fn();
    if (opts.loading) Taro.hideLoading();
    if (opts.success) toast(opts.success, "success");
    return r;
  } catch (e) {
    if (opts.loading) Taro.hideLoading();
    toast(e instanceof Error ? e.message : "操作失败", "error");
    return undefined;
  }
}
