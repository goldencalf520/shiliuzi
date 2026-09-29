import { route, query } from "@/server/api";
import { listEvents, type EventFilter } from "@/server/services/events";

export const GET = route(async (req) => {
  const q = query(req);
  return listEvents({
    q: q.str("q"),
    city: q.str("city"),
    sport: q.str("sport"),
    mode: q.str("mode") as EventFilter["mode"],
    phase: q.str("phase") as EventFilter["phase"],
    price: q.str("price") as EventFilter["price"],
    age: q.str("age") as EventFilter["age"],
    time: q.str("time") as EventFilter["time"],
    featured: q.str("featured") === "1",
    sort: q.str("sort") as EventFilter["sort"],
    limit: q.num("limit"),
  });
});
