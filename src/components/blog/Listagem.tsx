import CartaoPost from "./CartaoPost";
import Paginacao from "./Paginacao";
import type { Post } from "@/lib/blog";

type Props = {
  /** Só os posts desta página. */
  posts: Post[];
  pagina: number;
  totalDePaginas: number;
  /** Caminho de cada página — listagem e categoria têm padrões diferentes. */
  caminho: (pagina: number) => string;
};

/** Grade de cartões + paginação. Usada pela listagem e pelas categorias. */
export default function Listagem({
  posts,
  pagina,
  totalDePaginas,
  caminho,
}: Props) {
  return (
    <section className="pb-16 md:pb-24">
      <div className="container-page">
        {posts.length === 0 ? (
          <p className="t-lead text-navy-900/70">
            Nenhum artigo publicado nesta seção ainda.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 md:gap-8">
            {posts.map((post, i) => (
              <CartaoPost
                key={post.slug}
                post={post}
                prioritaria={pagina === 1 && i === 0}
              />
            ))}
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
