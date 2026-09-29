"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Sheet } from "./client";
import { AddressForm } from "./me-client";

export function AddressEditor({ initial, label, block, next }: { initial?: Parameters<typeof AddressForm>[0]["initial"]; label: string; block?: boolean; next?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button variant={block ? "primary" : "outline"} size={block ? "lg" : "sm"} className={block ? "w-full" : ""} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={initial ? "编辑地址" : "新增地址"}>
        <AddressForm
          initial={initial}
          onDone={() => {
            setOpen(false);
            if (next) router.push(next);
          }}
        />
      </Sheet>
    </>
  );
}
