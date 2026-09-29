import { pageUser } from "@/server/auth";
import { listCart } from "@/server/services/mall";
import { NavBar } from "@/components/client";
import { CartView } from "@/components/mall-client";
import { Empty, LinkButton } from "@/components/ui";

export const metadata = { title: "购物车" };

export default async function CartPage() {
  const user = await pageUser("/cart");
  const { rows, shops } = await listCart(user.id);
  return (
    <div>
      <NavBar title="购物车" />
      {rows.length === 0 ? (
        <Empty title="购物车空空如也" desc="去石榴籽商城挑选心仪好物吧" action={<LinkButton href="/mall" className="w-full">去逛逛</LinkButton>} />
      ) : (
        <CartView
          shops={shops}
          rows={rows.map(({ item, product }) => ({
            id: item.id,
            productId: product.id,
            title: product.title,
            image: product.images[0] ?? null,
            spec: item.spec,
            price: product.price,
            qty: item.qty,
            checked: item.checked,
            stock: product.stock,
            on: product.status === "on",
            shopId: product.orgId,
          }))}
        />
      )}
    </div>
  );
}
