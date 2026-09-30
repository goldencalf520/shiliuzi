# 爱我石榴籽 · 微信小程序

Taro 4 + React + Tailwind（weapp-tailwindcss）实现的微信小程序，与网站共用同一套后端 API（`/api/v1`）和业务规则（`../src/shared`，编译时直接引用，无需复制）。

## 页面

| 分包 | 页面 |
| --- | --- |
| 主包（TabBar） | 首页、赛事列表、社区、商城、我的、登录 |
| `package-event` | 赛事详情、组别票种、参赛协议（强制阅读）、选择报名者、确认订单 |
| `package-order` | 订单详情（支付）、支付成功、我的订单、我的票证、电子票（动态二维码）、我的赛事、成绩证书 |
| `package-user` | 实名认证、报名人管理、收货地址（可导入微信地址）、优惠券与积分、消息中心、个人资料、收藏、入驻申请 |
| `package-community` | 内容详情（点赞/收藏/评论/关注/分享）、发布动态与找搭子 |
| `package-mall` | 商品详情、购物车、订单确认 |
| `package-merchant` | 商家工作台、商品管理、编辑商品、订单管理、扫码核销（`wx.scanCode`）、核销记录、票根福利 |
| `package-organizer` | 赛事方工作台、赛事管理、赛事编辑（完整性检查 / 票种 / 标签 / 带货商品）、基础信息、图文详情、报名管理（审核/退款）、票务核销、核销记录、成绩录入、发布通知、数据中心 |

平台管理后台仍在网站 `/admin`（PC）。

## 开发

```bash
cd miniapp
npm install
npm run dev:weapp      # 输出到 dist/weapp，用微信开发者工具打开 miniapp/ 目录
npm run dev:h5         # H5 预览（http://localhost:10086，代理到 http://localhost:3000 的 Next.js）
```

先在仓库根目录 `npm run dev` 启动网站（提供 API）。

微信开发者工具：导入 `miniapp/` 目录（`project.config.json` 已指向 `dist/weapp`），默认 `touristappid` 游客模式即可本地预览；在「详情 → 本地设置」勾选 **不校验合法域名**，开发环境请求 `http://localhost:3000`。

## 生产配置

1. `miniapp/.env.production`：

   ```
   TARO_APP_API=https://你的-vercel-域名
   ```

2. `project.config.json` 中 `appid` 改为真实小程序 AppID。
3. 小程序后台「开发管理 → 服务器域名」：将上述域名加入 request、uploadFile、downloadFile 合法域名。
4. 网站（Vercel）环境变量：
   - 登录：`WX_APPID`、`WX_SECRET`
   - 支付（微信支付 v3 JSAPI）：`WXPAY_MCHID`、`WXPAY_SERIAL_NO`、`WXPAY_PRIVATE_KEY`（商户 API 证书私钥 PEM，换行可写 `\n`）、`WXPAY_APIV3_KEY`、`WXPAY_PUBLIC_KEY`（微信支付公钥 PEM）、`WXPAY_PUBLIC_KEY_ID`、`APP_URL`（用于回调地址 `/api/v1/pay/wxpay/notify`）
5. `npm run build:weapp` 后在开发者工具中上传。

未配置微信参数时：登录走手机号 + 验证码（演示码 000000），支付走演示模拟支付；配置后自动切换为微信一键登录（`wx.login` + 手机号授权绑定）与真实 `wx.requestPayment`，订单以微信支付的**签名回调**为准置为已支付。

## 结构

```
src/
  app.config.ts        页面、分包、TabBar
  lib/                 api（Bearer token）、session、nav（Web 链接→小程序页面映射）、pay、hooks
  components/          ui（与网站一致的设计令牌/组件）、biz（赛事/商品卡片、图表）、workbench（工作台底栏、扫码核销）
  assets/              吉祥物与 TabBar 图标 PNG
scripts/gen-icons.mjs  从 lucide-static 生成图标数据（与网站同一套 lucide 图标）
```
