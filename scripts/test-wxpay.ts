/**
 * Offline self-test for the WeChat Pay v3 crypto (no network, no real credentials):
 *   npm run test:wxpay   (tsx --conditions=react-server scripts/test-wxpay.ts)
 * Generates throwaway merchant/platform key pairs and checks request signing, requestPayment
 * signatures, callback signature verification and AES-256-GCM resource decryption.
 */
import { generateKeyPairSync, createVerify } from "node:crypto";

const merchant = generateKeyPairSync("rsa", { modulusLength: 2048 });
const platform = generateKeyPairSync("rsa", { modulusLength: 2048 });
const toPem = (k: { export: (o: object) => string | Buffer }, type: "pkcs8" | "spki") => k.export({ type, format: "pem" }).toString();
process.env.WXPAY_PRIVATE_KEY = toPem(merchant.privateKey, "pkcs8");
process.env.WXPAY_PUBLIC_KEY = toPem(platform.publicKey, "spki");
process.env.WXPAY_APIV3_KEY = "0123456789abcdef0123456789abcdef";
process.env.WX_APPID = "wx_test_appid";

async function main() {
  const w = await import("../src/server/wechat");
  let failed = 0;
  const check = (name: string, ok: boolean) => {
    console.log(`${ok ? "✓" : "✗"} ${name}`);
    if (!ok) failed++;
  };

  // 1. requestPayment signature verifies with the merchant public key
  const p = w.buildRequestPayment("wx20260930prepay123");
  const msg = `${p.appId}\n${p.timeStamp}\n${p.nonceStr}\n${p.package}\n`;
  check("requestPayment paySign verifies", createVerify("RSA-SHA256").update(msg).verify(merchant.publicKey, p.paySign, "base64"));
  check("requestPayment package format", p.package === "prepay_id=wx20260930prepay123" && p.signType === "RSA");

  // 2. callback: platform-signed, AES-GCM encrypted
  const tx = { out_trade_no: "SGZ20260930123456", transaction_id: "4200001234", trade_state: "SUCCESS", amount: { total: 19900 } };
  const body = JSON.stringify({ id: "evt1", event_type: "TRANSACTION.SUCCESS", resource: w.encryptResource(tx, process.env.WXPAY_APIV3_KEY!) });
  const ts = Math.floor(Date.now() / 1000).toString();
  const nonce = "abc123";
  const sig = w.rsaSign(`${ts}\n${nonce}\n${body}\n`, toPem(platform.privateKey, "pkcs8"));
  const headers = new Headers({ "wechatpay-timestamp": ts, "wechatpay-nonce": nonce, "wechatpay-signature": sig });
  const parsed = w.parseNotify<typeof tx>(headers, body);
  check("notify verified + decrypted", parsed.out_trade_no === tx.out_trade_no && parsed.amount.total === 19900);

  // 3. tampering is rejected
  let rejected = false;
  try {
    w.parseNotify(headers, body.replace("evt1", "evt2"));
  } catch {
    rejected = true;
  }
  check("tampered body rejected", rejected);

  // 4. stale timestamp rejected
  rejected = false;
  const old = String(Number(ts) - 3600);
  try {
    w.parseNotify(new Headers({ "wechatpay-timestamp": old, "wechatpay-nonce": nonce, "wechatpay-signature": w.rsaSign(`${old}\n${nonce}\n${body}\n`, toPem(platform.privateKey, "pkcs8")) }), body);
  } catch {
    rejected = true;
  }
  check("stale callback rejected", rejected);

  if (failed) process.exit(1);
  console.log("all WeChat Pay crypto checks passed");
}
main();
