import CartaoDestaque from "./CartaoDestaque";
import CartaoPost from "./CartaoPost";
import Categorias from "./Categorias";
import Paginacao from "./Paginacao";
import Chalk from "@/components/Chalk";
import Reveal from "@/components/Reveal";
import type { Post } from "@/lib/blog";

type Props = {
  /** Só os posts desta página. */
  posts: Post[];
  pagina: number;
  totalDePaginas: number;
  /** Caminho de cada página — listagem e categoria têm padrões diferentes. */
  caminho: (pagina: number) => string;
  /** Categoria aberta, para marcar a pílula correspondente. */
  categoriaAtual?: string;
  /** Rótulo do cartão em destaque. */
  rotuloDoDestaque?: string;
};

/**
 * Pílulas de categoria, cartão em destaque, grade e paginação.
 *
 * O destaque só existe na página 1: da 2 em diante ele repetiria um post que
 * já apareceu. Ele sai da mesma fatia da página, então a paginação não muda —
 * a página 1 continua com doze posts, um grande e onze na grade.
 *
 * A inclinação alternada entra apenas no hover (`--r` do `.lift`): em
 * repouso a grade fica alinhada, como as outras grades do site.
 */
export default function Listagem({
  posts,
  pagina,
  totalDePaginas,
  caminho,
  categoriaAtual,
  rotuloDoDestaque,
}: Props) {
  const temDestaque = pagina === 1 && posts.length > 1;
  const destaque = temDestaque ? posts[0] : null;
  const naGrade = temDestaque ? posts.slice(1) : posts;

  return (
    <section className="pb-16 md:pb-24">
      <div className="container-page">
        <Categorias atual={categoriaAtual} className="mb-12 md:mb-16" />

        {destaque ? (
          <div className="mb-14 md:mb-20">
            <CartaoDestaque post={destaque} rotulo={rotuloDoDestaque} />
          </div>
        ) : null}

        {posts.length === 0 ? (
          <p className="t-lead text-navy-900/70">
            Nenhum artigo publicado nesta seção ainda.
          </p>
        ) : (
          <div className="relative">
            {/* Quadrado pastel atrás da grade, como a faixa de depoimentos da
                home: tira os cartões do branco chapado. */}
            <div
              aria-hidden="true"
              data-parallax="0.05"
              className="absolute -top-8 -right-5 bottom-12 left-[12%] -z-10 bg-pastel-gray md:-top-12 md:-right-[4%] md:bottom-20 md:left-[26%]"
            />
            <Chalk
              shape="squiggle"
              className="absolute -top-10 left-0 w-20 text-gold-400 md:-top-12 md:w-28"
            />

            <div className="grid gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
              {naGrade.map((post, i) => (
                <Reveal key={post.slug} delay={(i % 3) * 90} className="h-full">
                  <CartaoPost
                    post={post}
                    prioritaria={!temDestaque && pagina === 1 && i === 0}
                    inclinacao={i % 2 === 0 ? "-0.7deg" : "0.7deg"}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        )}

        <Paginacao
          pagina={pagina}
          totalDePaginas={totalDePaginas}
          caminho={caminho}
        />
      </div>
    </section>
  );
}
