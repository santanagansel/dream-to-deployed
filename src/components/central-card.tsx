import { CalendarClock, ExternalLink, MapPin, Star } from "lucide-react";
import { categoryLabel, daysLeft, deadlineDate, deadlineLabel, isExpired, placeLabel, type CentralCardItem } from "@/lib/central";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** Cartão de uma informação da Central, igual na página pública e na prévia do painel. */
export function CentralCard({ item, now }: { item: CentralCardItem; now: Date }) {
  const urgent = !!item.deadline && (isExpired(item.deadline, now) || daysLeft(item.deadline, now) <= 7);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{categoryLabel(item.category)}</Badge>
        {item.featured && <Badge variant="outline" className="gap-1 border-highlight/50 text-highlight"><Star className="size-3" />Destaque</Badge>}
      </div>
      <h3 className="mt-3 break-words text-lg font-semibold leading-snug text-heading">{item.title}</h3>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" />{placeLabel(item)}</p>
      {item.deadline && (
        <p className={`mt-1 flex items-center gap-2 text-sm font-medium ${urgent ? "text-highlight" : "text-foreground"}`}>
          <CalendarClock className="size-4 shrink-0" />Prazo: {deadlineDate(item.deadline)} · {deadlineLabel(item.deadline, now)}
        </p>
      )}
      <p className="mt-3 break-words text-sm leading-relaxed text-foreground">{item.summary}</p>
      <div className="mt-auto pt-4">
        <p className="break-words text-xs text-muted-foreground">Fonte: {item.source_name}</p>
        <Button asChild variant="outline" className="mt-2 w-full sm:w-auto">
          <a href={item.source_url} target="_blank" rel="noopener noreferrer"><ExternalLink />Ver na fonte oficial</a>
        </Button>
      </div>
    </article>
  );
}
