# 小程序阶段规划

网站阶段已按「小程序优先」设计，第二阶段可在不改动后端的前提下上线微信小程序。

## 已为小程序准备好的部分

| 能力 | 现状 | 小程序复用方式 |
| --- | --- | --- |
| 业务接口 | `/api/v1/*` 全量 REST，统一 `{code, data, message}` | 直接调用；`wx.request` 封装一个与 `src/lib/api.ts` 等价的客户端 |
| 登录态 | JWT，支持 `Authorization: Bearer` | 登录后把 token 存入 `wx.setStorageSync` |
| 领域规则 | `src/shared/*`（枚举/文案、格式化、身份证校验、赛事阶段、完整性检查、退款计算）零框架依赖 | 拷贝或以 workspace 包形式引用 |
| 页面结构 | H5 页面按 375–480px 设计，含小程序胶囊按钮占位、底部 TabBar | 页面与组件一一对应迁移 |
| 电子票 | 服务端签名动态二维码 `/tickets/:code/qr` | 用 `payload` 在小程序内绘制二维码（如 `weapp-qrcode`） |
| 核销 | `/verify` 接收扫码原文 | `wx.scanCode` 拿到 `result` 后直接提交 |

## 推荐技术路线

- **Taro 4（React）** 或 **uni-app（Vue3）**：与现有 React 组件思路最接近的是 Taro，可复用组件结构与 Tailwind 设计令牌（配合 `weapp-tailwindcss`）。
- 建议将仓库升级为 monorepo：
  ```
  apps/web        当前 Next.js（网站 + API + 后台）
  apps/miniapp    Taro 小程序
  packages/shared 从 src/shared 抽出
  ```

## 需要补齐的后端能力

1. **微信登录** `POST /api/v1/auth/wechat`：`code2Session` 换取 `openid/unionid`，绑定 `users.wx_openid`；首次登录引导 `getPhoneNumber` 绑定手机号。
2. **微信支付（JSAPI）**：`/orders/:id/pay` 改为调用统一下单，返回 `timeStamp/nonceStr/package/signType/paySign`；新增 `/api/v1/pay/notify` 回调验签后再执行当前 `payOrder` 的出票/发券逻辑；退款同理接入退款 API 与回调。
3. **订阅消息**：`notify()` 发送站内信时，同时调用 `subscribeMessage.send`（报名结果、开赛提醒、核销成功、退款到账）。
4. **短信与实名**：接入短信服务与实名核验（如腾讯云慧眼 / 微信实名信息授权），替换 `checkSmsCode`、`verifyRealName` 中的演示逻辑。
5. **文件存储**：生产配置 `BLOB_READ_WRITE_TOKEN` 或替换为 COS/OSS，小程序用 `wx.uploadFile` 调 `/api/v1/upload`。
6. **合规**：小程序类目（体育/票务、电商）资质、隐私协议弹窗、未成年人报名监护人确认（协议已内置）。

## 页面迁移清单

| 小程序分包 | 页面 |
| --- | --- |
| 主包 | 首页、赛事列表、社区、商城、我的（TabBar） |
| event 分包 | 赛事详情、组别票种、参赛协议、选择报名者、确认订单、订单详情、支付成功、电子票、证书 |
| user 分包 | 实名认证、报名人管理、地址、优惠券、订单、消息 |
| community 分包 | 内容详情、发布 |
| mall 分包 | 商品详情、购物车、订单确认 |
| workbench 分包 | 商家工作台/商品/订单/核销，赛事方工作台/赛事编辑/报名管理/成绩/数据 |

平台管理后台保持为 PC 网站，不进入小程序。
