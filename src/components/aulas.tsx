import { useEffect, useState } from "react";
import { PlayCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { groupVideos, videoEmbed, videoOrientation, type TutorialVideo, type VideoOrientation } from "@/lib/videos";

export function VideoPlayer({ url, title, orientation = "horizontal" }: { url: string; title: string; orientation?: VideoOrientation }) {
  const e = videoEmbed(url);
  if (!e) return <p className="text-sm text-destructive">Link de vídeo inválido.</p>;
  const box = videoOrientation(orientation) === "vertical"
    ? "mx-auto aspect-[9/16] h-[70dvh] max-h-[640px] max-w-full overflow-hidden rounded-xl bg-black"
    : "aspect-video w-full overflow-hidden rounded-xl bg-black";
  return (
    <div className={box}>
      {e.kind === "file"
        ? <video src={e.src} controls className="size-full" />
        : <iframe src={e.src} title={title} className="size-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />}
    </div>
  );
}

export function Aulas({ standalone = false }: { standalone?: boolean }) {
  const [list, setList] = useState<TutorialVideo[] | null>(null);
  const [open, setOpen] = useState<TutorialVideo | null>(null);
  useEffect(() => {
    supabase.from("tutorial_videos").select("*").eq("active", true).then(({ data }) => setList((data ?? []) as TutorialVideo[]));
  }, []);

  return (
    <section id="aulas" className={standalone ? "space-y-4" : "rounded-2xl border bg-card p-4"}>
      {!standalone && <h2 className="flex items-center gap-2 text-lg font-bold"><PlayCircle className="size-5 text-primary" /> Vídeos de Treinamento</h2>}
      {!standalone && <p className="mb-3 text-sm text-muted-foreground">Aulas curtas mostrando cada parte do sistema.</p>}
      {list === null && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {list?.length === 0 && <p className="text-sm text-muted-foreground">Os vídeos estão sendo preparados. Em breve aparecem aqui.</p>}
      {list && groupVideos(list).map(([cat, vids]) => (
        <div key={cat} className="mt-3">
          <h3 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">{cat}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {vids.map((v) => {
              const thumb = videoEmbed(v.url)?.thumb;
              return (
                <button key={v.id} type="button" onClick={() => setOpen(v)} className="overflow-hidden rounded-xl border bg-background text-left transition hover:border-primary">
                  <div className="relative flex aspect-video items-center justify-center bg-primary/10">
                    {thumb && <img src={thumb} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
                    <PlayCircle className="relative size-12 text-primary drop-shadow" />
                    {v.duration && <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 text-xs text-white">{v.duration}</span>}
                  </div>
                  <div className="p-3">
                    <p className="font-semibold">{v.title}</p>
                    {v.description && <p className="line-clamp-2 text-sm text-muted-foreground">{v.description}</p>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className={videoOrientation(open?.orientation) === "vertical" ? "max-w-md" : "max-w-3xl"}>
          <DialogHeader><DialogTitle>{open?.title}</DialogTitle></DialogHeader>
          {open && <VideoPlayer url={open.url} title={open.title} orientation={videoOrientation(open.orientation)} />}
          {open?.description && <p className="text-sm text-muted-foreground">{open.description}</p>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
