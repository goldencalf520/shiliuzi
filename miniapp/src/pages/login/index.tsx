import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { signIn } from "@/lib/session";
import { useParams } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { toast } from "@/lib/ui";
import { Button, Checkbox, Icon, Mascot, TextField, cn } from "@/components/ui";

const DEMO = [
  { phone: "13900005678", label: "普通用户", desc: "已实名 · 有订单和电子票", color: "bg-brand-50 text-brand-600" },
  { phone: "13800000001", label: "赛事方", desc: "石榴籽体育 · 赛事管理", color: "bg-sky-50 text-sky-700" },
  { phone: "13800000002", label: "商家", desc: "石榴籽优选旗舰店 · 核销", color: "bg-orange-50 text-orange-600" },
];

interface Config {
  wechatLogin: boolean;
  demoData: boolean;
}

export default function Login() {
  const { next } = useParams();
  const [cfg, setCfg] = useState<Config | null>(null);
  const [ticket, setTicket] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [agree, setAgree] = useState(false);
  const [cool, setCool] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    api<Config>("/app/config").then(setCfg).catch(() => setCfg({ wechatLogin: false, demoData: true }));
  }, []);
  useEffect(() => {
    if (cool <= 0) return;
    const t = setTimeout(() => setCool(cool - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);

  const done = async (token: string) => {
    await signIn(token);
    toast("登录成功", "success");
    setTimeout(() => {
      if (next) go(next);
      else if (Taro.getCurrentPages().length > 1) Taro.navigateBack();
      else go("/pages/me/index");
    }, 300);
  };

  /** Step 1: wx.login → openid. Bound accounts log straight in; new ones need a phone number. */
  const wechatLogin = async () => {
    if (!agree) return toast("请先阅读并同意用户协议与隐私政策");
    setBusy("wx");
    try {
      const { code: wxCode } = await Taro.login();
      const r = await api<{ token?: string; needPhone?: boolean; ticket?: string }>("/auth/wechat", { body: { code: wxCode } });
      if (r.token) await done(r.token);
      else if (r.ticket) {
        setTicket(r.ticket);
        toast("请授权手机号完成登录");
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "微信登录失败", "error");
    } finally {
      setBusy(null);
    }
  };

  const onPhone = async (e: { detail: { code?: string; errMsg: string } }) => {
    if (!e.detail.code || !ticket) return toast("已取消授权，可使用短信验证码登录");
    setBusy("phone");
    try {
      const r = await api<{ token: string }>("/auth/wechat/phone", { body: { ticket, phoneCode: e.detail.code } });
      await done(r.token);
    } catch (err) {
      toast(err instanceof Error ? err.message : "登录失败", "error");
    } finally {
      setBusy(null);
    }
  };

  const sendCode = async () => {
    try {
      const r = await api<{ demoCode: string }>("/auth/sms", { body: { phone } });
      setCode(r.demoCode);
      setCool(60);
      toast(`演示验证码 ${r.demoCode} 已自动填充`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "发送失败", "error");
    }
  };

  const smsLogin = async (p: string, c: string, tag: string) => {
    if (!agree && tag === "form") return toast("请先阅读并同意用户协议与隐私政策");
    setBusy(tag);
    try {
      const r = await api<{ token: string }>("/auth/login", { body: { phone: p, code: c, wxTicket: ticket ?? undefined } });
      await done(r.token);
    } catch (e) {
      toast(e instanceof Error ? e.message : "登录失败", "error");
    } finally {
      setBusy(null);
    }
  };

  const weapp = process.env.TARO_ENV === "weapp";
  return (
    <View className="min-h-screen bg-brand-soft px-6 pt-6 pb-10">
      <View className="flex items-center gap-3">
        <Mascot size={76} mood="wink" />
        <View>
          <View className="text-[26px] font-black text-brand-500 italic">爱我石榴籽</View>
          <View className="text-[13px] text-muted">让运动连接世界，让热爱闪闪发光</View>
        </View>
      </View>

      <View className="mt-8 rounded-3xl bg-white p-5 shadow-card">
        {weapp && cfg?.wechatLogin && (
          <>
            {ticket ? (
              <Button variant="wechat" size="lg" className="w-full" openType="getPhoneNumber" onGetPhoneNumber={onPhone} loading={busy === "phone"}>
                授权微信手机号完成登录
              </Button>
            ) : (
              <Button variant="wechat" size="lg" className="w-full" loading={busy === "wx"} onClick={wechatLogin}>
                微信一键登录
              </Button>
            )}
            <View className="my-4 text-center text-[12px] text-muted">—— 或使用手机号验证码 ——</View>
          </>
        )}
        <View className="flex h-12 items-center gap-2 rounded-xl bg-gray-50 px-3">
          <Icon name="smartphone" size={18} color="#9ca3af" />
          <Text className="text-[14px] text-gray-500">+86</Text>
          <View className="flex-1">
            <TextField value={phone} onChange={(v) => setPhone(v.replace(/\D/g, "").slice(0, 11))} type="number" maxLength={11} placeholder="请输入手机号" className="border-0 bg-transparent" />
          </View>
        </View>
        <View className="mt-3 flex h-12 items-center gap-2 rounded-xl bg-gray-50 px-3">
          <View className="flex-1">
            <TextField value={code} onChange={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} type="number" maxLength={6} placeholder="请输入验证码" className="border-0 bg-transparent" />
          </View>
          <Text className={cn("shrink-0 text-[14px]", phone.length === 11 && cool === 0 ? "text-brand-500" : "text-gray-400")} onClick={() => phone.length === 11 && cool === 0 && sendCode()}>
            {cool > 0 ? `${cool}s 后重发` : "获取验证码"}
          </Text>
        </View>
        <Checkbox checked={agree} onChange={setAgree} className="mt-3">
          <Text className="text-[12px] text-muted">
            我已阅读并同意<Text className="text-brand-500">《用户服务协议》《隐私政策》</Text>，未注册手机号将自动注册
          </Text>
        </Checkbox>
        <Button size="lg" className="mt-4 w-full" loading={busy === "form"} disabled={phone.length !== 11 || code.length < 4} onClick={() => smsLogin(phone, code, "form")}>
          {ticket ? "登录并绑定微信" : "登录 / 注册"}
        </Button>
      </View>

      {cfg?.demoData !== false && (
        <View className="mt-6">
          <View className="mb-2.5 text-center text-[12px] text-muted">—— 演示账号一键体验（验证码 000000）——</View>
          {DEMO.map((d) => (
            <View key={d.phone} className="mb-2.5 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card" onClick={() => smsLogin(d.phone, "000000", d.phone)}>
              <Text className={cn("rounded-lg px-2 py-1 text-[12px] font-bold", d.color)}>{d.label}</Text>
              <Text className="flex-1 text-[12px] text-muted">{busy === d.phone ? "登录中…" : d.desc}</Text>
              <Icon name="chevron-right" size={14} color="#d1d5db" />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
