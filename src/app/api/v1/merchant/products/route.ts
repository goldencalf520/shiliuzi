import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { merchantProducts, saveProduct } from "@/server/services/merchant";

const ProductSchema = z.object({
  title: z.string(),
  subtitle: z.string().max(40).optional(),
  images: z.array(z.string()).max(9),
  category: z.enum(["ethnic", "farm", "culture", "toys", "jersey", "food"]),
  tags: z.array(z.string().max(10)).max(6).default([]),
  price: z.number().int(),
  originPrice: z.number().int().nullable().optional(),
  stubDiscount: z.number().int().min(0).default(0),
  specs: z.object({ sizes: z.array(z.string().max(10)).max(12), colors: z.array(z.string().max(10)).max(12) }),
  stock: z.number().int(),
  delivery: z.array(z.enum(["express", "pickup"])).min(1),
  detail: z.string().max(2000).optional(),
  status: z.enum(["on", "off"]),
});

export const GET = route(async () => merchantProducts((await requireOrg("merchant")).org.id));

export const POST = route(async (req) => {
  const { org } = await requireOrg("merchant");
  const p = await saveProduct(org.id, await readJson(req, ProductSchema));
  return { id: p.id };
});
