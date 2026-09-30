# 网站上线部署手册（腾讯云）

本文档说明如何把本仓库的 Next.js 网站（用户端 H5 + 商家/赛事方工作台 + `/admin` 管理后台 + `/api/v1` 接口）部署到**腾讯云中国大陆服务器**，并完成域名购买、ICP 备案、HTTPS 与公安备案。

> 小程序上线依赖本文完成的「已备案 HTTPS 域名 + 线上 API」，请先完成本文，再看 [小程序上线部署手册](deploy-miniprogram.md)。
>
> README 中的 Vercel 部署适合演示；面向国内用户、需要接入微信小程序时，请按本文部署到国内服务器（微信要求小程序服务器域名必须已完成 ICP 备案）。

文中 `example.com`、`www.example.com`、`1.2.3.4` 等均为占位符，请替换为你的真实域名与服务器 IP。腾讯云控制台菜单与价格会调整，**以官网实际页面为准**。

---

## 目录

1. [整体架构与上线时间线](#1-整体架构与上线时间线)
2. [准备材料与账号](#2-准备材料与账号)
3. [注册腾讯云账号并完成企业实名认证](#3-注册腾讯云账号并完成企业实名认证)
4. [购买服务器](#4-购买服务器)
5. [准备数据库](#5-准备数据库)
6. [购买域名](#6-购买域名)
7. [ICP 备案](#7-icp-备案)
8. [服务器初始化](#8-服务器初始化)
9. [部署应用](#9-部署应用)
10. [配置 Nginx 反向代理](#10-配置-nginx-反向代理)
11. [申请并配置 HTTPS 证书](#11-申请并配置-https-证书)
12. [域名解析](#12-域名解析)
13. [上线验证](#13-上线验证)
14. [公安联网备案](#14-公安联网备案)
15. [日常运维：发布、日志、备份、安全](#15-日常运维)
16. [正式上线前必须处理的代码事项](#16-正式上线前必须处理的代码事项)
17. [常见问题](#17-常见问题)

---

## 1. 整体架构与上线时间线

### 架构

```
                    ┌──────────────── 腾讯云 · 广州地域 ────────────────┐
 浏览器 / 小程序 ──HTTPS──▶ Nginx(443) ──▶ Next.js (PM2, 127.0.0.1:3000)
  www.example.com   │         │                     │
                    │    静态资源缓存             Postgres（云数据库 或 同机自建）
                    └───────────────────────────────────────────────────┘
 微信支付回调 ──HTTPS──▶ https://www.example.com/api/v1/pay/wxpay/notify
```

- 一个 Next.js 进程同时提供网站页面与 `/api/v1` 接口，小程序直接调用同一域名下的接口。
- 构建命令 `npm run build` 会先执行 `scripts/db-setup.ts`：**自动应用 `drizzle/` 下的迁移**；数据库为空时写入演示数据（见 [第 16 节](#16-正式上线前必须处理的代码事项)）。

### 时间线（关键路径是备案）

| 阶段 | 事项 | 耗时参考 |
| --- | --- | --- |
| 第 1 天 | 腾讯云企业实名认证、购买服务器、购买域名、域名实名认证 | 实名认证 1–3 个工作日 |
| 第 2–4 天 | 提交 ICP 备案 → 腾讯云初审 | 1–2 个工作日 |
| 初审后 | 工信部短信核验 → 通信管理局审核 | 一般 3–20 个工作日（各省不同） |
| 备案期间 | 服务器初始化、部署应用、用「服务器 IP / 临时方式」自测 | 可并行 |
| 备案通过后 | 域名解析、HTTPS、上线验证 | 0.5 天 |
| 上线后 30 日内 | 公安联网备案 | 按当地公安要求 |

> **建议**：网站备案和小程序备案可以同时提交（同一主体），整体可节省一到两周。

---

## 2. 准备材料与账号

本项目包含**社区（用户发帖、评论）、商城（多商家）、在线支付**，属于企业经营性质的业务，**必须以企业（或个体工商户）主体备案**，个人备案不允许承载论坛/社区、电商类内容。

| 材料 | 用途 | 说明 |
| --- | --- | --- |
| 营业执照（原件照片/扫描件） | 腾讯云实名、域名实名、ICP 备案、小程序、微信支付 | 经营范围最好包含「体育赛事活动策划」「互联网信息服务」「销售」等相关项 |
| 法定代表人身份证 | ICP 备案 | 正反面 |
| 网站负责人身份证 + 手机号 + 邮箱 | ICP 备案 | 负责人需本人人脸核验，手机号用于工信部短信核验 |
| 应急联系人手机号 | ICP 备案 | 不能与负责人相同 |
| 对公账户 | 企业实名认证（打款方式）、微信支付结算 | |
| 前置审批文件（如涉及） | ICP 备案 | 一般体育赛事/票务不需要；涉及新闻、出版、医疗、文化等需要对应批文 |

> 关于经营许可：若平台向第三方商家收费/抽佣、提供在线交易撮合服务，可能还需要办理**增值电信业务经营许可证（ICP 证 / EDI 证）**。ICP 备案 ≠ 经营许可证，是否需要请咨询当地通信管理局或代办机构，本文不展开。

---

## 3. 注册腾讯云账号并完成企业实名认证

1. 打开 <https://cloud.tencent.com>，使用微信扫码注册。
2. 进入 **账号中心 → 实名认证**，选择 **企业认证**，推荐方式：
   - 法定代表人微信扫码认证（最快，几分钟），或
   - 企业对公账户打款认证（1–3 个工作日）。
3. 建议后续所有云资源、域名、备案都在**同一个企业实名账号**下操作，避免主体不一致导致备案被驳回。
4. 建议开通 **访问管理 (CAM)** 子账号给开发/运维使用，主账号开启 MFA 二次验证。

---

## 4. 购买服务器

### 4.1 选型建议

| 方案 | 组成 | 适合 | 备注 |
| --- | --- | --- | --- |
| **A. 起步 / 低成本** | 轻量应用服务器 Lighthouse 2核4G + 同机自建 PostgreSQL | 试运营、日活较低 | 最便宜、配置最简单；数据库自己备份 |
| **B. 正式生产（推荐）** | 云服务器 CVM 2核4G + 云数据库 PostgreSQL（同地域同 VPC） | 正式运营、涉及支付订单 | 数据库自带主从高可用、自动备份、监控 |

通用建议：

- **地域**：选择 **中国大陆**，按用户所在地就近选择（业务在广州 → **华南地区（广州）**）。只有大陆地域的服务器才能用于 ICP 备案；中国香港/海外服务器无需备案，但**不能用于小程序**（服务器域名须 ICP 备案）且国内访问质量不稳定。
- **配置**：最低 **2 核 4GB**。`next build` 构建时内存占用较高，2GB 机器容易构建失败（如确需 2GB，请按 [8.3](#83-创建-swap2gb-内存机器必做) 添加 swap）。
- **系统镜像**：**Ubuntu Server 24.04 LTS**（本文命令以 Ubuntu 为准）；也可用 OpenCloudOS / TencentOS，命令需自行替换为 `dnf`。
- **计费方式**：**包年包月，且时长 ≥ 3 个月**。腾讯云 ICP 备案要求有符合条件的大陆服务器（包年包月、剩余有效期 ≥ 3 个月），按量计费的服务器无法申请备案授权码。
- **带宽**：Lighthouse 自带固定带宽套餐；CVM 建议按带宽计费 3–5 Mbps 起步。图片素材较多时，后续可接入 CDN / COS 分担带宽。

### 4.2 购买轻量应用服务器（方案 A）

1. 控制台 → **轻量应用服务器** → 新建。
2. 地域：广州；镜像：系统镜像 → Ubuntu Server 24.04 LTS；套餐：2核4G（或更高）；时长 ≥ 3 个月（建议 1 年）。
3. 设置登录方式：推荐 **SSH 密钥**（控制台 → 密钥 → 创建并下载私钥），不要使用弱密码。
4. 购买完成后，在实例详情记下 **公网 IP**。
5. 实例 → **防火墙**：放行 TCP `22`（建议限制为你的办公 IP）、`80`、`443`。**不要**对公网开放 `3000`、`5432`。

### 4.3 购买云服务器 CVM + 云数据库（方案 B）

1. 控制台 → **私有网络 VPC**：在广州地域新建 VPC 与子网（或使用默认 VPC）。CVM 与云数据库**必须在同一 VPC**，才能用内网地址互通。
2. 控制台 → **云服务器 CVM** → 新建：
   - 计费：包年包月；地域：广州；可用区：任选（记下，数据库选同一个）。
   - 机型：标准型 S5/SA5 2核4G 或以上；镜像：Ubuntu 24.04 LTS；系统盘 SSD 50GB 起。
   - 网络：选择上面的 VPC/子网，分配独立公网 IP，按带宽计费。
   - 安全组：新建安全组，入站放行 `22`（限制来源 IP）、`80`、`443`。
3. 云数据库购买见 [5.1](#51-方案-b腾讯云云数据库-postgresql推荐)。

---

## 5. 准备数据库

项目使用 PostgreSQL（Drizzle ORM + `postgres` 驱动），迁移 SQL 不依赖任何扩展，**PostgreSQL 14 及以上**即可，推荐 16。

> 不配置 `DATABASE_URL` 时，应用会使用内嵌的 PGlite 并把数据写到 `./.data/pglite`。它在单进程下能工作，但不支持多进程、没有成熟的备份工具，**不要用于正式环境**。

### 5.1 方案 B：腾讯云云数据库 PostgreSQL（推荐）

1. 控制台 → **云数据库 PostgreSQL** → 新建：
   - 地域/可用区：与 CVM 相同；网络：同一个 VPC/子网。
   - 版本：PostgreSQL 16；架构：双机高可用；规格：1核2G 起步。
   - 计费：包年包月。
2. 创建完成后：
   - **账号管理**：新建账号，例如 `shiliuzi`，设置强密码。
   - **数据库管理**：新建数据库 `shiliuzi`，所有者为 `shiliuzi`。
   - **安全组**：只允许 CVM 所在安全组 / 内网网段访问 5432。
   - **备份设置**：确认自动备份已开启，保留 7 天以上。
3. 在实例详情记下 **内网地址** 与端口，得到连接串：

   ```
   DATABASE_URL=postgres://shiliuzi:<密码>@10.0.0.x:5432/shiliuzi
   ```

   密码中含 `@ : / ? #` 等字符时需要 URL 编码。

> 如果使用轻量服务器又想用云数据库：两者不在同一网络，需要在轻量服务器控制台开启「内网互联」（关联云联网）后才能走内网，否则只能开外网地址（不推荐）。

### 5.2 方案 A：同机安装 PostgreSQL

服务器初始化（第 8 节）完成后执行：

```bash
sudo apt install -y postgresql
sudo systemctl enable --now postgresql
sudo -u postgres psql -c "CREATE USER shiliuzi WITH PASSWORD '请替换为强密码';"
sudo -u postgres psql -c "CREATE DATABASE shiliuzi OWNER shiliuzi;"
```

Ubuntu 默认 PostgreSQL 只监听 `localhost`，保持即可（不要改成 `*`，也不要在防火墙开放 5432）。连接串：

```
DATABASE_URL=postgres://shiliuzi:<密码>@127.0.0.1:5432/shiliuzi
```

同机方案**必须**配置每日备份，见 [15.3](#153-数据库备份)。

---

## 6. 购买域名

1. 控制台 → **域名注册**（DNSPod），搜索想要的域名。
   - 后缀必须是**工信部批准、可备案**的后缀，`.com` `.cn` `.net` `.com.cn` `.top` 等均可；部分新后缀无法备案，购买前在备案页或搜索结果中确认「支持备案」。
   - 小程序、支付、短信签名都会展示品牌，建议域名与品牌相关、简短易记。
2. **创建域名信息模板**：选择 **企业**，填写与营业执照一致的企业名称、地址、联系人，上传营业执照，提交实名审核。
   > 域名持有者必须与 ICP 备案主体**完全一致**，否则备案会被驳回。
3. 使用该模板购买域名（建议一次买 2–5 年，避免忘记续费导致备案失效）。
4. 等待**域名实名认证通过**（一般 1–3 个工作日，状态显示「已实名认证」）。实名认证未通过前无法提交备案。
5. 部分后缀（如 `.cn`）新注册后需等待一段时间才能在管局系统中查到实名信息，若备案提示「域名信息未同步」，等待 1–2 天再试。

---

## 7. ICP 备案

### 7.1 提交前确认

- [ ] 腾讯云账号已完成**企业**实名认证
- [ ] 已有广州（或其他大陆地域）**包年包月、剩余 ≥ 3 个月**的服务器
- [ ] 域名已实名认证，且持有者与备案主体一致
- [ ] 准备好第 2 节材料，负责人可配合人脸核验、接收短信

### 7.2 提交流程

1. 控制台 → **ICP 备案**（或微信搜索「腾讯云网站备案」小程序，人脸核验需要在手机上完成）。
2. **验证备案类型**：选择主体所在省份、主体性质「企业」、证件类型「营业执照」，填写域名。系统会判断是**首次备案**、**新增网站**还是**新增接入**。
3. **填写主体信息**：企业名称、证件号、通信地址（需精确到门牌号）、法定代表人信息、主体负责人信息。
4. **填写网站（互联网信息服务）信息**：
   - 服务类型：网站。
   - 网站名称：不能使用「平台」「中国」「国家」等敏感或泛化词，也不能是纯域名/纯数字，建议与品牌一致，例如「爱我石榴籽」。个别省份要求网站名称与企业名称相关，被驳回时按审核意见修改即可。
   - 网站域名：`example.com`（填写主域名，`www` 等子域名随主域名备案）。
   - 服务内容：按实际选择（如「体育」「综合门户」「网上购物」等，以系统选项为准），前置审批「无」（若不涉及）。
   - 网站备注：简述网站用途，例如「企业官方网站，提供体育赛事报名、票务查询与运动社区服务」。备注写得越具体，驳回概率越低。
   - 接入信息：选择购买的服务器，系统会自动带出备案授权码。
5. **上传资料 + 人脸核验**：上传营业执照、负责人身份证，负责人使用手机完成人脸核验；部分省份要求上传《网站备案信息真实性核验单》，按页面提示下载、签字盖章后上传。
6. **腾讯云初审**：1–2 个工作日，期间客服可能来电核实，注意接听。
7. **工信部短信核验**：初审通过后，负责人手机会收到工信部短信，**24 小时内**在 <https://beian.miit.gov.cn> 完成验证，否则备案被退回。
8. **管局审核**：一般 3–20 个工作日。通过后会收到短信和邮件，获得备案号，例如 `粤ICP备2026xxxxxx号-1`。

### 7.3 备案期间注意

- 备案审核期间**不要**把域名解析到服务器并对外开放访问，不要开放「未备案域名访问」；可以用服务器公网 IP 在内部自测（见 [13.1](#131-备案通过前的内部自测)）。
- 备案通过后，**网站首页底部必须展示备案号**，并链接到 <https://beian.miit.gov.cn/>。当前代码尚未包含该页脚，见 [第 16 节](#16-正式上线前必须处理的代码事项)。
- 服务器到期、更换非腾讯云服务器、域名过期都会导致备案被注销，请开启自动续费。

---

## 8. 服务器初始化

以下命令在服务器上执行（Ubuntu 24.04，默认用户 `ubuntu`）。

### 8.1 登录与基础设置

```bash
ssh -i ~/.ssh/你的私钥.pem ubuntu@1.2.3.4
```

```bash
sudo timedatectl set-timezone Asia/Shanghai
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl nginx build-essential
```

### 8.2 创建部署用户（可选但推荐）

```bash
sudo adduser --disabled-password --gecos "" deploy
sudo mkdir -p /home/deploy/.ssh && sudo cp ~/.ssh/authorized_keys /home/deploy/.ssh/
sudo chown -R deploy:deploy /home/deploy/.ssh
```

后续应用相关操作都以 `deploy` 用户执行（`sudo -iu deploy`）。

### 8.3 创建 swap（2GB 内存机器必做）

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 8.4 安装 Node.js 与 PM2

项目要求 Node ≥ 20.9（`package.json` 的 `engines`），推荐 **Node 22 LTS**。以 `deploy` 用户安装 nvm（国内网络可使用镜像）：

```bash
sudo -iu deploy
export NVM_NODEJS_ORG_MIRROR=https://npmmirror.com/mirrors/node
curl -o- https://gitee.com/mirrors/nvm/raw/master/install.sh | bash
source ~/.bashrc
nvm install 22
nvm alias default 22
npm config set registry https://mirrors.tencent.com/npm/
npm install -g pm2
```

> 若 `gitee.com` 上的 nvm 镜像不可用，可改为从 <https://npmmirror.com/mirrors/node/> 下载 Node 二进制包手动解压安装。腾讯云服务器上也可以使用内网 npm 镜像 `http://mirrors.tencentyun.com/npm/`，速度更快。

---

## 9. 部署应用

### 9.1 获取代码

GitHub 在国内服务器上访问不稳定，任选一种方式：

**方式一：Git 拉取**（推荐将仓库同步到 Gitee / 腾讯云 CODING 等国内托管平台）

```bash
sudo -iu deploy
# 为服务器生成部署密钥，并在代码托管平台添加为只读 Deploy Key
ssh-keygen -t ed25519 -C "deploy@shiliuzi" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub
git clone git@<你的代码仓库地址>.git ~/shiliuzi
```

**方式二：从本地电脑同步源码**（无需服务器访问 Git）

```bash
rsync -az --delete --exclude node_modules --exclude .next --exclude .data --exclude miniapp --exclude '*.zip' --exclude '.env*' ./ deploy@1.2.3.4:~/shiliuzi/
```

> `miniapp/` 目录不参与网站构建（网站只引用 `src/shared`），服务器上可以不放。仓库根目录的 `石榴籽页面.zip` 等大文件也无需上传。

### 9.2 配置环境变量

在服务器上创建 `~/shiliuzi/.env.production.local`（该文件名已被 `.gitignore` 忽略，Next.js 在 `next build` / `next start` 时会自动读取）：

```bash
cd ~/shiliuzi
openssl rand -base64 48   # 生成 AUTH_SECRET 用的随机串
nano .env.production.local
chmod 600 .env.production.local
```

```dotenv
# 数据库（第 5 节得到的连接串）
DATABASE_URL=postgres://shiliuzi:<密码>@127.0.0.1:5432/shiliuzi

# 登录令牌与电子票二维码签名密钥，生产必填，上线后不要更换（更换会使所有登录态与票码失效）
AUTH_SECRET=<上一步生成的随机串>

# 站点公网地址（用于微信支付回调地址），必须是 https 且无结尾斜杠
APP_URL=https://www.example.com

# 每个进程的数据库连接池大小（默认 5）
DB_POOL_MAX=10

# ── 以下在接入小程序时配置，见 docs/deploy-miniprogram.md ──
# WX_APPID=
# WX_SECRET=
# WXPAY_MCHID=
# WXPAY_SERIAL_NO=
# WXPAY_PRIVATE_KEY=
# WXPAY_APIV3_KEY=
# WXPAY_PUBLIC_KEY=
# WXPAY_PUBLIC_KEY_ID=
```

全部变量说明见仓库根目录 [`.env.example`](../.env.example)。

> `BLOB_READ_WRITE_TOKEN` 是 Vercel Blob 的令牌，国内服务器无法使用，**不要配置**。未配置时上传的图片以 data URL 形式存入数据库，见 [第 16 节](#16-正式上线前必须处理的代码事项)。

### 9.3 安装依赖并构建

`npm run build` 会先执行 `tsx scripts/db-setup.ts --build`（迁移数据库），这一步**不会**自动读取 `.env.production.local`，所以需要先把环境变量导入当前 shell：

```bash
cd ~/shiliuzi
npm ci
set -a && . ./.env.production.local && set +a
npm run build
```

构建日志中出现 `[db-setup] migrations applied` 表示数据库迁移成功（首次构建会写入演示数据，并显示 `demo data seeded`）。

> 构建依赖 `tsx`、`typescript` 等 devDependencies，因此用 `npm ci`（不要加 `--omit=dev`）。

### 9.4 使用 PM2 启动并设置开机自启

创建 `~/shiliuzi/ecosystem.config.cjs`：

```js
module.exports = {
  apps: [
    {
      name: "shiliuzi",
      cwd: "/home/deploy/shiliuzi",
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3000",
      env: { NODE_ENV: "production" },
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "1G",
      time: true,
    },
  ],
};
```

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup systemd   # 按输出提示复制执行那条 sudo 命令
curl -s http://127.0.0.1:3000/api/v1/app/config
```

最后一条命令返回 `{"code":0,"data":{...,"demoData":false}}` 即服务正常（`demoData: false` 表示已连接真实 Postgres）。

> 只监听 `127.0.0.1`，外部访问统一经过 Nginx。机器配置较高、访问量较大时可将 `instances` 调大并改为 `exec_mode: "cluster"`（仅限使用真实 Postgres 时）。

---

## 10. 配置 Nginx 反向代理

创建 `/etc/nginx/sites-available/shiliuzi`（先只配置 80 端口，证书就绪后再启用 443，见第 11 节）：

```nginx
upstream shiliuzi_app {
    server 127.0.0.1:3000;
    keepalive 32;
}

server {
    listen 80;
    server_name example.com www.example.com;

    # 证书申请（acme.sh 文件验证时使用）
    location /.well-known/acme-challenge/ { root /var/www/html; }

    location / { return 301 https://www.example.com$request_uri; }
}

server {
    listen 443 ssl http2;   # Nginx ≥ 1.25 可改写为 listen 443 ssl; + http2 on;
    server_name example.com www.example.com;

    ssl_certificate     /etc/nginx/ssl/example.com/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:SSL:10m;

    # 裸域统一跳转到 www
    if ($host = example.com) { return 301 https://www.example.com$request_uri; }

    # 图片上传接口限制 2MB，这里留余量
    client_max_body_size 5m;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;

    # Next.js 带 hash 的构建产物，可长期缓存
    location /_next/static/ {
        proxy_pass http://shiliuzi_app;
        expires 365d;
        add_header Cache-Control "public, immutable";
    }

    location /images/ {
        proxy_pass http://shiliuzi_app;
        expires 7d;
    }

    location / {
        proxy_pass http://shiliuzi_app;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/shiliuzi /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

> 证书还没下发时 `nginx -t` 会因找不到证书文件报错：可先注释掉整个 443 `server` 块，拿到证书后再恢复。
>
> 需要注意：登录 Cookie 在生产环境带 `Secure` 属性，**只能通过 HTTPS 登录**，用 `http://` 访问会出现「登录后仍是未登录」。

---

## 11. 申请并配置 HTTPS 证书

小程序、微信支付回调都强制要求 HTTPS，且证书必须由受信任 CA 签发。任选一种方式：

### 方式一：腾讯云 SSL 证书（手动）

1. 控制台 → **SSL 证书** → 申请免费证书（DV），绑定域名 `www.example.com`（免费证书为单域名，裸域 `example.com` 需再申请一张或使用多域名付费证书）。
2. 验证方式选「自动 DNS 验证」（域名在同账号 DNSPod 时自动完成）。
3. 签发后下载 **Nginx** 格式，上传到服务器：

   ```bash
   sudo mkdir -p /etc/nginx/ssl/example.com
   # 把下载包中的 *_bundle.crt 重命名为 fullchain.pem，*.key 重命名为 privkey.pem
   sudo chmod 600 /etc/nginx/ssl/example.com/privkey.pem
   sudo nginx -t && sudo systemctl reload nginx
   ```

> 免费证书有效期较短（目前为 90 天），**到期前必须手动续期并重新上传**，建议在控制台开启到期提醒，或使用方式二自动续期。

### 方式二：acme.sh + DNSPod 自动签发与续期（推荐）

1. 腾讯云控制台 → **访问管理 → API 密钥**，为子账号创建 `SecretId/SecretKey`，并只授予 DNSPod 权限（`QcloudDNSPodFullAccess`）。
2. 在服务器上（root 或有 sudo 的用户）：

   ```bash
   curl https://get.acme.sh | sh -s email=ops@example.com
   source ~/.bashrc
   export Tencent_SecretId="你的SecretId"
   export Tencent_SecretKey="你的SecretKey"
   acme.sh --issue --dns dns_tencent -d example.com -d www.example.com
   sudo mkdir -p /etc/nginx/ssl/example.com
   acme.sh --install-cert -d example.com \
     --key-file /etc/nginx/ssl/example.com/privkey.pem \
     --fullchain-file /etc/nginx/ssl/example.com/fullchain.pem \
     --reloadcmd "sudo systemctl reload nginx"
   ```

acme.sh 会自动添加定时任务，到期前自动续期并重载 Nginx。

---

## 12. 域名解析

**ICP 备案通过后**再操作：

1. 控制台 → **云解析 DNS**（DNSPod）→ 选择域名 → 添加记录：

   | 主机记录 | 记录类型 | 记录值 | TTL |
   | --- | --- | --- | --- |
   | `@` | A | 服务器公网 IP | 600 |
   | `www` | A | 服务器公网 IP | 600 |

2. 生效检查：

   ```bash
   dig +short www.example.com
   ```

3. 如果域名不是在腾讯云购买的，需要在原注册商处把 NS 修改为 DNSPod 提供的地址，或直接在原注册商处添加 A 记录。

---

## 13. 上线验证

### 13.1 备案通过前的内部自测

在自己电脑的 `/etc/hosts` 中临时加入 `1.2.3.4 www.example.com`（需证书已签发；第 11 节两种方式都走 DNS 验证，不依赖域名解析到服务器），即可在浏览器中以正式域名完整自测，不对外公开。自测完删除该行。

### 13.2 上线检查清单

```bash
curl -I http://example.com                                  # 应 301 到 https://www.example.com
curl -s https://www.example.com/api/v1/app/config           # code 0，demoData 为 false
curl -sI https://www.example.com/ | head -1                 # HTTP/2 200
```

浏览器中逐项检查：

- [ ] 首页、赛事列表、赛事详情、商城、社区正常加载，图片正常
- [ ] 手机号登录成功，刷新后仍保持登录（验证 HTTPS Cookie）
- [ ] `/merchant`、`/organizer`、`/admin` 权限正确，普通用户访问被拒绝
- [ ] 上传头像 / 发帖图片成功
- [ ] 下单 → 支付（演示支付或小程序微信支付）→ 出票 → 电子票二维码显示 → 商家/赛事方扫码核销
- [ ] 首页底部展示 ICP 备案号并可点击跳转
- [ ] <https://www.ssllabs.com/ssltest/> 检测证书链完整

---

## 14. 公安联网备案

网站开通后 **30 日内**需办理公安联网备案：

1. 打开 <https://beian.mps.gov.cn>，注册并登录（企业主体）。
2. 新办网站备案，填写 ICP 备案号、网站信息、服务器接入信息（接入商：腾讯云计算（北京）有限责任公司，服务器所在地：广东省广州市等，按实际填写）。
3. 网站含社区（交互式服务）、电商等功能时，通常会被认定为「交互式服务」，需要按要求补充安全管理制度、落实安全评估等，部分地区需要到当地网安部门现场审核。
4. 审核通过后获得公安备案号，同样需要**在网站底部展示**（带公安备案图标并链接到公安备案查询页面）。

---

## 15. 日常运维

### 15.1 发布新版本

```bash
sudo -iu deploy
cd ~/shiliuzi
git pull                               # 或从本地 rsync 源码
npm ci
set -a && . ./.env.production.local && set +a
npm run build                          # 会自动执行新增的数据库迁移
pm2 reload shiliuzi
```

- 修改数据库结构的流程：本地改 `src/server/db/schema.ts` → `npm run db:generate` 生成迁移 → 提交 `drizzle/` 目录 → 服务器 `npm run build` 自动应用。
- **禁止在生产执行 `npm run db:reset`**：它会删除整个 `public` schema 并重建为演示数据。
- 构建失败时线上进程不受影响（`.next` 目录在构建失败时可能已被部分覆盖，如需零停机可改为在新目录构建后切换软链接）。

### 15.2 日志

```bash
pm2 logs shiliuzi --lines 200          # 应用日志（含微信支付回调错误 [wxpay notify]）
sudo tail -f /var/log/nginx/access.log /var/log/nginx/error.log
pm2 install pm2-logrotate               # 日志轮转，防止磁盘写满
```

### 15.3 数据库备份

- 云数据库：控制台已自动备份；上线前实际做一次「备份恢复到新实例」演练。
- 同机 PostgreSQL：每日 `pg_dump`，并上传到对象存储 COS 做异地保存：

  ```bash
  sudo mkdir -p /var/backups/shiliuzi && sudo chown postgres /var/backups/shiliuzi
  sudo crontab -u postgres -e
  # 每天 03:30 备份，保留 14 天
  30 3 * * * pg_dump -Fc shiliuzi > /var/backups/shiliuzi/$(date +\%F).dump && find /var/backups/shiliuzi -mtime +14 -delete
  ```

  恢复：`pg_restore -d shiliuzi --clean /var/backups/shiliuzi/2026-10-01.dump`。

### 15.4 安全加固

- SSH 仅允许密钥登录：`/etc/ssh/sshd_config` 中设置 `PasswordAuthentication no`，然后 `sudo systemctl restart ssh`。
- 防火墙 / 安全组：22 端口只对办公 IP 开放；3000、5432 不对公网开放。
- `sudo apt install -y fail2ban unattended-upgrades` 防暴力破解、自动安全更新。
- `.env.production.local` 权限 600，不要提交到 Git，不要发到聊天工具。
- 开启腾讯云 **主机安全**（基础版免费）与 **云监控** 告警（CPU、内存、磁盘、带宽、HTTP 探测 `https://www.example.com/api/v1/app/config`）。

---

## 16. 正式上线前必须处理的代码事项

当前代码按「演示/原型」状态实现，下面几项在**对公众开放前必须处理**，否则存在严重安全或合规问题：

| 优先级 | 问题 | 现状（代码位置） | 需要做什么 |
| --- | --- | --- | --- |
| 🔴 阻断 | 短信验证码是模拟的 | `src/server/services/users.ts` 固定接受 `DEMO_SMS_CODE`（默认 `000000`），`POST /api/v1/auth/sms` 还会在响应中返回验证码；**任何人都能登录任意手机号** | 接入腾讯云短信（需先申请短信签名与模板，签名需要已备案的网站或已上线的小程序），验证码存储于数据库/缓存并设置有效期与发送频率限制，接口不再返回验证码 |
| 🔴 阻断 | 空库会自动写入演示数据 | `scripts/db-setup.ts` → `seedIfEmpty`，包含平台管理员 `13800000000` 等演示账号、演示赛事与订单 | 增加「生产不写演示数据」的开关（或改为只创建管理员账号），上线前清空演示数据；登录页的「演示账号一键体验」入口需要隐藏 |
| 🔴 阻断 | 缺少备案号页脚 | 网站没有页脚 | 在网站首页（及 `/admin` 登录页）底部展示 ICP 备案号（链接 `https://beian.miit.gov.cn/`）与公安备案号 |
| 🟠 高 | 图片以 data URL 存入数据库 | `src/app/api/v1/upload/route.ts` 在未配置 Vercel Blob 时返回 base64 | 改为上传到腾讯云 **COS**（可配 CDN），数据库只保存 URL；否则数据库与接口响应体积会快速膨胀。改为 COS 后，小程序需把 COS/CDN 域名加入 `downloadFile` 合法域名 |
| 🟠 高 | 实名认证、人脸核验是模拟的 | `/api/v1/me/realname` | 接入腾讯云 **人脸核身 / 实名核验** 等服务，或调整产品流程 |
| 🟠 高 | 网站端没有真实支付 | 网站只有演示支付；配置微信支付后演示支付自动关闭（`ALLOW_MOCK_PAY` 默认关闭） | 正式环境**不要**设置 `ALLOW_MOCK_PAY=1`（任何人都能把订单标记为已支付）。网站端报名/购物需要另行接入微信 H5/Native 支付，或引导到小程序完成支付 |
| 🟡 中 | 用户协议、隐私政策 | 目前链接到赛事协议页 | 编写正式的《用户协议》《隐私政策》页面（小程序审核、应用合规检测都会检查） |
| 🟡 中 | 社区内容安全 | 发帖/评论无内容审核 | 接入内容安全服务（如腾讯云 天御/内容安全，或微信 `msgSecCheck`），配合 `/admin/posts` 人工审核 |
| 🟡 中 | 占位图片素材 | `public/images/` 裁剪自原型 | 替换为正式素材，确认版权 |

---

## 17. 常见问题

**`npm run build` 被 Killed / JavaScript heap out of memory**
内存不足。升级到 4GB 或添加 swap（[8.3](#83-创建-swap2gb-内存机器必做)），必要时 `NODE_OPTIONS=--max-old-space-size=3072 npm run build`。

**构建报 `[db-setup] failed: ... ECONNREFUSED / password authentication failed`**
`DATABASE_URL` 未导入 shell 或不正确。确认执行过 `set -a && . ./.env.production.local && set +a`；在服务器上用 `psql "$DATABASE_URL" -c 'select 1'` 测试连通性（需 `sudo apt install postgresql-client`）。

**访问返回 502 Bad Gateway**
Next.js 进程未运行：`pm2 status`、`pm2 logs shiliuzi`。常见原因是生产环境未设置 `AUTH_SECRET`（报 `AUTH_SECRET must be set in production`）。

**登录后刷新又变成未登录**
没有走 HTTPS，或 Nginx 没有传递 `X-Forwarded-Proto`。生产环境 Cookie 带 `Secure`，必须 HTTPS 访问。

**访问提示「网站暂时无法访问 / 未备案」**
域名解析到了腾讯云大陆服务器但备案未通过或已被注销，检查备案状态；备案通过后该拦截会自动解除（可能有几小时延迟）。

**更换了 `AUTH_SECRET`**
所有用户需要重新登录，已生成的电子票二维码签名全部失效（刷新后重新生成即可）。无特殊原因不要更换。
