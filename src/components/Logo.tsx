import ResponsiveImage from "./ResponsiveImage";

type Props = {
  /** "nav" na barra clara; "footer" dentro de um selo de papel sobre o navy. */
  size?: "nav" | "footer";
  /**
   * O alt muda com o contexto: na barra o logo É o link para a home, e é isso
   * que o leitor de tela precisa anunciar; no rodapé ele só identifica a
   * farmácia.
   */
  alt: string;
};

/**
 * Logo completo (águia + faixa com o nome). A arte foi desenhada para fundo
 * claro — as folhas e a faixa são navy —, por isso no rodapé ele vai dentro de
 * um cartão cor de papel em vez de direto sobre o marinho.
 *
 * O da barra é o elemento de LCP no celular: ele aparece com 52–62 px de
 * altura (72–86 px de largura), então carrega eager e com prioridade alta, e
 * nunca em tamanho cheio — o PNG de 900 px e 267 KB ficou só em
 * assets-originais/. O do rodapé continua preguiçoso.
 */
export default function Logo({ size = "nav", alt }: Props) {
  const nav = size === "nav";

  const img = (
    <ResponsiveImage
      arquivo="logo-marca.png"
      alt={alt}
      sizes={nav ? "(min-width: 768px) 86px, 72px" : "133px"}
      prioritaria={nav}
      className={nav ? "h-[52px] w-auto md:h-[62px]" : "h-24 w-auto"}
    />
  );

  if (nav) return img;

  return (
    <span className="inline-flex -rotate-2 rounded-[4px] bg-paper px-5 py-4 shadow-lg">
      {img}
    </span>
  );
}
