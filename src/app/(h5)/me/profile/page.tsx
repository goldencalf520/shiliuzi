import { pageUser } from "@/server/auth";
import { NavBar } from "@/components/client";
import { ProfileForm } from "@/components/profile-form";

export const metadata = { title: "个人资料" };

export default async function ProfilePage() {
  const user = await pageUser("/me/profile");
  return (
    <div className="pb-8">
      <NavBar title="个人资料" />
      <div className="px-3 pt-2">
        <ProfileForm initial={{ nickname: user.nickname, city: user.city ?? "广州市", bio: user.bio ?? "", avatar: user.avatar ?? "" }} />
      </div>
    </div>
  );
}
