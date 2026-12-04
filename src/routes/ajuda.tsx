import { createFileRoute } from "@tanstack/react-router";
import { ProtectedPage } from "@/components/protected-page";
import { Ajuda } from "@/components/ajuda";

export const Route = createFileRoute("/ajuda")({
  head: () => ({ meta: [
    { title: "Ajuda & Manual — HortaNet" },
    { name: "description", content: "Manual completo de uso do HortaNet." },
    { property: "og:title", content: "Ajuda & Manual — HortaNet" },
    { property: "og:description", content: "Manual completo de uso do HortaNet." },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <ProtectedPage>{() => <Ajuda />}</ProtectedPage>,
});
