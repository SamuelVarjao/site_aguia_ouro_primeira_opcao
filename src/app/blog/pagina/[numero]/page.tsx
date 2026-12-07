import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CabecalhoBlog from "@/components/blog/CabecalhoBlog";
import Listagem from "@/components/blog/Listagem";
import JsonLd from "@/components/JsonLd";
import { gerarBreadcrumb, noColecaoDoBlog } from "@/lib/json-ld";
import {
  CAMINHO_BLOG,
  DESCRICAO_BLOG,
  caminhoDaListagem,
  caminhoDoPost,
  canonical,
  fatiaDaPagina,
  todosOsPosts,
  totalDePaginas,
  tituloDaListagem,
} from "@/lib/blog";
import { BLOG_FEED_URL } from "@/lib/site";

type Props = { params: Promise<{ numero: string }> };

/** Só da página 2 em diante: a 1 é /blog/. */
export function generateStaticParams() {
  const total = totalDePaginas(todosOsPosts().length);
  return Array.from({ length: Math.max(0, total - 1) }, (_, i) => ({
    numero: String(i + 2),
  }));
}

export const dynamicParams = false;

function lerPagina(valor: string): number {
  const numero = Number(valor);
  const total = totalDePaginas(todosOsPosts().length);
  if (!Number.isInteger(numero) || numero < 2 || numero > total) notFound();
  return numero;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { numero } = await params;
  const pagina = lerPagina(numero);
  const titulo = tituloDaListagem(pagina);

  return {
    title: titulo,
    description: DESCRICAO_BLOG,
    // Canonical da própria página: apontar todas para /blog/ esconderia os
    // posts antigos do índice.
    alternates: {
      canonical: canonical(caminhoDaListagem(pagina)),
      types: { "application/rss+xml": BLOG_FEED_URL },
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: canonical(caminhoDaListagem(pagina)),
      title: titulo,
      description: DESCRICAO_BLOG,
    },
  };
}

export default async function BlogPaginaPage({ params }: Props) {
  const { numero } = await params;
  const pagina = lerPagina(numero);
  const posts = todosOsPosts();
  const daPagina = fatiaDaPagina(posts, pagina);

  /* Página 2 em diante é uma coleção com @id próprio, parte do blog — e não
     outro nó "Blog", que duplicaria a mesma entidade em sete endereços. */
  const extrasJsonLd = [
    noColecaoDoBlog({
      nome: `Blog · página ${pagina}`,
      descricao: DESCRICAO_BLOG,
      url: canonical(caminhoDaListagem(pagina)),
      itens: daPagina.map((post) => ({
        url: canonical(caminhoDoPost(post.slug)),
        titulo: post.titulo,
        publicadoEm: post.data,
      })),
    }),
    gerarBreadcrumb([
      { nome: "Blog", caminho: CAMINHO_BLOG },
      { nome: `Página ${pagina}`, caminho: caminhoDaListagem(pagina) },
    ]),
  ];

  return (
    <main>
      <JsonLd extras={extrasJsonLd} />

      <CabecalhoBlog
        trilha={[
          { nome: "Início", caminho: "/" },
          { nome: "Blog", caminho: CAMINHO_BLOG },
          { nome: `Página ${pagina}` },
        ]}
        eyebrow={`Blog · página ${pagina}`}
        titulo="Saúde explicada por quem manipula."
        drawing="blog"
        drawingAlt="Desenho de uma página de blog com um lápis ao lado"
        tone="gray"
      />

      <Listagem
        posts={daPagina}
        pagina={pagina}
        totalDePaginas={totalDePaginas(posts.length)}
        caminho={caminhoDaListagem}
      />
    </main>
  );
}
