/** Mobile shell: the H5 site is laid out exactly like the future WeChat mini program (≤480px column). */
export default function H5Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#ecebef] sm:bg-[radial-gradient(circle_at_20%_10%,#ffe1ea_0,#ecebef_45%)]">
      <div className="relative mx-auto min-h-dvh w-full max-w-[480px] bg-page sm:shadow-[0_0_40px_rgba(0,0,0,0.08)]">{children}</div>
    </div>
  );
}
