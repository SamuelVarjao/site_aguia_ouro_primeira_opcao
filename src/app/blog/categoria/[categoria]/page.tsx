import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CabecalhoBlog from "@/components/blog/CabecalhoBlog";
import Listagem from "@/components/blog/Listagem";
import {
  CAMINHO_BLOG,
  caminhoDaCategoria,
  canonical,
  categoriaPorSlug,
  categorias,
  fatiaDaPagina,
  postsDaCategoria,
  tituloDaCategoria,
  totalDePaginas,
} from "@/lib/blog";

type Props = { params: Promise<{ categoria: string }> };

export function generateStaticParams() {
  return categorias().map((c) => ({ categoria: c.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria: slug } = await params;
  const categoria = categoriaPorSlug(slug);
  if (!categoria) return {};

  const endereco = canonical(caminhoDaCategoria(categoria.slug));
  const titulo = tituloDaCategoria(categoria.nome);

  return {
    title: titulo,
    description: categoria.descricao,
    alternates: { canonical: endereco },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: endereco,
      title: titulo,
      description: categoria.descricao,
    },
  };
}

export default async function CategoriaPage({ params }: Props) {
  const { categoria: slug } = await params;
  const categoria = categoriaPorSlug(slug);
  if (!categoria) notFound();

  const posts = postsDaCategoria(categoria.slug);

  return (
    <main>
      <CabecalhoBlog
        trilha={[
          { nome: "Início", caminho: "/" },
          { nome: "Blog", caminho: CAMINHO_BLOG },
          { nome: categoria.nome },
        ]}
        eyebrow="Blog"
        titulo={categoria.nome}
        lead={categoria.descricao}
      />

      <Listagem
        posts={fatiaDaPagina(posts, 1)}
        pagina={1}
        totalDePaginas={totalDePaginas(posts.length)}
        caminho={(pagina) => caminhoDaCategoria(categoria.slug, pagina)}
      />
    </main>
  );
}
