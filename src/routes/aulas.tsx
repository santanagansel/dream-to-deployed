import { createFileRoute } from "@tanstack/react-router";
import { PlayCircle, Settings } from "lucide-react";
import { ProtectedPage } from "@/components/protected-page";
import { Aulas } from "@/components/aulas";
import { VideosAdmin } from "@/components/videos-admin";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/aulas")({
  head: () => ({ meta: [
    { title: "Vídeos de Treinamento — HortaNet" },
    { name: "description", content: "Aulas por módulo para os usuários do HortaNet." },
    { property: "og:title", content: "Vídeos de Treinamento — HortaNet" },
    { property: "og:description", content: "Aulas por módulo para os usuários do HortaNet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AulasPage,
});

function AulasPage() {
  const { isMaster } = useAuth();
  return (
    <ProtectedPage>{() => (
      <div className="space-y-4">
        <h1 className="flex items-start gap-2 text-2xl font-bold text-primary">
          <PlayCircle className="mt-1 size-6 shrink-0" /> Vídeos de Treinamento
        </h1>
        {isMaster ? (
          <Tabs defaultValue="assistir">
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 sm:w-auto">
              <TabsTrigger value="assistir" className="gap-2"><PlayCircle className="size-4" /> Assistir aulas</TabsTrigger>
              <TabsTrigger value="gerenciar" className="gap-2"><Settings className="size-4" /> Gerenciar vídeos</TabsTrigger>
            </TabsList>
            <TabsContent value="assistir"><Aulas standalone /></TabsContent>
            <TabsContent value="gerenciar"><VideosAdmin /></TabsContent>
          </Tabs>
        ) : <Aulas standalone />}
      </div>
    )}</ProtectedPage>
  );
}