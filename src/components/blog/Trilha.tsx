import Link from "next/link";

export type ItemTrilha = {
  nome: string;
  /** Sem `caminho` = página atual (último item, sem link). */
  caminho?: string;
};

/**
 * Trilha visual. O JSON-LD equivalente sai do `gerarBreadcrumb` que o site já
 * usa — os dois leem a mesma lista, montada na página.
 */
export default function Trilha({ itens }: { itens: readonly ItemTrilha[] }) {
  return (
    <nav aria-label="Trilha de navegação">
      <ol className="t-small flex flex-wrap items-center gap-x-2 gap-y-1 text-navy-900/70">
        {itens.map((item, i) => (
          <li key={item.nome} className="flex items-center gap-2">
            {i > 0 ? (
              <span aria-hidden="true" className="text-gold-600">
                ›
              </span>
            ) : null}
            {item.caminho ? (
              <Link href={item.caminho} className="link-chalk">
                {item.nome}
              </Link>
            ) : (
              <span aria-current="page" className="text-navy-900">
                {item.nome}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
