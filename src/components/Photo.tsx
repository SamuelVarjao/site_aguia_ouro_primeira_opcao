import ResponsiveImage, { type ArquivoImagem } from "./ResponsiveImage";

type Props = {
  /**
   * Nome do arquivo em /img, como no manifesto de imagens. `null` renderiza um
   * placeholder com a proporção final — nada de banco de imagens: foto genérica
   * de laboratório destrói exatamente a credibilidade que a seção existe para
   * construir.
   */
  src: ArquivoImagem | null;
  alt: string;
  /** Descrição da foto que falta, visível no placeholder. */
  hint: string;
  sizes: string;
  className?: string;
  /** Ajuste de enquadramento, ex. "object-top" para não cortar uma placa. */
  imgClassName?: string;
};

export default function Photo({
  src,
  alt,
  hint,
  sizes,
  className,
  imgClassName,
}: Props) {
  return (
    <div
      className={`photo-frame relative overflow-hidden rounded-card shadow-sm ${className ?? ""}`}
    >
      {src ? (
        <ResponsiveImage
          arquivo={src}
          alt={alt}
          sizes={sizes}
          preencher
          className={`object-cover ${imgClassName ?? ""}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center border border-dashed border-border-subtle bg-navy-050 p-4">
          <span className="t-small text-center text-navy-600/70">{hint}</span>
        </div>
      )}
    </div>
  );
}
