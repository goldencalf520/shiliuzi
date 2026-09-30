/**
 * API origin.
 *  - H5 preview: same origin, proxied to the Next.js server by the Taro dev server
 *  - WeChat: set TARO_APP_API in miniapp/.env.production (your Vercel domain, must be HTTPS and whitelisted
 *    as a request/downloadFile domain in the mini program console). Dev defaults to http://localhost:3000
 *    (enable "不校验合法域名" in WeChat DevTools).
 */
export const API_BASE = process.env.TARO_ENV === "h5" ? "" : process.env.TARO_APP_API || "http://localhost:3000";
