import Link from "next/link";
import {
  CAMINHO_BLOG,
  caminhoDaCategoria,
  categorias,
  postsDaCategoria,
} from "@/lib/blog";

type Props = {
  /** Slug da categoria aberta. Vazio na listagem geral. */
  atual?: string;
  className?: string;
};

/**
 * Navegação por categoria, em pílulas de papel.
 *
 * O WordPress não mostrava isso em nenhuma página: quem chegava num post só
 * conseguia voltar para a listagem inteira. Com as 11 categorias à vista, a
 * pessoa que leu sobre queda de cabelo encontra os outros artigos de Saúde
 * Capilar sem passar por 78 cartões.
 *
 * No celular vira uma faixa rolável, como os depoimentos da home: 12 pílulas
 * empilhadas empurrariam os cartões para fora da primeira tela.
 */
export default function Categorias({ atual, className }: Props) {
  const lista = categorias().filter(
    (categoria) => postsDaCategoria(categoria.slug).length > 0,
  );
  if (lista.length === 0) return null;

  return (
    <nav
      aria-label="Categorias do blog"
      className={`snap-row -mx-5 overflow-x-auto px-5 md:mx-0 md:overflow-visible md:px-0 ${className ?? ""}`}
    >
      <ul className="flex gap-2.5 md:flex-wrap">
        <li>
          <Link
            href={CAMINHO_BLOG}
            className="chip"
            aria-current={atual ? undefined : "page"}
          >
            Todos os artigos
          </Link>
        </li>
        {lista.map((categoria) => (
          <li key={categoria.slug}>
            <Link
              href={caminhoDaCategoria(categoria.slug)}
              className="chip"
              aria-current={atual === categoria.slug ? "page" : undefined}
            >
              {categoria.nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
