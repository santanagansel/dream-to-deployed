export function BrandLogo({ className = "h-40" }: { className?: string }) {
  return <img src="/logo.png" alt="HortaNet — Do plantio à entrega, tudo sob controle" className={`w-auto ${className}`} />;
}

export function BrandMark({ className = "size-9" }: { className?: string }) {
  return <img src="/mark.png" alt="" aria-hidden="true" className={`rounded-lg object-contain ${className}`} />;
}

export function Brand() {
  return (
    <div className="flex items-center gap-2 font-bold text-heading">
      <BrandMark />
      <span className="text-xl tracking-tight">HortaNet</span>
    </div>
  );
}
