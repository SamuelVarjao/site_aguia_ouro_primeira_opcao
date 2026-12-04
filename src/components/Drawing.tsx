import Image from "next/image";
import { url } from "@/lib/base-path";

/**
 * Ilustrações em giz da farmácia.
 *
 * Geradas a partir dos SVGs do Canva (desenho_*.svg), que eram um PNG colorido
 * e outro de máscara embrulhados em SVG, de 0,7 a 8 MB cada — 38 MB no total.
 * Aqui a máscara já virou transparência, o desenho foi recortado e salvo em
 * WebP: 1,3 MB os nove juntos. Os originais saíram de /public.
 *
 * "fundador" e "manipulacao" têm traço BRANCO — só funcionam sobre lousa.
 */
const DRAWINGS = {
  blog: [1200, 1113],
  estetoscopio: [1200, 955],
  frasco: [1200, 1200],
  fundador: [749, 1200],
  like: [973, 1200],
  logo_antiga: [1200, 527],
  manipulacao: [1200, 720],
  pote_capsula: [732, 1200],
  selo_qualidade: [1200, 1093],
} as const;

export type DrawingName = keyof typeof DRAWINGS;

type Base = {
  name: DrawingName;
  sizes: string;
  className?: string;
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
  const [width, height] = DRAWINGS[name];

  return (
    <Image
      src={url(`/img/desenhos/${name}.webp`)}
      alt={decorativo ? "" : props.alt}
      // Enfeite fica fora da árvore de acessibilidade: com alt="" o leitor de
      // tela já pula, e o aria-hidden cobre também navegadores que insistem
      // em anunciar a imagem pelo nome do arquivo.
      aria-hidden={decorativo || undefined}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      draggable={false}
      className={`drawing select-none ${className ?? ""}`}
    />
  );
}
