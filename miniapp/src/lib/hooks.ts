import Taro, { useDidShow, usePullDownRefresh, useRouter } from "@tarojs/taro";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Page data loader: loads on first show, reloads whenever the page is shown again
 * (so edits made on child pages are reflected) and on pull-down refresh.
 */
export function usePageData<T>(loader: () => Promise<T>, opts: { reloadOnShow?: boolean } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const ref = useRef(loader);
  ref.current = loader;
  const shown = useRef(false);
  const last = useRef(0);

  const reload = useCallback(async (force = true) => {
    // didShow and the mount effect both fire on first load — collapse them into one request
    if (!force && Date.now() - last.current < 800) return;
    last.current = Date.now();
    try {
      const d = await ref.current();
      setData(d);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
      Taro.stopPullDownRefresh();
    }
  }, []);

  useDidShow(() => {
    if (!shown.current || opts.reloadOnShow !== false) reload(false);
    shown.current = true;
  });
  usePullDownRefresh(() => {
    reload();
  });
  // H5 builds of tab pages do not always fire didShow on first render
  useEffect(() => {
    shown.current = true;
    reload(false);
  }, [reload]);

  return { data, error, loading, reload, setData };
}

/**
 * Typed router params, captured once per page instance. (In the H5 router a page lower in the stack can
 * otherwise observe the params of whatever page is currently on top when it re-renders.)
 */
export function useParams() {
  const r = useRouter();
  const [params] = useState(() => {
    const p = (r.params ?? {}) as Record<string, string | undefined>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(p)) if (v !== undefined && k !== "$taroTimestamp") out[k] = decodeURIComponent(v);
    return out;
  });
  return params;
}

/** 1s ticking clock (for countdowns) */
export function useNow(active = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}
