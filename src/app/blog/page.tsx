import type { Metadata } from "next";
import CabecalhoBlog from "@/components/blog/CabecalhoBlog";
import Listagem from "@/components/blog/Listagem";
import JsonLd from "@/components/JsonLd";
import { gerarBreadcrumb, noBlog } from "@/lib/json-ld";
import {
  CAMINHO_BLOG,
  DESCRICAO_BLOG,
  TITULO_BLOG,
  caminhoDaListagem,
  caminhoDoPost,
  canonical,
  fatiaDaPagina,
  todosOsPosts,
  totalDePaginas,
} from "@/lib/blog";
import { BLOG_FEED_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: TITULO_BLOG,
  description: DESCRICAO_BLOG,
  alternates: {
    canonical: canonical(CAMINHO_BLOG),
    types: { "application/rss+xml": BLOG_FEED_URL },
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
  const daPagina = fatiaDaPagina(posts, 1);

  /* O blog como coleção, mais a trilha. A farmácia entra no @graph pelo
     JsonLd — e os posts são referenciados pelo @id de cada um, não copiados. */
  const extrasJsonLd = [
    noBlog({
      nome: "Blog da Farmácia Águia de Ouro",
      descricao: DESCRICAO_BLOG,
      url: canonical(CAMINHO_BLOG),
      itens: daPagina.map((post) => ({
        url: canonical(caminhoDoPost(post.slug)),
        titulo: post.titulo,
        publicadoEm: post.data,
      })),
    }),
    gerarBreadcrumb([{ nome: "Blog", caminho: CAMINHO_BLOG }]),
  ];

  return (
    <main>
      <JsonLd extras={extrasJsonLd} />

      <CabecalhoBlog
        trilha={[{ nome: "Início", caminho: "/" }, { nome: "Blog" }]}
        eyebrow="Blog"
        titulo="Saúde explicada por quem manipula."
        lead="O que a equipe da farmácia aprende no balcão e no laboratório, escrito para quem quer entender a própria fórmula."
        drawing="blog"
        drawingAlt="Desenho de uma página de blog com um lápis ao lado"
      />

      <Listagem
        posts={daPagina}
        pagina={1}
        totalDePaginas={totalDePaginas(posts.length)}
        caminho={caminhoDaListagem}
      />
    </main>
  );
}
