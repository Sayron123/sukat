import Image from "next/image";

const MIN_HEIGHT = 28;

export function SukatLogo({ height = 32, className = "" }: { height?: number; className?: string }) {
  const h = Math.max(height, MIN_HEIGHT);
  const w = Math.round((h * 104) / 96);

  return (
    <span className={`inline-flex shrink-0 items-center gap-2 ${className}`} style={{ height: h }}>
      <Image src="/mascot/sukat-icon.svg" alt="" width={w} height={h} fetchPriority="high" />
      <span className="font-brand font-extrabold tracking-tight text-text" style={{ fontSize: Math.round(h * 0.75) }}>
        Sukat
      </span>
    </span>
  );
}
