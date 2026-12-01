import { Sprout } from "lucide-react";

export function Brand() {
  return (
    <div className="flex items-center gap-2 font-semibold text-primary">
      <span className="grid size-9 place-items-center rounded-lg bg-primary text-accent">
        <Sprout className="size-5" />
      </span>
      <span className="text-xl tracking-tight">Hortanet</span>
    </div>
  );
}
