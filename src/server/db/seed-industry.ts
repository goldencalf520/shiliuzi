/**
 * 全国产业资源对接平台 · 演示数据（省份 / 重点市区 / 企业）。
 * 统计数字与联系人为演示口径，正式上线前请替换为运营核实的数据。
 */
import { eq, sql } from "drizzle-orm";
import type { DB } from "./index";
import * as s from "./schema";
import type { ChainStage, CompanyCert } from "./schema";

type Chain = { up: ChainStage; mid: ChainStage; down: ChainStage; position: string };

/** 各主导产业的产业链模板 */
const CHAINS: Record<string, Chain> = {
  电子信息: { up: { title: "上游", desc: "核心材料 / 芯片设计" }, mid: { title: "中游", desc: "电子制造 / 封装测试" }, down: { title: "下游", desc: "整机 / 应用 / 服务" }, position: "中游（制造 / 封装）" },
  新能源: { up: { title: "上游", desc: "锂矿 / 硅料 / 正负极材料" }, mid: { title: "中游", desc: "电芯制造 / 组件封装" }, down: { title: "下游", desc: "整车配套 / 储能电站 / 回收" }, position: "中游（电芯 / 组件制造）" },
  汽车制造: { up: { title: "上游", desc: "钢材 / 芯片 / 零部件" }, mid: { title: "中游", desc: "整车制造 / 总装" }, down: { title: "下游", desc: "销售 / 后市场 / 出行" }, position: "中游（整车制造）" },
  智能制造: { up: { title: "上游", desc: "核心零部件 / 工业软件" }, mid: { title: "中游", desc: "机器人 / 智能装备集成" }, down: { title: "下游", desc: "智能工厂 / 行业应用" }, position: "中游（装备集成）" },
  生物医药: { up: { title: "上游", desc: "原料药 / 研发外包" }, mid: { title: "中游", desc: "制剂生产 / 器械制造" }, down: { title: "下游", desc: "医院 / 药店 / 健康服务" }, position: "中游（药品 / 器械制造）" },
  新材料: { up: { title: "上游", desc: "矿产 / 基础化工原料" }, mid: { title: "中游", desc: "材料制备 / 改性加工" }, down: { title: "下游", desc: "电子 / 汽车 / 航空应用" }, position: "中游（材料制备）" },
  装备制造: { up: { title: "上游", desc: "钢材 / 关键零部件" }, mid: { title: "中游", desc: "整机制造 / 系统集成" }, down: { title: "下游", desc: "工程施工 / 运维服务" }, position: "中游（整机制造）" },
  互联网: { up: { title: "上游", desc: "算力 / 数据中心 / 芯片" }, mid: { title: "中游", desc: "平台 / 云服务 / AI 模型" }, down: { title: "下游", desc: "电商 / 内容 / 企业应用" }, position: "中游（平台与云服务）" },
  石油化工: { up: { title: "上游", desc: "原油 / 天然气" }, mid: { title: "中游", desc: "炼油 / 乙烯 / 精细化工" }, down: { title: "下游", desc: "塑料 / 化纤 / 新材料" }, position: "中游（炼化一体化）" },
  有色金属: { up: { title: "上游", desc: "采矿 / 选矿" }, mid: { title: "中游", desc: "冶炼 / 压延加工" }, down: { title: "下游", desc: "电子 / 建筑 / 新能源应用" }, position: "中游（冶炼加工）" },
  现代农业: { up: { title: "上游", desc: "种业 / 农资 / 农机" }, mid: { title: "中游", desc: "种植养殖 / 精深加工" }, down: { title: "下游", desc: "冷链 / 商超 / 电商" }, position: "中游（农产品加工）" },
  消费品: { up: { title: "上游", desc: "原材料 / 包装" }, mid: { title: "中游", desc: "生产制造 / 品牌" }, down: { title: "下游", desc: "渠道 / 零售 / 出海" }, position: "中游（生产制造）" },
};

/** [名称, 标签, 主导产业, 特色产业, 产业规模, 园区数, 重点产品, 核心企业数] */
type CityRow = [string, string[], string, string, string, number, string, number];
type ProvRow = {
  code: string;
  name: string;
  abbr: string;
  letter: string;
  slogan: string;
  industries: string[];
  parks: number;
  stat: number;
  gov?: string;
  hot?: boolean;
  hue: number;
  cities: CityRow[];
};

const PROVINCES: ProvRow[] = [
  { code: "anhui", name: "安徽省", abbr: "皖", letter: "A", slogan: "长三角科创与新能源汽车新高地", industries: ["汽车制造", "电子信息", "新材料", "新能源", "消费品"], parks: 118, stat: 12600, gov: "https://www.ah.gov.cn", hue: 200, cities: [
    ["合肥市", ["新能源汽车", "集成电路", "人工智能"], "新能源", "人工智能 / 集成电路", "1.3 万亿", 32, "新能源汽车 / 光伏逆变器 / 智能语音", 2100],
    ["芜湖市", ["汽车制造", "机器人", "新材料"], "汽车制造", "工业机器人 / 通用航空", "5200 亿", 14, "整车 / 汽车零部件 / 机器人", 900],
  ] },
  { code: "macau", name: "澳门特别行政区", abbr: "澳", letter: "A", slogan: "世界旅游休闲中心与中葡商贸合作平台", industries: ["消费品", "互联网", "生物医药"], parks: 3, stat: 800, gov: "https://www.gov.mo", hue: 160, cities: [
    ["澳门半岛", ["中医药", "会展", "现代金融"], "生物医药", "中医药大健康 / 会展商贸", "380 亿", 3, "中医药 / 会展服务", 120],
  ] },
  { code: "beijing", name: "北京市", abbr: "京", letter: "B", slogan: "国际科技创新中心", industries: ["互联网", "电子信息", "生物医药", "智能制造", "汽车制造"], parks: 64, stat: 21000, gov: "https://www.beijing.gov.cn", hot: false, hue: 5, cities: [
    ["海淀区", ["人工智能", "软件信息", "集成电路"], "互联网", "人工智能 / 软件信息服务", "1.2 万亿", 12, "大模型 / 智能终端 / 工业软件", 3800],
    ["朝阳区", ["显示面板", "数字经济", "文化科技"], "电子信息", "显示器件 / 数字经济", "8600 亿", 9, "显示面板 / 物联网 / 数字内容", 2600],
    ["北京经济技术开发区", ["新能源汽车", "生物医药", "机器人"], "智能制造", "机器人 / 新能源汽车", "6800 亿", 7, "智能网联汽车 / 生物药 / 机器人", 1500],
  ] },
  { code: "chongqing", name: "重庆市", abbr: "渝", letter: "C", slogan: "西部先进制造业重镇", industries: ["汽车制造", "电子信息", "装备制造", "新材料", "消费品"], parks: 86, stat: 11200, gov: "https://www.cq.gov.cn", hue: 25, cities: [
    ["两江新区", ["汽车制造", "电子信息", "装备制造"], "汽车制造", "智能网联新能源汽车", "5800 亿", 12, "整车 / 笔电 / 智能终端", 1600],
    ["江北区", ["汽车制造", "现代金融", "商贸"], "汽车制造", "汽车研发 / 现代金融", "2100 亿", 5, "乘用车 / 汽车零部件", 600],
  ] },
  { code: "fujian", name: "福建省", abbr: "闽", letter: "F", slogan: "新能源与海洋经济强省", industries: ["电子信息", "新能源", "石油化工", "有色金属", "消费品"], parks: 102, stat: 14800, gov: "https://www.fujian.gov.cn", hue: 190, cities: [
    ["宁德市", ["锂电新能源", "不锈钢", "新能源汽车"], "新能源", "锂电池 / 不锈钢新材料", "3800 亿", 8, "动力电池 / 储能系统 / 不锈钢", 520],
    ["厦门市", ["电子信息", "新材料", "生物医药"], "电子信息", "平板显示 / 钨钼新材料", "8500 亿", 16, "显示面板 / 钨钼制品 / 疫苗", 1800],
    ["福州市", ["数字经济", "纺织化纤", "机械装备"], "电子信息", "数字经济 / 纺织化纤", "7200 亿", 14, "光电显示 / 化纤 / 机电", 1500],
  ] },
  { code: "gansu", name: "甘肃省", abbr: "甘", letter: "G", slogan: "西北新能源与有色冶金基地", industries: ["新能源", "有色金属", "石油化工", "现代农业", "装备制造"], parks: 72, stat: 4200, gov: "https://www.gansu.gov.cn", hue: 35, cities: [
    ["兰州市", ["石油化工", "装备制造", "生物医药"], "石油化工", "石化新材料 / 生物医药", "3400 亿", 10, "乙烯 / 合成橡胶 / 疫苗", 620],
    ["金昌市", ["有色金属", "新能源", "新材料"], "有色金属", "镍钴新材料", "1100 亿", 4, "镍 / 钴 / 铂族金属", 150],
  ] },
  { code: "guangdong", name: "广东省", abbr: "粤", letter: "G", slogan: "全国电子信息产业核心基地", industries: ["电子信息", "智能制造", "新能源", "生物医药", "新材料"], parks: 321, stat: 32000, gov: "https://www.gd.gov.cn", hot: true, hue: 220, cities: [
    ["深圳市", ["电子信息", "AI", "芯片"], "电子信息", "人工智能 / 芯片设计", "2.8 万亿", 48, "智能终端 / 芯片 / 通信设备", 4200],
    ["广州市", ["汽车制造", "互联网", "商贸"], "汽车制造", "智能网联汽车 / 生物医药", "1.6 万亿", 36, "整车 / 汽车零部件 / 数字内容", 3500],
    ["佛山市", ["智能制造", "陶瓷建材", "家电"], "智能制造", "智能家电 / 陶瓷建材", "1.1 万亿", 30, "家电 / 机器人 / 陶瓷", 2800],
    ["东莞市", ["电子信息", "机械制造", "新材料"], "电子信息", "智能手机 / 精密制造", "1.2 万亿", 28, "智能手机 / 电子元器件 / 模具", 2600],
  ] },
  { code: "guangxi", name: "广西壮族自治区", abbr: "桂", letter: "G", slogan: "面向东盟的开放合作前沿", industries: ["有色金属", "汽车制造", "装备制造", "现代农业", "电子信息"], parks: 88, stat: 6800, gov: "http://www.gxzf.gov.cn", hue: 140, cities: [
    ["柳州市", ["汽车制造", "工程机械", "钢铁"], "汽车制造", "新能源汽车 / 工程机械", "4800 亿", 11, "微型车 / 装载机 / 钢材", 700],
    ["南宁市", ["电子信息", "铝加工", "东盟商贸"], "电子信息", "电子信息 / 铝精深加工", "3200 亿", 12, "智能终端 / 铝材 / 跨境电商", 820],
  ] },
  { code: "guizhou", name: "贵州省", abbr: "黔", letter: "G", slogan: "国家大数据综合试验区", industries: ["互联网", "消费品", "新材料", "现代农业", "新能源"], parks: 76, stat: 5100, gov: "https://www.guizhou.gov.cn", hue: 120, cities: [
    ["贵阳市", ["大数据", "电子信息", "磷化工"], "互联网", "大数据 / 数据中心", "2400 亿", 12, "数据中心 / 电子元件 / 磷化工", 780],
    ["遵义市", ["白酒", "茶叶", "航天装备"], "消费品", "酱香白酒 / 航天装备", "2600 亿", 8, "白酒 / 茶叶 / 航天元器件", 560],
  ] },
  { code: "hainan", name: "海南省", abbr: "琼", letter: "H", slogan: "中国特色自由贸易港", industries: ["现代农业", "石油化工", "生物医药", "消费品", "互联网"], parks: 30, stat: 3200, gov: "https://www.hainan.gov.cn", hue: 175, cities: [
    ["海口市", ["生物医药", "免税商贸", "数字经济"], "生物医药", "生物医药 / 免税消费", "1400 亿", 7, "药品 / 免税零售 / 数字服务", 460],
    ["三亚市", ["南繁种业", "深海科技", "旅游消费"], "现代农业", "南繁种业 / 深海科技", "900 亿", 4, "种业 / 深海装备 / 文旅", 260],
  ] },
  { code: "hebei", name: "河北省", abbr: "冀", letter: "H", slogan: "京津冀协同发展的先进制造承载地", industries: ["装备制造", "新材料", "生物医药", "现代农业", "消费品"], parks: 190, stat: 13500, gov: "https://www.hebei.gov.cn", hue: 45, cities: [
    ["石家庄市", ["生物医药", "新一代信息技术", "装备制造"], "生物医药", "生物医药 / 电子信息", "3800 亿", 18, "原料药 / 通信设备 / 装备", 980],
    ["唐山市", ["钢铁", "装备制造", "新材料"], "装备制造", "精品钢材 / 轨道交通装备", "5600 亿", 15, "钢材 / 动车组 / 机器人", 1100],
  ] },
  { code: "henan", name: "河南省", abbr: "豫", letter: "H", slogan: "中部地区先进制造业与物流枢纽", industries: ["装备制造", "汽车制造", "电子信息", "现代农业", "消费品"], parks: 184, stat: 16800, gov: "https://www.henan.gov.cn", hue: 30, cities: [
    ["郑州市", ["电子信息", "汽车制造", "装备制造"], "电子信息", "智能终端 / 新能源客车", "1.4 万亿", 20, "智能手机 / 客车 / 盾构机", 2400],
    ["洛阳市", ["装备制造", "新材料", "有色金属"], "装备制造", "高端装备 / 钼钨新材料", "4600 亿", 12, "轴承 / 拖拉机 / 钼制品", 860],
  ] },
  { code: "heilongjiang", name: "黑龙江省", abbr: "黑", letter: "H", slogan: "国家粮食安全压舱石与老工业基地", industries: ["现代农业", "装备制造", "石油化工", "生物医药", "新材料"], parks: 96, stat: 5400, gov: "https://www.hlj.gov.cn", hue: 210, cities: [
    ["哈尔滨市", ["装备制造", "生物医药", "绿色食品"], "装备制造", "发电装备 / 航空航天", "3200 亿", 14, "电站设备 / 航空器件 / 药品", 820],
    ["大庆市", ["石油化工", "新材料", "现代农业"], "石油化工", "石油开采 / 化工新材料", "2800 亿", 8, "原油 / 化工新材料", 480],
  ] },
  { code: "hubei", name: "湖北省", abbr: "鄂", letter: "H", slogan: "中部光电子与汽车产业高地", industries: ["汽车制造", "电子信息", "生物医药", "装备制造", "新材料"], parks: 146, stat: 18200, gov: "https://www.hubei.gov.cn", hot: true, hue: 200, cities: [
    ["武汉市", ["光电子", "汽车制造", "生物医药"], "电子信息", "光通信 / 存储芯片", "1.1 万亿", 26, "光纤光缆 / 存储芯片 / 整车", 3200],
    ["襄阳市", ["汽车制造", "装备制造", "新能源"], "汽车制造", "新能源汽车 / 航空航天", "3600 亿", 10, "整车 / 汽车零部件 / 电池", 780],
  ] },
  { code: "hunan", name: "湖南省", abbr: "湘", letter: "H", slogan: "工程机械与轨道交通之都", industries: ["装备制造", "新材料", "电子信息", "汽车制造", "现代农业"], parks: 150, stat: 15200, gov: "https://www.hunan.gov.cn", hue: 10, cities: [
    ["长沙市", ["工程机械", "电子信息", "新材料"], "装备制造", "工程机械 / 新一代半导体", "9800 亿", 22, "混凝土机械 / 起重机 / 显示器件", 2600],
    ["株洲市", ["轨道交通", "航空动力", "硬质合金"], "装备制造", "轨道交通装备 / 中小航空发动机", "3200 亿", 9, "电力机车 / 航空发动机 / 硬质合金", 720],
  ] },
  { code: "jilin", name: "吉林省", abbr: "吉", letter: "J", slogan: "中国汽车工业摇篮", industries: ["汽车制造", "石油化工", "现代农业", "生物医药", "装备制造"], parks: 64, stat: 4600, gov: "http://www.jl.gov.cn", hue: 215, cities: [
    ["长春市", ["汽车制造", "光电信息", "轨道客车"], "汽车制造", "整车 / 光电信息", "5200 亿", 12, "整车 / 轨道客车 / 光学仪器", 900],
    ["吉林市", ["石油化工", "碳纤维", "冶金"], "石油化工", "化工新材料 / 碳纤维", "1600 亿", 6, "化工原料 / 碳纤维", 380],
  ] },
  { code: "jiangsu", name: "江苏省", abbr: "苏", letter: "J", slogan: "全国制造业第一大省", industries: ["智能制造", "电子信息", "新能源", "生物医药", "装备制造"], parks: 298, stat: 28000, gov: "https://www.jiangsu.gov.cn", hot: true, hue: 190, cities: [
    ["苏州市", ["电子信息", "装备制造", "生物医药"], "电子信息", "光通信 / 纳米新材料", "4.3 万亿", 42, "电子元器件 / 光纤光缆 / 创新药", 4600],
    ["南京市", ["软件信息", "智能电网", "集成电路"], "智能制造", "智能电网 / 软件信息", "1.6 万亿", 28, "电网自动化 / 软件 / 芯片", 3100],
    ["无锡市", ["集成电路", "物联网", "高端装备"], "电子信息", "物联网 / 集成电路", "2.1 万亿", 22, "芯片封测 / 传感器 / 装备", 2700],
    ["常州市", ["新能源", "智能装备", "新材料"], "新能源", "光伏 / 动力电池", "1.4 万亿", 18, "光伏组件 / 动力电池 / 碳材料", 2200],
    ["徐州市", ["工程机械", "新能源", "生物医药"], "装备制造", "工程机械 / 光伏材料", "6200 亿", 12, "起重机 / 挖掘机 / 硅料", 1300],
    ["连云港市", ["生物医药", "石油化工", "新材料"], "生物医药", "创新药 / 石化基地", "3200 亿", 8, "抗肿瘤药 / 化工新材料", 650],
  ] },
  { code: "jiangxi", name: "江西省", abbr: "赣", letter: "J", slogan: "有色金属与锂电产业基地", industries: ["有色金属", "新能源", "电子信息", "航空装备", "现代农业"], parks: 112, stat: 8900, gov: "http://www.jiangxi.gov.cn", hue: 100, cities: [
    ["南昌市", ["电子信息", "航空装备", "汽车制造"], "电子信息", "VR / 航空制造", "4100 亿", 12, "光电模组 / 教练机 / 整车", 1100],
    ["赣州市", ["稀土", "有色金属", "家具"], "有色金属", "稀土永磁 / 钨冶炼", "2600 亿", 10, "稀土材料 / 钨制品 / 家具", 820],
  ] },
  { code: "liaoning", name: "辽宁省", abbr: "辽", letter: "L", slogan: "国家重大装备与石化产业基地", industries: ["装备制造", "石油化工", "新材料", "汽车制造", "电子信息"], parks: 104, stat: 9600, gov: "https://www.ln.gov.cn", hue: 225, cities: [
    ["沈阳市", ["装备制造", "汽车制造", "航空"], "装备制造", "机器人 / 航空制造", "4600 亿", 14, "机床 / 机器人 / 整车", 1300],
    ["大连市", ["石油化工", "船舶海工", "软件信息"], "石油化工", "炼化一体化 / 船舶海工", "5200 亿", 13, "炼化产品 / 船舶 / 软件外包", 1400],
  ] },
  { code: "neimenggu", name: "内蒙古自治区", abbr: "蒙", letter: "N", slogan: "国家重要能源和战略资源基地", industries: ["新能源", "有色金属", "现代农业", "石油化工", "消费品"], parks: 74, stat: 5200, gov: "https://www.nmg.gov.cn", hue: 40, cities: [
    ["呼和浩特市", ["乳业", "光伏材料", "数据中心"], "现代农业", "乳业 / 单晶硅材料", "2600 亿", 9, "乳制品 / 单晶硅 / 算力", 620],
    ["包头市", ["稀土", "钢铁", "新能源装备"], "有色金属", "稀土新材料 / 风电装备", "3300 亿", 8, "稀土功能材料 / 钢材 / 风机", 700],
  ] },
  { code: "ningxia", name: "宁夏回族自治区", abbr: "宁", letter: "N", slogan: "黄河流域生态保护与新能源示范区", industries: ["新能源", "新材料", "现代农业", "石油化工"], parks: 28, stat: 2100, gov: "https://www.nx.gov.cn", hue: 50, cities: [
    ["银川市", ["新材料", "新能源", "葡萄酒"], "新材料", "单晶硅 / 葡萄酒", "1200 亿", 6, "硅材料 / 葡萄酒 / 枸杞", 360],
  ] },
  { code: "qinghai", name: "青海省", abbr: "青", letter: "Q", slogan: "世界级盐湖产业基地", industries: ["新能源", "有色金属", "新材料", "现代农业"], parks: 22, stat: 1500, gov: "http://www.qinghai.gov.cn", hue: 195, cities: [
    ["西宁市", ["锂电材料", "光伏", "高原特色农业"], "新能源", "锂电材料 / 光伏制造", "900 亿", 5, "碳酸锂 / 光伏组件 / 牦牛乳", 260],
  ] },
  { code: "shandong", name: "山东省", abbr: "鲁", letter: "S", slogan: "工业门类最齐全的制造业大省", industries: ["装备制造", "石油化工", "消费品", "现代农业", "新材料"], parks: 260, stat: 23000, gov: "http://www.shandong.gov.cn", hot: true, hue: 205, cities: [
    ["青岛市", ["家电", "轨道交通", "海洋经济"], "消费品", "智能家电 / 轨道交通", "1.8 万亿", 24, "家电 / 高速列车 / 啤酒", 2800],
    ["济南市", ["信息技术", "智能装备", "生物医药"], "电子信息", "服务器 / 量子科技", "1.3 万亿", 20, "服务器 / 重卡 / 药品", 2300],
    ["烟台市", ["化工新材料", "黄金", "汽车"], "石油化工", "化工新材料 / 黄金", "1.1 万亿", 16, "聚氨酯 / 黄金 / 葡萄酒", 1600],
    ["潍坊市", ["动力装备", "农机", "声学光电"], "装备制造", "动力装备 / 智能农机", "9200 亿", 14, "发动机 / 拖拉机 / 声学器件", 1500],
  ] },
  { code: "shanxi", name: "山西省", abbr: "晋", letter: "S", slogan: "能源革命综合改革试点省", industries: ["新能源", "新材料", "装备制造", "现代农业"], parks: 88, stat: 6200, gov: "http://www.shanxi.gov.cn", hue: 30, cities: [
    ["太原市", ["不锈钢", "装备制造", "信创"], "新材料", "不锈钢 / 煤机装备", "2700 亿", 10, "不锈钢 / 矿山装备 / 服务器", 760],
    ["长治市", ["光伏", "LED", "煤化工"], "新能源", "光伏 / 半导体照明", "1500 亿", 6, "光伏电池 / LED 芯片", 380],
  ] },
  { code: "shaanxi", name: "陕西省", abbr: "陕", letter: "S", slogan: "西部科教与光伏产业重镇", industries: ["新能源", "电子信息", "装备制造", "汽车制造", "石油化工"], parks: 96, stat: 9300, gov: "http://www.shaanxi.gov.cn", hue: 15, cities: [
    ["西安市", ["光伏", "半导体", "航空航天"], "新能源", "光伏 / 半导体", "1.2 万亿", 20, "单晶硅片 / 存储芯片 / 飞机", 2200],
    ["宝鸡市", ["钛材料", "装备制造", "汽车零部件"], "新材料", "钛及钛合金", "2600 亿", 7, "钛材 / 重卡 / 机床", 540],
  ] },
  { code: "shanghai", name: "上海市", abbr: "沪", letter: "S", slogan: "国际经济、金融、贸易、航运和科创中心", industries: ["电子信息", "汽车制造", "生物医药", "装备制造", "新材料"], parks: 88, stat: 24000, gov: "https://www.shanghai.gov.cn", hue: 230, cities: [
    ["浦东新区", ["集成电路", "生物医药", "人工智能"], "电子信息", "集成电路 / 生物医药", "1.7 万亿", 14, "晶圆 / 创新药 / 大飞机", 4200],
    ["嘉定区", ["汽车制造", "智能传感", "氢能"], "汽车制造", "智能网联汽车 / 氢能", "6800 亿", 8, "整车 / 汽车零部件 / 传感器", 1500],
    ["闵行区", ["航空航天", "高端装备", "医疗器械"], "装备制造", "航天装备 / 医疗器械", "5400 亿", 8, "航天器件 / 医学影像设备", 1300],
  ] },
  { code: "sichuan", name: "四川省", abbr: "川", letter: "S", slogan: "西部电子信息与清洁能源高地", industries: ["电子信息", "装备制造", "新能源", "消费品", "现代农业"], parks: 168, stat: 17800, gov: "https://www.sc.gov.cn", hot: true, hue: 170, cities: [
    ["成都市", ["电子信息", "航空装备", "生物医药"], "电子信息", "集成电路 / 新型显示", "1.3 万亿", 30, "芯片封测 / 显示面板 / 发电设备", 3300],
    ["绵阳市", ["电子信息", "军民融合", "新材料"], "电子信息", "智能终端 / 军民融合", "3200 亿", 9, "电视 / 显示模组 / 新材料", 720],
  ] },
  { code: "taiwan", name: "台湾省", abbr: "台", letter: "T", slogan: "全球半导体与电子制造重镇", industries: ["电子信息", "装备制造", "石油化工", "消费品"], parks: 60, stat: 16000, hue: 185, cities: [
    ["新竹市", ["半导体", "电子信息", "精密机械"], "电子信息", "晶圆制造 / 芯片设计", "1.5 万亿", 6, "晶圆 / 芯片 / 光电器件", 1200],
  ] },
  { code: "tianjin", name: "天津市", abbr: "津", letter: "T", slogan: "全国先进制造研发基地", industries: ["装备制造", "石油化工", "电子信息", "生物医药", "汽车制造"], parks: 52, stat: 9800, gov: "https://www.tj.gov.cn", hue: 215, cities: [
    ["滨海新区", ["航空航天", "石油化工", "信创"], "装备制造", "航空航天 / 信创", "9200 亿", 16, "飞机总装 / 运载火箭 / 服务器", 2400],
  ] },
  { code: "xizang", name: "西藏自治区", abbr: "藏", letter: "X", slogan: "国家清洁能源接续基地", industries: ["新能源", "现代农业", "消费品", "生物医药"], parks: 12, stat: 600, gov: "https://www.xizang.gov.cn", hue: 200, cities: [
    ["拉萨市", ["高原生物", "藏医药", "清洁能源"], "生物医药", "藏医药 / 天然饮用水", "420 亿", 3, "藏药 / 饮用水 / 青稞制品", 120],
  ] },
  { code: "xinjiang", name: "新疆维吾尔自治区", abbr: "新", letter: "X", slogan: "丝绸之路经济带核心区", industries: ["石油化工", "新能源", "现代农业", "有色金属", "消费品"], parks: 84, stat: 5600, gov: "https://www.xinjiang.gov.cn", hue: 35, cities: [
    ["乌鲁木齐市", ["新能源装备", "商贸物流", "石油化工"], "新能源", "风电装备 / 商贸物流", "2200 亿", 10, "风机 / 石化产品 / 陆港物流", 680],
    ["克拉玛依市", ["石油化工", "数据中心", "油气装备"], "石油化工", "油气开采 / 云计算", "1300 亿", 5, "原油 / 润滑油 / 算力", 320],
  ] },
  { code: "hongkong", name: "香港特别行政区", abbr: "港", letter: "X", slogan: "国际金融、航运和贸易中心", industries: ["互联网", "生物医药", "消费品", "电子信息"], parks: 6, stat: 3200, gov: "https://www.gov.hk", hue: 240, cities: [
    ["香港岛", ["现代金融", "生物科技", "专业服务"], "互联网", "金融科技 / 生物科技", "1.2 万亿", 3, "金融服务 / 生物科技 / 贸易", 1600],
  ] },
  { code: "yunnan", name: "云南省", abbr: "云", letter: "Y", slogan: "绿色能源与面向南亚东南亚辐射中心", industries: ["有色金属", "新能源", "现代农业", "生物医药", "消费品"], parks: 82, stat: 6300, gov: "https://www.yn.gov.cn", hue: 150, cities: [
    ["昆明市", ["生物医药", "有色金属", "绿色食品"], "生物医药", "中药材 / 疫苗", "2600 亿", 12, "三七制剂 / 疫苗 / 鲜花", 780],
    ["曲靖市", ["光伏", "锂电材料", "烟草"], "新能源", "单晶硅 / 电池材料", "1900 亿", 7, "硅棒 / 磷酸铁锂 / 卷烟", 460],
  ] },
  { code: "zhejiang", name: "浙江省", abbr: "浙", letter: "Z", slogan: "数字经济与民营经济强省", industries: ["互联网", "电子信息", "汽车制造", "新材料", "消费品"], parks: 236, stat: 26000, gov: "https://www.zj.gov.cn", hot: true, hue: 160, cities: [
    ["杭州市", ["数字经济", "电子商务", "安防"], "互联网", "云计算 / 视觉智能", "2.1 万亿", 30, "电商平台 / 云服务 / 安防设备", 3900],
    ["宁波市", ["石油化工", "汽车零部件", "光学电子"], "石油化工", "绿色石化 / 光学电子", "1.9 万亿", 26, "炼化产品 / 汽车零部件 / 镜头模组", 3400],
  ] },
];

/** [企业名, Logo 文字, Logo 色, 省份 code, 城市, 区县, 行业, 主营, 标签, 成立年, 员工, 厂房, 年产能, 简介, 官网, 推荐, 省级龙头] */
type CoRow = [string, string, string, string, string, string | null, string, string[], string[], number, number, string | null, string | null, string, string, boolean, boolean];

const COMPANIES: CoRow[] = [
  ["华为技术有限公司", "HUAWEI", "#e60012", "guangdong", "深圳市", "龙岗区", "电子信息", ["通信设备", "智能终端", "芯片设计"], ["高新企业", "龙头企业", "专精特新", "规模以上"], 1987, 207000, "150 万㎡", "3 亿台+",
    "华为始于 1987 年，是全球领先的 ICT（信息与通信）基础设施和智能终端提供商，致力于把数字世界带入每个人、每个家庭、每个组织，构建万物互联的智能世界。业务覆盖运营商网络、企业业务、终端、云计算与智能汽车解决方案。", "https://www.huawei.com", true, true],
  ["腾讯科技（深圳）有限公司", "Tencent", "#1e6fff", "guangdong", "深圳市", "南山区", "互联网", ["互联网", "云计算", "人工智能"], ["高新企业"], 1998, 105000, null, null,
    "腾讯以技术丰富互联网用户的生活，业务涵盖社交通信、数字内容、金融科技、云计算与企业服务，为各行各业提供数字化转型的连接器与工具箱。", "https://www.tencent.com", false, true],
  ["中兴通讯股份有限公司", "ZTE中兴", "#0072ce", "guangdong", "深圳市", "南山区", "电子信息", ["通信设备", "芯片"], ["高新企业", "专精特新", "规模以上"], 1985, 70000, "80 万㎡", null,
    "中兴通讯是全球领先的综合通信信息解决方案提供商，为运营商、政企客户与消费者提供创新的端到端产品与服务，业务覆盖无线、有线、核心网、服务器与芯片。", "https://www.zte.com.cn", false, false],
  ["比亚迪股份有限公司", "BYD", "#d7000f", "guangdong", "深圳市", "坪山区", "新能源", ["新能源汽车", "电池"], ["高新企业", "专精特新", "规模以上"], 1995, 900000, null, null,
    "比亚迪业务横跨汽车、轨道交通、新能源和电子四大产业，掌握电池、电机、电控及芯片等新能源汽车全产业链核心技术，是全球新能源汽车产业的领跑者。", "https://www.bydglobal.com", false, false],
  ["深圳市大疆创新科技有限公司", "DJI", "#1f2328", "guangdong", "深圳市", "南山区", "智能制造", ["无人机", "影像系统"], ["高新企业", "龙头企业"], 2006, 14000, null, null,
    "大疆创新是全球领先的无人飞行器控制系统及无人机解决方案研发和生产商，产品广泛应用于航拍、农业植保、测绘、巡检与应急救援等领域。", "https://www.dji.com", false, false],
  ["深圳迈瑞生物医疗电子股份有限公司", "mindray", "#c8102e", "guangdong", "深圳市", "南山区", "生物医药", ["医疗器械", "监护设备", "体外诊断"], ["高新企业", "龙头企业", "规模以上"], 1991, 18000, null, null,
    "迈瑞医疗是全球领先的医疗器械及解决方案供应商，主要产品覆盖生命信息与支持、体外诊断、医学影像三大领域。", "https://www.mindray.com", false, false],
  ["广州汽车集团股份有限公司", "GAC", "#1d3c78", "guangdong", "广州市", "番禺区", "汽车制造", ["整车制造", "新能源汽车"], ["龙头企业", "规模以上"], 1997, 90000, null, null,
    "广汽集团是国内领先的大型汽车企业集团，业务涵盖整车研发与制造、零部件、商贸与服务、汽车金融等，旗下拥有自主品牌与多个合资品牌。", "https://www.gac.com.cn", false, false],
  ["美的集团股份有限公司", "Midea", "#0092d8", "guangdong", "佛山市", "顺德区", "消费品", ["家电", "暖通空调", "机器人"], ["高新企业", "龙头企业", "规模以上"], 1968, 190000, null, null,
    "美的集团是一家覆盖智能家居、新能源、工业技术、楼宇科技、机器人与自动化的全球化科技集团，产品及服务遍布全球 200 多个国家和地区。", "https://www.midea.com", false, false],
  ["OPPO广东移动通信有限公司", "OPPO", "#1a8c4e", "guangdong", "东莞市", "长安镇", "电子信息", ["智能手机", "智能终端"], ["高新企业", "规模以上"], 2004, 40000, null, null,
    "OPPO 是全球领先的智能终端制造商和移动互联网服务提供商，专注于智能手机、智能穿戴与 IoT 设备的研发和制造。", "https://www.oppo.com", false, false],

  ["江苏恒瑞医药股份有限公司", "HENGRUI", "#0055a5", "jiangsu", "连云港市", null, "生物医药", ["创新药", "抗肿瘤药"], ["高新企业", "龙头企业", "规模以上"], 1970, 20000, null, null,
    "恒瑞医药是一家从事创新和高品质药品研制及推广的医药企业，在抗肿瘤、手术麻醉、自身免疫、代谢性疾病等领域形成了丰富的产品管线。", "https://www.hengrui.com", false, true],
  ["徐州工程机械集团有限公司", "XCMG", "#e6a100", "jiangsu", "徐州市", null, "装备制造", ["工程机械", "起重机械"], ["龙头企业", "规模以上"], 1989, 30000, null, null,
    "徐工集团是中国工程机械行业规模最大、产品品种与系列最齐全的企业之一，产品涵盖起重机械、铲运机械、压实机械、路面机械等。", "https://www.xcmg.com", false, false],
  ["天合光能股份有限公司", "Trina Solar", "#d0021b", "jiangsu", "常州市", null, "新能源", ["光伏组件", "储能系统"], ["高新企业", "龙头企业"], 1997, 30000, null, null,
    "天合光能是全球领先的光伏智慧能源整体解决方案提供商，业务包括光伏产品、光伏系统、储能与智慧能源。", "https://www.trinasolar.com", false, false],
  ["江苏亨通光电股份有限公司", "HENGTONG", "#0060a9", "jiangsu", "苏州市", "吴江区", "电子信息", ["光纤光缆", "海洋通信"], ["高新企业", "专精特新"], 1993, 17000, null, null,
    "亨通光电专注于通信网络和能源互联两大领域，提供光纤光缆、海洋通信、电力电缆及系统集成等产品与服务。", "https://www.htgd.com.cn", false, false],
  ["国电南瑞科技股份有限公司", "NARI", "#00796b", "jiangsu", "南京市", "江宁区", "智能制造", ["电网自动化", "工控系统"], ["高新企业", "规模以上"], 2001, 10000, null, null,
    "国电南瑞是能源电力及工业控制领域的 IT 企业和电网自动化产品供应商，为电网、发电、轨道交通等行业提供系统解决方案。", "https://www.naritech.cn", false, false],

  ["阿里巴巴（中国）有限公司", "Alibaba", "#ff6a00", "zhejiang", "杭州市", "余杭区", "互联网", ["电子商务", "云计算"], ["高新企业", "龙头企业"], 1999, 200000, null, null,
    "阿里巴巴集团业务涵盖电子商务、云计算、数字媒体与本地生活服务，致力于让天下没有难做的生意。", "https://www.alibabagroup.com", false, true],
  ["杭州海康威视数字技术股份有限公司", "HIKVISION", "#e60012", "zhejiang", "杭州市", "滨江区", "电子信息", ["安防设备", "智能物联"], ["高新企业", "龙头企业", "规模以上"], 2001, 58000, null, null,
    "海康威视是以视频为核心的智能物联网解决方案和大数据服务提供商，业务聚焦智能物联、智慧城市与数字化转型。", "https://www.hikvision.com", false, false],
  ["浙江吉利控股集团有限公司", "GEELY", "#1f4e9a", "zhejiang", "杭州市", "滨江区", "汽车制造", ["整车制造", "新能源汽车"], ["龙头企业", "规模以上"], 1986, 120000, null, null,
    "吉利控股集团是全球化的汽车集团，业务涵盖乘用车、商用车、出行服务、数字科技与金融服务等。", "https://www.geely.com", false, false],
  ["舜宇光学科技（集团）有限公司", "SUNNY", "#0a4ea2", "zhejiang", "宁波市", "余姚市", "电子信息", ["光学镜头", "摄像模组"], ["高新企业", "专精特新"], 1984, 30000, null, null,
    "舜宇光学是全球领先的综合光学零件及产品制造商，产品广泛应用于手机、车载、安防与 VR/AR 等领域。", "https://www.sunnyoptical.com", false, false],

  ["海尔集团公司", "Haier", "#005aab", "shandong", "青岛市", "崂山区", "消费品", ["家电", "智慧家庭", "工业互联网"], ["高新企业", "龙头企业", "规模以上"], 1984, 120000, null, null,
    "海尔集团是全球领先的美好生活和数字化转型解决方案服务商，旗下拥有智慧家庭、工业互联网与大健康等产业板块。", "https://www.haier.com", false, true],
  ["潍柴控股集团有限公司", "WEICHAI", "#004ea2", "shandong", "潍坊市", null, "装备制造", ["发动机", "动力总成"], ["龙头企业", "规模以上"], 1946, 90000, null, null,
    "潍柴是国内综合实力领先的汽车及装备制造集团，业务覆盖动力系统、商用车、农业装备、智能物流等板块。", "https://www.weichai.com", false, false],
  ["万华化学集团股份有限公司", "WANHUA", "#00539b", "shandong", "烟台市", null, "石油化工", ["聚氨酯", "化工新材料"], ["高新企业", "龙头企业", "规模以上"], 1998, 30000, null, null,
    "万华化学是全球化运营的化工新材料公司，业务涵盖聚氨酯、石化、精细化学品与新材料四大产业集群。", "https://www.whchem.com", false, false],

  ["宁德时代新能源科技股份有限公司", "CATL", "#1c3e94", "fujian", "宁德市", null, "新能源", ["动力电池系统", "储能系统"], ["高新企业", "龙头企业", "专精特新"], 2011, 110000, null, null,
    "宁德时代是全球领先的新能源创新科技公司，专注于动力电池及储能电池的研发、生产和销售，致力于为全球新能源应用提供一流解决方案。", "https://www.catl.com", true, true],
  ["厦门钨业股份有限公司", "CXTC", "#004b87", "fujian", "厦门市", null, "有色金属", ["钨钼制品", "稀土材料", "电池材料"], ["高新企业", "规模以上"], 1997, 18000, null, null,
    "厦门钨业业务涵盖钨钼、稀土、能源新材料三大板块，是全球领先的钨冶炼及深加工企业。", "https://www.cxtc.com", false, false],

  ["阳光电源股份有限公司", "SUNGROW", "#f28a00", "anhui", "合肥市", null, "新能源", ["光伏逆变器", "储能系统"], ["高新企业"], 1997, 16000, null, null,
    "阳光电源是一家专注于太阳能、风能、储能、氢能、电动汽车等新能源电源设备的研发、生产、销售和服务的国家重点高新技术企业。", "https://www.sungrowpower.com", false, true],
  ["科大讯飞股份有限公司", "iFLYTEK", "#1d4fb5", "anhui", "合肥市", "高新区", "电子信息", ["人工智能", "智能语音"], ["高新企业", "龙头企业"], 1999, 18000, null, null,
    "科大讯飞是亚太地区知名的智能语音和人工智能上市企业，产品覆盖教育、医疗、汽车、智慧城市与消费者业务。", "https://www.iflytek.com", false, false],
  ["奇瑞汽车股份有限公司", "CHERY", "#9c1c24", "anhui", "芜湖市", null, "汽车制造", ["整车制造", "新能源汽车", "汽车出口"], ["龙头企业", "规模以上"], 1997, 50000, null, null,
    "奇瑞汽车是国内领先的自主品牌汽车企业，产品覆盖乘用车、新能源汽车，并持续位居中国品牌乘用车出口前列。", "https://www.chery.cn", false, false],

  ["通威股份有限公司", "TONGWEI", "#0061b0", "sichuan", "成都市", "高新区", "新能源", ["高纯晶硅", "光伏电池"], ["高新企业", "龙头企业", "规模以上"], 1995, 55000, null, null,
    "通威股份是以绿色农业、绿色能源为主业的大型民营科技型上市公司，高纯晶硅与太阳能电池产能位居行业前列。", "https://www.tongwei.com.cn", false, true],
  ["中国东方电气集团有限公司", "DEC", "#d61518", "sichuan", "成都市", null, "装备制造", ["发电设备", "风电", "氢能"], ["龙头企业", "规模以上"], 1984, 17000, null, null,
    "东方电气是全球最大的能源装备制造企业集团之一，产品涵盖水电、火电、核电、风电、气电与太阳能发电设备。", "https://www.dongfang.com", false, false],

  ["东风汽车集团有限公司", "DONGFENG", "#0c55a5", "hubei", "武汉市", "经开区", "汽车制造", ["整车制造", "商用车", "新能源汽车"], ["龙头企业", "规模以上"], 1969, 130000, null, null,
    "东风公司是中央直管的特大型汽车企业，业务覆盖全系列商用车、乘用车、新能源汽车、关键汽车总成和零部件。", "https://www.dfmc.com.cn", false, true],
  ["烽火通信科技股份有限公司", "FiberHome", "#d7000f", "hubei", "武汉市", "东湖高新区", "电子信息", ["光通信", "光纤光缆"], ["高新企业", "专精特新"], 1999, 16000, null, null,
    "烽火通信是国际知名的信息通信网络产品与解决方案提供商，业务覆盖光网络、宽带接入、光纤光缆与数据网络产品。", "https://www.fiberhome.com", false, false],

  ["京东方科技集团股份有限公司", "BOE", "#0071bc", "beijing", "朝阳区", null, "电子信息", ["显示面板", "物联网"], ["高新企业", "龙头企业", "规模以上"], 1993, 80000, null, null,
    "京东方是全球领先的物联网创新企业，核心业务包括显示器件、物联网创新与传感器件，显示屏出货量位居全球前列。", "https://www.boe.com", true, true],
  ["小米科技有限责任公司", "xiaomi", "#ff6900", "beijing", "海淀区", null, "电子信息", ["智能手机", "智能汽车", "IoT"], ["高新企业", "龙头企业"], 2010, 40000, null, null,
    "小米是一家以智能手机、智能硬件和 IoT 平台为核心的消费电子及智能制造公司，并进军智能电动汽车领域。", "https://www.mi.com", false, false],

  ["上海汽车集团股份有限公司", "SAIC", "#1d3f8f", "shanghai", "嘉定区", null, "汽车制造", ["整车制造", "汽车零部件"], ["龙头企业", "规模以上"], 1955, 200000, null, null,
    "上汽集团是国内规模领先的汽车上市公司，业务涵盖整车、零部件、移动出行、汽车金融与国际经营。", "https://www.saicmotor.com", false, true],
  ["中芯国际集成电路制造有限公司", "SMIC", "#0060ae", "shanghai", "浦东新区", null, "电子信息", ["晶圆代工", "芯片制造"], ["高新企业", "龙头企业"], 2000, 20000, null, null,
    "中芯国际是世界领先的集成电路晶圆代工企业之一，提供多种技术节点的晶圆代工与技术服务。", "https://www.smics.com", false, false],
  ["上海联影医疗科技股份有限公司", "UNITED IMAGING", "#6d2c91", "shanghai", "嘉定区", null, "生物医药", ["医学影像设备", "放疗设备"], ["高新企业", "专精特新"], 2011, 8000, null, null,
    "联影医疗致力于为全球客户提供高性能医学影像、放疗产品及医疗数字化、智能化解决方案。", "https://www.united-imaging.com", false, false],

  ["重庆长安汽车股份有限公司", "CHANGAN", "#0045a0", "chongqing", "江北区", null, "汽车制造", ["整车制造", "新能源汽车"], ["龙头企业", "规模以上"], 1996, 40000, null, null,
    "长安汽车是中国汽车四大集团阵营企业之一，拥有乘用车、新能源汽车与智能网联汽车全产业链研发制造能力。", "https://www.changan.com.cn", false, true],
  ["宇通客车股份有限公司", "YUTONG", "#d7000f", "henan", "郑州市", null, "汽车制造", ["客车", "新能源客车"], ["高新企业", "龙头企业"], 1993, 18000, null, null,
    "宇通客车是一家集客车产品研发、制造与销售为一体的大型现代化制造企业，新能源客车技术处于行业领先水平。", "https://www.yutong.com", false, true],
  ["三一重工股份有限公司", "SANY", "#e60012", "hunan", "长沙市", null, "装备制造", ["工程机械", "混凝土机械"], ["高新企业", "龙头企业", "规模以上"], 1994, 25000, null, null,
    "三一重工主要从事工程机械的研发、制造、销售和服务，产品包括混凝土机械、挖掘机械、起重机械、桩工机械等。", "https://www.sanygroup.com", false, true],
  ["隆基绿能科技股份有限公司", "LONGi", "#c00000", "shaanxi", "西安市", null, "新能源", ["单晶硅片", "光伏组件", "氢能"], ["高新企业", "龙头企业"], 2000, 60000, null, null,
    "隆基绿能是全球领先的太阳能科技公司，专注于单晶硅棒与硅片、电池与组件、光伏电站与绿氢装备。", "https://www.longi.com", false, true],
  ["金川集团股份有限公司", "JNMC", "#b8860b", "gansu", "金昌市", null, "有色金属", ["镍钴", "铂族金属"], ["龙头企业", "规模以上"], 1959, 30000, null, null,
    "金川集团是以采矿、选矿、冶炼、化工为主的大型有色冶金和化工联合企业，镍钴产量位居国内前列。", "https://www.jnmc.com", false, true],
  ["广西柳工机械股份有限公司", "LiuGong", "#e6a100", "guangxi", "柳州市", null, "装备制造", ["装载机", "挖掘机"], ["高新企业", "龙头企业"], 1958, 18000, null, null,
    "柳工是中国工程机械行业的先行者，产品线覆盖装载机、挖掘机、起重机、路面机械等多个品类。", "https://www.liugong.com", false, true],
  ["内蒙古伊利实业集团股份有限公司", "yili", "#0055a5", "neimenggu", "呼和浩特市", null, "消费品", ["乳制品", "健康饮品"], ["龙头企业", "规模以上"], 1993, 68000, null, null,
    "伊利集团是全球乳业领先企业，产品涵盖液态奶、奶粉、酸奶、冷饮及健康饮品。", "https://www.yili.com", false, true],
  ["贵州茅台酒股份有限公司", "MOUTAI", "#c8102e", "guizhou", "遵义市", "仁怀市", "消费品", ["白酒"], ["龙头企业", "规模以上"], 1999, 30000, null, null,
    "贵州茅台主要从事茅台酒及系列酒的生产与销售，是中国白酒行业的代表性企业。", "https://www.moutaichina.com", false, true],
];

function certsFor(tags: string[], i: number): CompanyCert[] {
  const list: CompanyCert[] = [{ name: "营业执照", kind: "license" }];
  if (tags.includes("高新企业")) list.push({ name: "高新技术企业证书", kind: "hightech" });
  list.push({ name: "ISO9001 证书", kind: "iso" });
  if (i % 2 === 0 || tags.includes("专精特新")) list.push({ name: "专利证书", kind: "patent" });
  return list;
}

const CONTACTS = ["张经理", "李经理", "王经理", "刘经理", "陈经理", "杨经理", "赵经理", "周经理"];

export async function seedIndustryIfEmpty(db: DB): Promise<boolean> {
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(s.indProvinces);
  if ((rows[0]?.n ?? 0) > 0) return false;
  await seedIndustry(db);
  return true;
}

export async function seedIndustry(db: DB) {
  const provinceIds = new Map<string, number>();
  const cityIds = new Map<string, number>();

  for (const [pi, p] of PROVINCES.entries()) {
    const [prov] = await db
      .insert(s.indProvinces)
      .values({
        code: p.code,
        name: p.name,
        abbr: p.abbr,
        letter: p.letter,
        slogan: p.slogan,
        leadIndustry: p.industries[0],
        industries: p.industries,
        parkCount: p.parks,
        companyStat: p.stat,
        govUrl: p.gov ?? null,
        hot: !!p.hot,
        hue: p.hue,
        sort: p.hot ? ["guangdong", "jiangsu", "zhejiang", "shandong", "sichuan", "hubei"].indexOf(p.code) + 1 : 100 + pi,
      })
      .returning();
    provinceIds.set(p.code, prov.id);
    const cities = await db
      .insert(s.indCities)
      .values(
        p.cities.map(([name, tags, lead, feature, scale, parks, products, core], ci) => {
          const chain = CHAINS[lead] ?? CHAINS["电子信息"];
          return {
            provinceId: prov.id,
            name,
            industries: tags,
            leadIndustry: lead,
            featureIndustry: feature,
            chainPosition: chain.position,
            scale,
            parkCount: parks,
            keyProducts: products,
            chain: { up: chain.up, mid: chain.mid, down: chain.down },
            coreStat: core,
            hue: (p.hue + ci * 28) % 360,
            sort: ci + 1,
          };
        }),
      )
      .returning();
    for (const c of cities) cityIds.set(`${p.code}/${c.name}`, c.id);
  }

  await db.insert(s.indCompanies).values(
    COMPANIES.map(([name, logoText, logoColor, prov, city, district, industry, products, tags, founded, employees, plant, capacity, intro, website, recommended, leader], i) => ({
      name,
      logoText,
      logoColor,
      provinceId: provinceIds.get(prov)!,
      cityId: cityIds.get(`${prov}/${city}`) ?? null,
      district,
      industry,
      products,
      tags,
      foundedYear: founded,
      employees,
      plantArea: plant,
      capacity,
      intro,
      certificates: certsFor(tags, i),
      contactName: CONTACTS[i % CONTACTS.length],
      contactPhone: `1380000${String(1001 + i)}`,
      website,
      recommended,
      provinceLeader: leader,
      views: 5000 - i * 90,
      sort: i + 1,
    })),
  );

  // 演示用户的收藏 / 浏览 / 对接记录
  const [demo] = await db.select().from(s.users).where(eq(s.users.phone, "13900005678"));
  if (!demo) return;
  const cos = await db.select({ id: s.indCompanies.id, name: s.indCompanies.name }).from(s.indCompanies);
  const byName = (n: string) => cos.find((c) => c.name.startsWith(n))!.id;
  const now = Date.now();
  const ago = (h: number) => new Date(now - h * 3600000);
  const favCos = [byName("华为"), byName("宁德时代"), byName("比亚迪")];
  const favCities = [cityIds.get("guangdong/深圳市")!, cityIds.get("jiangsu/苏州市")!];
  await db.insert(s.indFavorites).values([
    ...favCos.map((id, i) => ({ userId: demo.id, targetType: "company", targetId: id, createdAt: ago(20 + i * 30) })),
    ...favCities.map((id, i) => ({ userId: demo.id, targetType: "city", targetId: id, createdAt: ago(26 + i * 40) })),
  ]);
  await db.insert(s.indViews).values([
    { userId: demo.id, targetType: "company", targetId: byName("华为"), viewedAt: ago(2) },
    { userId: demo.id, targetType: "city", targetId: cityIds.get("guangdong/深圳市")!, viewedAt: ago(3) },
    { userId: demo.id, targetType: "company", targetId: byName("阳光电源"), viewedAt: ago(28) },
    { userId: demo.id, targetType: "company", targetId: byName("杭州海康威视"), viewedAt: ago(50) },
  ]);
  await db.insert(s.indDemands).values({
    no: "DJ20260901000001",
    userId: demo.id,
    kind: "buy",
    description: "采购工业级 5G 通信模组约 2000 片，用于智慧工厂设备联网改造，要求支持 SA/NSA 双模。",
    provinceId: provinceIds.get("guangdong"),
    cityId: cityIds.get("guangdong/深圳市"),
    region: "广东省 / 深圳市",
    companyId: byName("华为"),
    companyName: "华为技术有限公司",
    contactName: demo.realName || demo.nickname,
    contactPhone: demo.phone,
    status: "contacted",
    adminNote: "已推荐 3 家模组供应商，平台对接专员已电话回访。",
    handledAt: ago(40),
    createdAt: ago(72),
  });
}
