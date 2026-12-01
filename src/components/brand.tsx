import { Sprout } from "lucide-react";

export function BrandMark({ className = "size-20" }: { className?: string }) {
  return (
    <span className={`grid place-items-center rounded-2xl bg-secondary text-primary ${className}`}>
      <Sprout className="size-1/2" />
    </span>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-2 font-bold text-heading">
      <BrandMark className="size-9" />
      <span className="text-xl tracking-tight">HortaNet</span>
    </div>
  );
}
