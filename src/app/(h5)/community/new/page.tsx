import { pageUser } from "@/server/auth";
import { hotTopics } from "@/server/services/community";
import { NavBar } from "@/components/client";
import { PostComposer } from "@/components/post-composer";

export const metadata = { title: "发布动态" };

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  await pageUser("/community/new");
  const topics = await hotTopics(8);
  return (
    <div className="pb-8">
      <NavBar title="发布" />
      <PostComposer initialKind={kind === "buddy" ? "buddy" : "post"} topics={topics.map((t) => t.name)} />
    </div>
  );
}
