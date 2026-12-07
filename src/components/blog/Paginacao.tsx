import Link from "next/link";

type Props = {
  pagina: number;
  totalDePaginas: number;
  /** Devolve o caminho de cada página — a listagem e as categorias diferem. */
  caminho: (pagina: number) => string;
};

/**
 * Paginação em links comuns (`<a href>`), um por página: é assim que o
 * Googlebot alcança o arquivo inteiro. Nada de "carregar mais" em JavaScript,
 * que deixaria os posts antigos invisíveis para o rastreador.
 */
export default function Paginacao({ pagina, totalDePaginas, caminho }: Props) {
  if (totalDePaginas <= 1) return null;

  const paginas = Array.from({ length: totalDePaginas }, (_, i) => i + 1);

  return (
    <nav aria-label="Paginação do blog" className="mt-14 md:mt-20">
      <ul className="label flex flex-wrap items-center justify-center gap-2 text-[0.75rem]">
        <li>
          {pagina > 1 ? (
            <Link
              href={caminho(pagina - 1)}
              rel="prev"
              className="btn btn-nav btn-ghost-navy"
            >
              Anterior
            </Link>
          ) : (
            <span className="btn btn-nav btn-ghost-navy pointer-events-none opacity-40">
              Anterior
            </span>
          )}
        </li>

        {paginas.map((n) => (
          <li key={n}>
            {n === pagina ? (
              <span
                aria-current="page"
                className="grid size-10 place-items-center rounded-button border-[1.5px] border-navy-900 bg-navy-900 text-white"
              >
                {n}
              </span>
            ) : (
              <Link
                href={caminho(n)}
                aria-label={`Página ${n}`}
                className="grid size-10 place-items-center rounded-button border border-border-subtle text-navy-900 hover:border-navy-900"
              >
                {n}
              </Link>
            )}
          </li>
        ))}

        <li>
          {pagina < totalDePaginas ? (
            <Link
              href={caminho(pagina + 1)}
              rel="next"
              className="btn btn-nav btn-ghost-navy"
            >
              Próxima
            </Link>
          ) : (
            <span className="btn btn-nav btn-ghost-navy pointer-events-none opacity-40">
              Próxima
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
