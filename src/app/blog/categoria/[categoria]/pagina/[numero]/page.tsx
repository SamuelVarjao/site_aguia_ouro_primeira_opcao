import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CabecalhoBlog from "@/components/blog/CabecalhoBlog";
import Listagem from "@/components/blog/Listagem";
import JsonLd from "@/components/JsonLd";
import { gerarBreadcrumb, noColecaoDoBlog } from "@/lib/json-ld";
import {
  CAMINHO_BLOG,
  caminhoDaCategoria,
  canonical,
  categoriaPorSlug,
  caminhoDoPost,
  categorias,
  fatiaDaPagina,
  postsDaCategoria,
  tituloDaCategoria,
  totalDePaginas,
} from "@/lib/blog";

type Props = { params: Promise<{ categoria: string; numero: string }> };

/** Só as categorias que passam de uma página. */
export function generateStaticParams() {
  return categorias().flatMap((categoria) => {
    const total = totalDePaginas(postsDaCategoria(categoria.slug).length);
    return Array.from({ length: Math.max(0, total - 1) }, (_, i) => ({
      categoria: categoria.slug,
      numero: String(i + 2),
    }));
  });
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria: slug, numero } = await params;
  const categoria = categoriaPorSlug(slug);
  if (!categoria) return {};

  const pagina = Number(numero);
  const endereco = canonical(caminhoDaCategoria(categoria.slug, pagina));
  const titulo = tituloDaCategoria(categoria.nome, pagina);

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

export default async function CategoriaPaginaPage({ params }: Props) {
  const { categoria: slug, numero } = await params;
  const categoria = categoriaPorSlug(slug);
  if (!categoria) notFound();

  const posts = postsDaCategoria(categoria.slug);
  const total = totalDePaginas(posts.length);
  const pagina = Number(numero);
  if (!Number.isInteger(pagina) || pagina < 2 || pagina > total) notFound();

  const daPagina = fatiaDaPagina(posts, pagina);

  const extrasJsonLd = [
    noColecaoDoBlog({
      nome: `${categoria.nome} · página ${pagina}`,
      descricao: categoria.descricao,
      url: canonical(caminhoDaCategoria(categoria.slug, pagina)),
      itens: daPagina.map((post) => ({
        url: canonical(caminhoDoPost(post.slug)),
        titulo: post.titulo,
        publicadoEm: post.data,
      })),
    }),
    gerarBreadcrumb([
      { nome: "Blog", caminho: CAMINHO_BLOG },
      { nome: categoria.nome, caminho: caminhoDaCategoria(categoria.slug) },
      {
        nome: `Página ${pagina}`,
        caminho: caminhoDaCategoria(categoria.slug, pagina),
      },
    ]),
  ];

  return (
    <main>
      <JsonLd extras={extrasJsonLd} />

      <CabecalhoBlog
        trilha={[
          { nome: "Início", caminho: "/" },
          { nome: "Blog", caminho: CAMINHO_BLOG },
          {
            nome: categoria.nome,
            caminho: caminhoDaCategoria(categoria.slug),
          },
          { nome: `Página ${pagina}` },
        ]}
        eyebrow={`Blog · página ${pagina}`}
        titulo={categoria.nome}
        lead={categoria.descricao}
        drawing="pote_capsula"
        tone="navy"
      />

      <Listagem
        posts={daPagina}
        pagina={pagina}
        totalDePaginas={total}
        caminho={(p) => caminhoDaCategoria(categoria.slug, p)}
        categoriaAtual={categoria.slug}
      />
    </main>
  );
}
