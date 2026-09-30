import { route, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { getTicketByCode, ticketQr } from "@/server/services/tickets";
import { ApiError } from "@/server/errors";

/** Fresh signed QR (valid 5 minutes) — only for the ticket owner and only while unused */
export const GET = route(async (req, ctx) => {
  const user = await requireUser();
  const d = await getTicketByCode((await ctx.params).code, user.id);
  if (!d) throw new ApiError(404, "电子票不存在");
  if (d.ticket.status !== "unused") throw new ApiError(400, "该电子票当前不可用");
  // format=png → data URL image (mini program <Image> cannot render inline SVG markup)
  return ticketQr(d.ticket.code, query(req).str("format") === "png" ? "png" : "svg");
});
