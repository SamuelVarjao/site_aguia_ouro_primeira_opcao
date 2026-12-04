import ResponsiveImage from "./ResponsiveImage";

/**
 * Ilustrações em giz da farmácia.
 *
 * Geradas a partir dos SVGs do Canva (desenho_*.svg), que eram um PNG colorido
 * e outro de máscara embrulhados em SVG, de 0,7 a 8 MB cada — 38 MB no total.
 * Aqui a máscara já virou transparência e o desenho foi recortado. Os arquivos
 * em tamanho cheio vivem em assets-originais/; o que o site entrega são as
 * variantes de `npm run imagens`.
 *
 * "fundador" e "manipulacao" têm traço BRANCO — só funcionam sobre lousa.
 */
export type DrawingName =
  | "blog"
  | "estetoscopio"
  | "frasco"
  | "fundador"
  | "like"
  | "logo_antiga"
  | "manipulacao"
  | "pote_capsula"
  | "selo_qualidade";

type Base = {
  name: DrawingName;
  sizes: string;
  className?: string;
  /** Visível na primeira tela: carrega cedo, sem lazy. */
  priority?: boolean;
};

/**
 * Ou o desenho diz alguma coisa e tem `alt`, ou é enfeite e é marcado
 * `decorativo` — não existe terceira opção, e é o TypeScript que cobra isso em
 * cada uso. O mesmo arquivo pode ser as duas coisas em páginas diferentes:
 * o pote de cápsulas ilustra a página de Serviços, mas na home é só um
 * desenho ao lado de um título que já diz tudo.
 */
type Props =
  | (Base & { alt: string; decorativo?: false })
  | (Base & { decorativo: true; alt?: never });

export default function Drawing(props: Props) {
  const { name, sizes, className, priority = false } = props;
  const decorativo = props.decorativo === true;

  return (
    <ResponsiveImage
      arquivo={`desenhos/${name}.webp`}
      alt={decorativo ? "" : props.alt}
      decorativa={decorativo}
      sizes={sizes}
      prioritaria={priority}
      draggable={false}
      className={`drawing select-none ${className ?? ""}`}
    />
  );
}
