/** Response shapes of /api/v1 used by the mini program (dates arrive as ISO strings). */
import type { EventPhase } from "@shared/constants";
import type { Agreement, EventGroup, ExtraField, RefundRule, ScheduleItem, Sponsor, VenueZone, AddressInfo, OrgLicense, BankInfo } from "@shared/types";

export interface EventCard {
  id: number;
  title: string;
  subtitle: string | null;
  cover: string | null;
  city: string | null;
  district: string | null;
  venue: string | null;
  startAt: string | null;
  endAt: string | null;
  regEndAt: string | null;
  sport: string;
  mode: string;
  tags: string[];
  featured: boolean;
  status: string;
  phase: EventPhase;
  minPrice: number | null;
  sold: number;
  stockLeft: number;
}

export interface EventRow {
  id: number;
  orgId: number;
  title: string;
  subtitle: string | null;
  cover: string | null;
  sport: string;
  mode: string;
  realnameMode: string;
  province: string | null;
  city: string | null;
  district: string | null;
  venue: string | null;
  address: string | null;
  lat: string | null;
  lng: string | null;
  startAt: string | null;
  endAt: string | null;
  regStartAt: string | null;
  regEndAt: string | null;
  status: string;
  rejectReason: string | null;
  notices: string[];
  intro: string | null;
  gallery: string[];
  disclaimer: string | null;
  forceReadSeconds: number;
  sponsors: Sponsor[];
  tags: string[];
  groups: EventGroup[];
  schedule: ScheduleItem[];
  zones: VenueZone[];
  agreement: Agreement | null;
  featured: boolean;
  views: number;
}

export interface TicketTypeRow {
  id: number;
  eventId: number;
  name: string;
  kind: string;
  mode: string;
  desc: string | null;
  price: number;
  quota: number;
  stock: number;
  sold: number;
  teamMin: number;
  teamMax: number;
  needQualification: boolean;
  qualificationReq: string | null;
  agreementEnabled: boolean;
  minAge: number | null;
  maxAge: number | null;
  gender: string;
  extraFields: ExtraField[];
  refundRule: RefundRule;
  settleTrigger: string;
  settleDays: number;
  saleStartAt: string | null;
  saleEndAt: string | null;
  sort: number;
  enabled: boolean;
}

export interface Product {
  id: number;
  orgId: number;
  title: string;
  subtitle: string | null;
  images: string[];
  category: string;
  tags: string[];
  price: number;
  originPrice: number | null;
  stubDiscount: number;
  specs: { sizes: string[]; colors: string[] };
  stock: number;
  sold: number;
  delivery: string[];
  detail: string | null;
  status: string;
  rating: number;
  reviews: number;
}

export interface EventDetail {
  event: EventRow;
  types: TicketTypeRow[];
  org: { id: number; name: string; verified: boolean; contactPhone: string; address: string | null } | null;
  products: Product[];
  favorited: boolean;
  phase: EventPhase;
  card: EventCard;
}

export interface Participant {
  id: number;
  name: string;
  idNoMasked: string;
  birthDate: string;
  gender: string;
  phone: string;
  relation: string;
  isDefault: boolean;
  verifyStatus: string;
  createdAt: string;
}

export interface Order {
  id: number;
  orderNo: string;
  userId: number;
  kind: "event" | "mall";
  orgId: number | null;
  eventId: number | null;
  ticketTypeId: number | null;
  identity: string | null;
  quantity: number;
  teamName: string | null;
  remark: string | null;
  amount: number;
  discount: number;
  pointsUsed: number;
  payAmount: number;
  status: string;
  auditStatus: string;
  auditReason: string | null;
  delivery: string | null;
  address: AddressInfo | null;
  trackingNo: string | null;
  payMethod: string | null;
  paidAt: string | null;
  expireAt: string | null;
  refundAmount: number | null;
  refundReason: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  title: string;
  image: string | null;
  spec: string | null;
  price: number;
  qty: number;
}

export interface Holder {
  id: number;
  orderId: number;
  participantId: number | null;
  name: string;
  idNoMasked: string | null;
  phone: string | null;
  gender: string | null;
  age: number | null;
  isCaptain: boolean;
}

export interface Ticket {
  id: number;
  code: string;
  kind: "event" | "pickup";
  orderId: number;
  userId: number;
  orgId: number;
  eventId: number | null;
  title: string;
  typeName: string;
  holderName: string;
  holderIdMasked: string | null;
  session: string | null;
  seat: string | null;
  validFrom: string | null;
  validUntil: string | null;
  status: string;
  usedAt: string | null;
  usedGate: string | null;
  createdAt: string;
}

export interface Org {
  id: number;
  ownerId: number;
  type: "merchant" | "organizer";
  kind: string;
  name: string;
  category: string | null;
  address: string | null;
  contactName: string;
  contactPhone: string;
  licenses: OrgLicense[];
  bank: BankInfo | null;
  partnerCode: string | null;
  verified: boolean;
  status: string;
  rejectReason: string | null;
  createdAt: string;
}

export interface OrderDetail {
  order: Order;
  items: OrderItem[];
  holders: Holder[];
  tickets: Ticket[];
  event: EventRow | null;
  ticketType: TicketTypeRow | null;
  org: Org | null;
}

export interface Coupon {
  id: number;
  title: string;
  scope: string;
  source: string;
  amount: number;
  minSpend: number;
  expireAt: string;
  state: "available" | "used" | "expired";
}

export interface Address {
  id: number;
  name: string;
  phone: string;
  region: string;
  detail: string;
  isDefault: boolean;
}

export interface Author {
  id: number;
  nickname: string;
  avatar: string | null;
  level: number;
  city: string | null;
}

export interface Post {
  id: number;
  userId: number;
  kind: "post" | "buddy";
  content: string;
  images: string[];
  isVideo: boolean;
  topics: string[];
  city: string | null;
  location: string | null;
  eventId: number | null;
  buddySport: string | null;
  buddyTime: string | null;
  buddyPeople: number | null;
  pinned: boolean;
  likes: number;
  comments: number;
  favorites: number;
  shares: number;
  views: number;
  createdAt: string;
}

export interface Message {
  id: number;
  category: string;
  title: string;
  content: string;
  link: string | null;
  pinned: boolean;
  readAt: string | null;
  createdAt: string;
}
