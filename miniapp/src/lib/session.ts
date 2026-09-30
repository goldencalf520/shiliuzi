import Taro from "@tarojs/taro";
import { useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";

export interface Me {
  id: number;
  phone: string;
  nickname: string;
  avatar: string | null;
  role: string;
  city: string | null;
  level: number;
  points: number;
  realName: string | null;
  idNoMasked: string | null;
  faceVerified: boolean;
  realNameAt: string | null;
  bio: string | null;
}

let me: Me | null = null;
let loaded = false;
const subs = new Set<(m: Me | null) => void>();
const emit = () => subs.forEach((f) => f(me));

export async function refreshMe(): Promise<Me | null> {
  if (!getToken()) {
    me = null;
  } else {
    try {
      me = await api<Me | null>("/auth/me", { silent401: true });
    } catch {
      me = null;
    }
  }
  loaded = true;
  emit();
  return me;
}

export function useMe() {
  const [m, setM] = useState<Me | null>(me);
  const [ready, setReady] = useState(loaded);
  useEffect(() => {
    const f = (x: Me | null) => {
      setM(x);
      setReady(true);
    };
    subs.add(f);
    if (!loaded) refreshMe();
    return () => {
      subs.delete(f);
    };
  }, []);
  return { me: m, ready };
}

export async function signIn(token: string) {
  setToken(token);
  await refreshMe();
}

export async function signOut() {
  clearToken();
  me = null;
  emit();
}

/** Redirect to login unless signed in; returns true when signed in */
export function requireLogin(next?: string): boolean {
  if (getToken()) return true;
  Taro.navigateTo({ url: `/pages/login/index${next ? `?next=${encodeURIComponent(next)}` : ""}` });
  return false;
}
