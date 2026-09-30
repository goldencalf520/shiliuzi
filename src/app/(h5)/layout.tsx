import { ShellFrame } from "@/components/client";

/** Mobile shell: the H5 site is laid out exactly like the WeChat mini program (≤480px column). */
export default function H5Layout({ children }: { children: React.ReactNode }) {
  return <ShellFrame>{children}</ShellFrame>;
}
