import { grafoDaPagina, type NoJsonLd } from "@/lib/json-ld";

type Props = {
  /** O que esta página acrescenta à farmácia: trilha, farmacêuticas, etc. */
  extras?: readonly NoJsonLd[];
};

/**
 * O único bloco de dados estruturados da página.
 *
 * Fica em cada página (e não no layout) justamente para que exista um só:
 * se o layout também publicasse um, toda página interna sairia com a farmácia
 * declarada duas vezes.
 */
export default function JsonLd({ extras = [] }: Props) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify, nunca concatenação de texto: é o que garante que
      // aspas e acentos saiam escapados corretamente.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(grafoDaPagina(extras)) }}
    />
  );
}
