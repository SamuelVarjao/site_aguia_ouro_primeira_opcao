import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CabecalhoBlog from "@/components/blog/CabecalhoBlog";
import Listagem from "@/components/blog/Listagem";
import {
  CAMINHO_BLOG,
  DESCRICAO_BLOG,
  caminhoDaListagem,
  canonical,
  fatiaDaPagina,
  todosOsPosts,
  totalDePaginas,
  tituloDaListagem,
} from "@/lib/blog";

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
    alternates: { canonical: canonical(caminhoDaListagem(pagina)) },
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

  return (
    <main>
      <CabecalhoBlog
        trilha={[
          { nome: "Início", caminho: "/" },
          { nome: "Blog", caminho: CAMINHO_BLOG },
          { nome: `Página ${pagina}` },
        ]}
        eyebrow={`Blog · página ${pagina}`}
        titulo="Saúde explicada por quem manipula."
        drawing="blog"
      />

      <Listagem
        posts={fatiaDaPagina(posts, pagina)}
        pagina={pagina}
        totalDePaginas={totalDePaginas(posts.length)}
        caminho={caminhoDaListagem}
      />
    </main>
  );
}
