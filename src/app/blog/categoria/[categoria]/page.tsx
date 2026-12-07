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
  const daPagina = fatiaDaPagina(posts, 1);

  const extrasJsonLd = [
    noColecaoDoBlog({
      nome: categoria.nome,
      descricao: categoria.descricao,
      url: canonical(caminhoDaCategoria(categoria.slug)),
      itens: daPagina.map((post) => ({
        url: canonical(caminhoDoPost(post.slug)),
        titulo: post.titulo,
        publicadoEm: post.data,
      })),
    }),
    gerarBreadcrumb([
      { nome: "Blog", caminho: CAMINHO_BLOG },
      { nome: categoria.nome, caminho: caminhoDaCategoria(categoria.slug) },
    ]),
  ];

  return (
    <main>
      <JsonLd extras={extrasJsonLd} />

      <CabecalhoBlog
        trilha={[
          { nome: "Início", caminho: "/" },
          { nome: "Blog", caminho: CAMINHO_BLOG },
          { nome: categoria.nome },
        ]}
        eyebrow={`Blog · ${posts.length} ${posts.length === 1 ? "artigo" : "artigos"}`}
        titulo={categoria.nome}
        lead={categoria.descricao}
        drawing="pote_capsula"
        tone="navy"
      />

      <Listagem
        posts={daPagina}
        pagina={1}
        totalDePaginas={totalDePaginas(posts.length)}
        caminho={(pagina) => caminhoDaCategoria(categoria.slug, pagina)}
        categoriaAtual={categoria.slug}
        rotuloDoDestaque={`Mais recente em ${categoria.nome}`}
      />
    </main>
  );
}
