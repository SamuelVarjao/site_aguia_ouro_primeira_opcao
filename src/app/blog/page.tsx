import type { Metadata } from "next";
import CabecalhoBlog from "@/components/blog/CabecalhoBlog";
import Listagem from "@/components/blog/Listagem";
import {
  CAMINHO_BLOG,
  DESCRICAO_BLOG,
  TITULO_BLOG,
  caminhoDaListagem,
  canonical,
  fatiaDaPagina,
  todosOsPosts,
  totalDePaginas,
} from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: TITULO_BLOG,
  description: DESCRICAO_BLOG,
  alternates: {
    canonical: canonical(CAMINHO_BLOG),
    types: { "application/rss+xml": `${SITE_URL}/blog/feed.xml` },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: canonical(CAMINHO_BLOG),
    title: TITULO_BLOG,
    description: DESCRICAO_BLOG,
  },
};

export default function BlogPage() {
  const posts = todosOsPosts();

  return (
    <main>
      <CabecalhoBlog
        trilha={[{ nome: "Início", caminho: "/" }, { nome: "Blog" }]}
        eyebrow="Blog"
        titulo="Saúde explicada por quem manipula."
        lead="O que a equipe da farmácia aprende no balcão e no laboratório, escrito para quem quer entender a própria fórmula."
        drawing="blog"
        drawingAlt="Desenho de uma página de blog com um lápis ao lado"
      />

      <Listagem
        posts={fatiaDaPagina(posts, 1)}
        pagina={1}
        totalDePaginas={totalDePaginas(posts.length)}
        caminho={caminhoDaListagem}
      />
    </main>
  );
}
