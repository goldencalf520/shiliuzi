# REST API（/api/v1）

Web 前端与未来的微信小程序共用同一套接口。

- **认证**：`POST /auth/login` 返回 `token`，Web 端同时写入 HttpOnly Cookie `slz_token`；小程序在请求头携带 `Authorization: Bearer <token>`。
- **响应格式**：成功 `{ "code": 0, "data": … }`；失败 `{ "code": <HTTP 状态码>, "message": "中文错误提示" }`，HTTP 状态码与 `code` 一致（400 参数/业务错误、401 未登录、403 无权限、404 不存在、409 并发冲突）。
- **金额单位**：分（整数）。**时间**：ISO 8601（UTC），展示时按北京时间格式化（`src/shared/format.ts`）。

## 认证与账号

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/auth/sms` | `{phone}` 发送验证码（演示环境返回 `demoCode`） |
| POST | `/auth/login` | `{phone, code}` 登录/注册，返回 `{token, user}` |
| POST | `/auth/logout` | 退出 |
| GET | `/auth/me` | 当前用户 |
| POST | `/auth/wechat` | `{code}` 小程序登录（预留，501） |
| PATCH | `/me/profile` | 修改昵称、城市、签名、头像 |
| POST | `/me/realname` | `{name, idNo, face}` 实名认证，自动创建「本人」报名人 |
| GET | `/me/summary` | 我的页统计（积分、券、票根、收藏、未读、入驻状态） |
| GET/POST | `/participants` | 报名人列表 / 添加（需短信验证码） |
| PATCH/DELETE | `/participants/:id` | 修改 / 删除 |
| POST | `/participants/:id/default` | 设为默认 |
| GET/POST | `/addresses` | 收货地址列表 / 新增或修改（带 id） |
| DELETE | `/addresses/:id` | 删除 |
| GET | `/coupons?usable=1&scope=event\|mall` | 优惠券 |

## 赛事与报名

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/events` | 列表，参数：`q city sport mode(watch/compete) phase(open/upcoming/soldout/ended) price(0-50/50-100/100-200/200+) age(kids/teen/adult) time(week/month/later) featured sort(hot/time/price) limit` |
| GET | `/events/:id` | 详情（含票种、主办方、带货商品、是否收藏、阶段） |
| POST | `/events/:id/favorite` | 收藏 / 取消 |
| POST | `/orders` | 创建报名/购票订单：`{eventId, ticketTypeId, participantIds[], quantity?, identity?, teamName?, remark?, extra?, couponId?, agreed}` |
| GET | `/orders?kind=event\|mall&status=` | 我的订单（`status=refund` 表示退款售后） |
| GET | `/orders/:id` | 订单详情（含参赛人、电子票、商品） |
| POST | `/orders/:id/pay` | 支付（演示：直接成功；小程序阶段改为返回 `wx.requestPayment` 参数） |
| POST | `/orders/:id/cancel` | 取消待支付订单 |
| POST | `/orders/:id/refund` | `{reason}` 申请退款，返回可退金额与比例 |
| POST | `/orders/:id/confirm` | 确认收货 |
| GET | `/tickets?kind=event\|pickup` | 我的票证 |
| GET | `/tickets/:code` | 电子票详情 |
| GET | `/tickets/:code/qr` | 获取动态二维码 `{payload, svg, expiresAt}` |

## 商城

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/products?q&category&stub=1&sort` | 商品列表 |
| GET | `/products/:id` | 商品详情 |
| GET/POST/PATCH | `/cart` | 购物车列表 / 加入 `{productId, spec, qty}` / 全选 `{checked}` |
| PATCH/DELETE | `/cart/:id` | 修改数量/勾选 / 删除 |
| POST | `/orders/mall/quote` | 试算（票根立减、积分） |
| POST | `/orders/mall` | 下单 `{items[], delivery, addressId?, couponId?, usePoints?, remark?}` |

## 社区与消息

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET/POST | `/posts` | 动态流（`tab=recommend/city/event/buddy/follow`、`topic`）/ 发布 |
| GET/DELETE | `/posts/:id` | 详情（含评论）/ 删除自己的动态 |
| POST | `/posts/:id/like` `/favorite` `/share` | 点赞 / 收藏 / 转发计数 |
| POST | `/posts/:id/comments` | `{content}` 评论 |
| POST | `/users/:id/follow` | 关注 / 取消 |
| GET | `/messages?category=` | 消息列表 + 各分类未读 |
| POST | `/messages/read` | `{ids?}` 标记已读（不传 ids 为全部已读） |
| POST | `/upload` | `multipart/form-data` 上传图片（≤2MB） |

## 入驻、核销

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET/POST | `/orgs` | 我的入驻主体 / 提交商家或赛事方入驻申请 |
| POST | `/verify` | `{text, as: merchant\|organizer, gate?}` 扫码或手动核销，返回成功/失败原因（used/expired/invalid/forbidden） |
| GET | `/verify/records?as=` | 核销记录 |

## 赛事方（需已入驻赛事方）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/organizer/dashboard` | 工作台数据 |
| GET/POST | `/organizer/events` | 赛事列表（`tab`）/ 新建草稿 |
| GET/PUT/DELETE | `/organizer/events/:id` | 编辑数据（含完整性检查）/ 更新基础信息 / 删除草稿 |
| PUT | `/organizer/events/:id/detail` | 图文详情 |
| PUT | `/organizer/events/:id/tags` | 标签 |
| POST | `/organizer/events/:id/submit` `/withdraw` `/offline` `/copy` | 提交审核 / 撤回 / 下架 / 复制 |
| POST | `/organizer/events/:id/ticket-types` | 新增票种 |
| PUT/DELETE | `/organizer/events/:id/ticket-types/:tid` | 编辑 / 删除（已售出则停用） |
| POST | `/organizer/events/:id/products` | 新增带货商品 |
| PUT/DELETE | `/organizer/events/:id/products/:pid` | 编辑 / 删除 |
| GET | `/organizer/registrations` | 报名管理（`tab audit status eventId ticketTypeId q`） |
| POST | `/organizer/orders/:id/audit` | `{approve, reason?}` 资质审核（驳回自动退款） |
| POST | `/organizer/orders/:id/refund` | `{action: approve\|reject}` 处理退款 |
| GET/POST | `/organizer/results` | 可录入成绩的参赛人 / 发布成绩证书 |
| POST | `/organizer/notify` | 给赛事报名用户发通知 |
| GET | `/organizer/data?eventId=` | 数据中心 |

## 商家（需已入驻商家）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/merchant/dashboard` | 工作台数据 |
| GET/POST | `/merchant/products` | 商品列表 / 发布 |
| PUT/PATCH | `/merchant/products/:id` | 编辑 / 上下架 `{status}` |
| GET | `/merchant/orders?status=paid\|toship\|pickup\|refunding\|completed` | 订单 |
| POST | `/merchant/orders/:id/ship` | `{trackingNo}` 发货 |
| POST | `/merchant/orders/:id/refund` | `{action}` 处理退款 |

## 平台管理（需管理员）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/admin/dashboard` | 概览 |
| GET | `/admin/events?status&q` | 赛事 |
| POST | `/admin/events/:id` | `{approve, reason?}` 审核 |
| PATCH | `/admin/events/:id` | `{featured?, status?: offline\|published}` |
| GET | `/admin/orgs?type&status` | 入驻主体 |
| POST | `/admin/orgs/:id` | `{action: approve\|reject\|disable\|enable, reason?}` |
| GET/PATCH | `/admin/users` `/admin/users/:id` | 用户 / 封禁、角色 |
| GET | `/admin/orders?kind&status&q` | 订单 |
| POST | `/admin/orders/:id/refund` | `{action, reason?}` 平台退款 |
| GET/PATCH | `/admin/posts` `/admin/posts/:id` | 内容审核（隐藏/恢复/置顶） |
| GET/POST/DELETE | `/admin/banners` `/admin/banners/:id` | 轮播图 |
| GET/POST/DELETE | `/admin/tags` `/admin/tags/:id` | 赛事标签库 |
| POST | `/admin/broadcast` | 系统公告群发 |
