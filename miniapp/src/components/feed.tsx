import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { go } from "@/lib/nav";
import { requireLogin } from "@/lib/session";
import { Avatar, Icon, Img } from "./ui";
import { compactNum } from "@shared/format";
import type { Author, Post } from "@/lib/types";

export interface FeedItem {
  post: Post;
  author: Author;
  liked: boolean;
}

export function FeedCard({ item }: { item: FeedItem }) {
  const { post: p, author } = item;
  const [liked, setLiked] = useState(item.liked);
  const [likes, setLikes] = useState(p.likes);
  return (
    <View className="mb-2 overflow-hidden rounded-2xl bg-white shadow-card">
      <View onClick={() => go(`/package-community/pages/detail/index?id=${p.id}`)}>
        {p.images[0] && (
          <View className="relative">
            <Img src={p.images[0]} className="h-[180px] w-full" />
            {p.isVideo ? (
              <Text className="absolute right-2 bottom-1.5 rounded-full bg-black/40 px-1.5 text-[11px] text-white">▶ {compactNum(p.views)}</Text>
            ) : (
              p.images.length > 1 && <Text className="absolute top-2 right-2 rounded-full bg-black/40 px-1.5 py-0.5 text-[10px] text-white">{p.images.length} 图</Text>
            )}
          </View>
        )}
        <View className="px-2.5 pt-2">
          <View className="line-clamp-2 text-[13px] leading-snug font-medium">{p.content}</View>
          {p.topics[0] && <Text className="mt-1 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-500">#{p.topics[0]}</Text>}
        </View>
      </View>
      <View className="flex items-center gap-1.5 px-2.5 pt-1.5 pb-2.5">
        <Avatar name={author.nickname} src={author.avatar} size={20} />
        <Text className="min-w-0 flex-1 truncate text-[11px] text-gray-500">{author.nickname}</Text>
        <View
          className="flex items-center gap-0.5 text-[11px] text-gray-500"
          onClick={async () => {
            if (!requireLogin("/pages/community/index")) return;
            const prev = liked;
            setLiked(!prev);
            setLikes((n) => n + (prev ? -1 : 1));
            try {
              const r = await api<{ liked: boolean; likes: number }>(`/posts/${p.id}/like`, { body: {} });
              setLiked(r.liked);
              setLikes(r.likes);
            } catch {
              setLiked(prev);
              setLikes(p.likes);
            }
          }}
        >
          <Icon name="heart" size={14} color={liked ? "#fc2a74" : "#6b7280"} />
          {likes}
        </View>
      </View>
    </View>
  );
}

/** Two-column masonry: distribute items to the shorter column */
export function Masonry({ items }: { items: FeedItem[] }) {
  const cols: [FeedItem[], FeedItem[]] = [[], []];
  const h = [0, 0];
  for (const it of items) {
    const w = (it.post.images[0] ? 3 : 1) + Math.min(2, it.post.content.length / 30);
    const i = h[0] <= h[1] ? 0 : 1;
    cols[i].push(it);
    h[i] += w;
  }
  return (
    <View className="flex gap-2">
      {cols.map((c, i) => (
        <View key={i} className="min-w-0 flex-1">
          {c.map((it) => (
            <FeedCard key={it.post.id} item={it} />
          ))}
        </View>
      ))}
    </View>
  );
}
