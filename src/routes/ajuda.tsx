import { createFileRoute } from "@tanstack/react-router";
import { ProtectedPage } from "@/components/protected-page";
import { Ajuda } from "@/components/ajuda";

export const Route = createFileRoute("/ajuda")({
  head: () => ({ meta: [
    { title: "Ajuda & Manual — HortaNet" },
    { name: "description", content: "Manual completo de uso do HortaNet." },
    { property: "og:title", content: "Ajuda & Manual — HortaNet" },
    { property: "og:description", content: "Manual completo de uso do HortaNet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <ProtectedPage>{() => <Ajuda />}</ProtectedPage>,
});
