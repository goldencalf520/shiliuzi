# 微信小程序

小程序已实现，代码位于 [`miniapp/`](../miniapp/README.md)（Taro 4 + React + weapp-tailwindcss）。

## 与网站共用的部分

| 能力 | 方式 |
| --- | --- |
| 业务接口 | `/api/v1/*`，`Authorization: Bearer <token>` |
| 领域规则 | `src/shared/*` 由 Taro 编译时直接引用（`@shared/*` 别名），报名资格、退款规则、赛事阶段、格式化与网站完全一致 |
| 设计令牌 | `miniapp/tailwind.config.js` 与网站 `globals.css` 的品牌色、圆角、阴影一致，页面沿用同一套 class |
| 图标 | 同一套 lucide 图标（`scripts/gen-icons.mjs` 生成 SVG 数据，渲染为图片） |
| 站内链接 | 消息、轮播图中存储的网站路径由 `lib/nav.ts#fromWebLink` 映射到小程序页面 |

## 小程序专属后端能力（已实现）

| 接口 | 说明 |
| --- | --- |
| `POST /api/v1/auth/wechat` | `wx.login` code → `code2Session`；已绑定 openid 直接登录，否则返回 15 分钟有效的绑定票据 |
| `POST /api/v1/auth/wechat/phone` | 票据 + `getPhoneNumber` code → 获取手机号、登录/注册并绑定 openid |
| `POST /api/v1/auth/login` | 支持 `wxTicket`：短信验证码登录的同时绑定 openid |
| `POST /api/v1/orders/:id/pay` | `channel: "wxpay"` 返回 `wx.requestPayment` 参数（商户私钥 RSA 签名） |
| `POST /api/v1/pay/wxpay/notify` | 支付回调：微信支付公钥验签（5 分钟时效）+ AES-256-GCM 解密，校验金额后出票；重复回调幂等 |
| `POST /api/v1/orders/:id/sync` | 支付完成后主动查单，兜底回调延迟 |
| `POST /api/v1/pay/wxpay/refund-notify` | 退款结果回调 |
| `GET /api/v1/tickets/:code/qr?format=png` | 电子票动态二维码 PNG（小程序 `<image>` 无法渲染内联 SVG） |
| `GET /api/v1/app/config` | 能力开关：是否启用微信登录 / 微信支付 / 演示支付 |

退款：微信支付订单在赛事方/商家/平台同意退款时调用微信退款接口原路退回。

## 验证情况

- `npm run test:wxpay`：离线校验 requestPayment 签名、回调验签、报文解密、篡改与过期回调拒绝。
- 回调端到端：真实创建待支付订单 → 发送签名加密回调 → 订单变为已支付并出票；伪造签名返回 400；重复回调不重复出票。
- 真实微信环境（真机登录、真实支付、上传审核）需要你的 AppID 与商户号，尚未验证。

## 上线清单

> 完整步骤（注册、认证、小程序备案、微信支付、构建上传、审核发布）见 [deploy-miniprogram.md](deploy-miniprogram.md)。

1. 小程序后台配置服务器域名（request / uploadFile / downloadFile）为网站域名。
2. 网站环境变量配置 `WX_APPID`、`WX_SECRET`、`WXPAY_*`、`APP_URL`。
3. 微信支付商户平台：开通 JSAPI 支付，关联小程序 AppID，下载商户 API 证书，获取「微信支付公钥」及其 ID，设置 APIv3 密钥。
4. `miniapp/.env.production` 设置 `TARO_APP_API`，`project.config.json` 设置 AppID，`npm run build:weapp` 后上传审核。
5. 小程序类目与资质：体育/票务、电商；隐私保护指引中声明手机号、位置、相册、摄像头（扫码）用途。
