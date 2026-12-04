/**
 * Gera as variantes responsivas das imagens do site.
 *
 *     npm run imagens
 *
 * Por que isto existe: na prévia do GitHub Pages o site é exportado estático
 * (`output: "export"`), e aí o next/image fica com `unoptimized: true` — não
 * há servidor para redimensionar nada em tempo de requisição. Sem este script
 * o navegador baixaria o frasco de 1200 px (223 KB) para mostrá-lo com 202 px
 * no celular. O Lighthouse media 1,2 MB de desperdício só nisso.
 *
 * Entrada:  assets-originais/img/**  (fonte única, nunca sobrescrita)
 * Saída:    public/img/**            (apagada e regerada a cada execução)
 *           src/data/imagens.json    (manifesto lido pelo <Figura>)
 *
 * Os originais ficam fora de /public de propósito: assim nada do que o site
 * entrega é um arquivo em tamanho cheio por acidente.
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGINAIS = path.join(RAIZ, "assets-originais", "img");
const DESTINO = path.join(RAIZ, "public", "img");
const MANIFESTO = path.join(RAIZ, "src", "data", "imagens.json");

/**
 * Degraus de largura. Nem toda imagem usa todos — ver `limiteDe()`.
 *
 * Os degraus do meio (400, 560, 720, 1120) existem por causa do DPR: num
 * celular comum, 1,75× uma largura de 372 px dá 651 px, e sem o 720 o
 * navegador saltava para 800 e baixava uns 20% a mais do que precisava.
 */
const ESCADA = [
  96, 160, 240, 320, 400, 480, 560, 640, 720, 800, 960, 1120, 1200, 1440,
];

/**
 * Qualidade: AVIF usa uma escala diferente da do WebP, por isso o número
 * menor. Nestes valores a diferença some a olho nu nos desenhos em giz, que
 * são traço chapado, e nas fotos do laboratório.
 */
const QUALIDADE = { webp: 78, avif: 55 };

/**
 * `maiorExibicao` é a maior largura em CSS px em que a imagem aparece em
 * qualquer página — vem dos atributos `sizes` dos componentes. Geramos até
 * ~2× isso, que é o suficiente para telas 2x e 3x sem guardar arquivo que
 * ninguém baixa.
 */
const IMAGENS = [
  // Desenhos em giz (fundo transparente).
  { arquivo: "desenhos/blog.webp", maiorExibicao: 170 },
  { arquivo: "desenhos/estetoscopio.webp", maiorExibicao: 300 },
  { arquivo: "desenhos/frasco.webp", maiorExibicao: 420 },
  { arquivo: "desenhos/fundador.webp", maiorExibicao: 380 },
  { arquivo: "desenhos/like.webp", maiorExibicao: 340 },
  { arquivo: "desenhos/logo_antiga.webp", maiorExibicao: 340 },
  { arquivo: "desenhos/manipulacao.webp", maiorExibicao: 680 },
  { arquivo: "desenhos/pote_capsula.webp", maiorExibicao: 340 },
  { arquivo: "desenhos/selo_qualidade.webp", maiorExibicao: 170 },

  // Fotos (JPG na origem, WebP/AVIF na saída).
  { arquivo: "fundador-1988.jpg", maiorExibicao: 648, saida: "webp" },
  { arquivo: "lab-balanca.jpg", maiorExibicao: 360, saida: "webp" },
  { arquivo: "lab-manipulacao.jpg", maiorExibicao: 720, saida: "webp" },
  { arquivo: "lab-paramentacao.jpg", maiorExibicao: 360, saida: "webp" },

  // Logo da marca. É o elemento de LCP no celular, então o menor degrau
  // precisa existir: ele aparece com 72 px de largura na barra.
  { arquivo: "logo-marca.png", maiorExibicao: 133, saida: "webp" },
];

/** Até que largura vale a pena gerar, dado o tamanho real do original. */
function limiteDe(maiorExibicao, larguraOriginal) {
  const alvo = maiorExibicao * 2;
  const degrau = ESCADA.find((w) => w >= alvo) ?? ESCADA.at(-1);
  return Math.min(degrau, larguraOriginal);
}

/** Nome servido: frasco.webp + 640 -> desenhos/frasco-640.webp */
function nomeVariante(arquivo, largura, formato) {
  const dir = path.dirname(arquivo);
  const base = path.basename(arquivo, path.extname(arquivo));
  const nome = `${base}-${largura}.${formato}`;
  return dir === "." ? nome : `${dir}/${nome}`;
}

async function existe(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await existe(ORIGINAIS))) {
    throw new Error(
      `Originais não encontrados em ${ORIGINAIS}.\n` +
        `Eles são a fonte: sem eles não dá para regerar nada. Recupere a pasta ` +
        `assets-originais/ do repositório antes de rodar de novo.`,
    );
  }

  // A saída é derivada: apagar e refazer evita variante órfã de uma imagem
  // que mudou de tamanho ou saiu da lista.
  await fs.rm(DESTINO, { recursive: true, force: true });

  const manifesto = {};
  let totalBytes = 0;

  for (const item of IMAGENS) {
    const origem = path.join(ORIGINAIS, item.arquivo);
    if (!(await existe(origem))) {
      throw new Error(`Original faltando: ${origem}`);
    }

    const entrada = sharp(origem);
    const meta = await entrada.metadata();
    const limite = limiteDe(item.maiorExibicao, meta.width);
    const larguras = ESCADA.filter((w) => w <= limite);
    if (larguras.at(-1) !== limite) larguras.push(limite);

    const formatoBase = item.saida ?? "webp";
    const pasta = path.join(DESTINO, path.dirname(item.arquivo));
    await fs.mkdir(pasta, { recursive: true });

    for (const largura of larguras) {
      for (const formato of [formatoBase, "avif"]) {
        const destino = path.join(
          DESTINO,
          nomeVariante(item.arquivo, largura, formato),
        );
        const pipeline = sharp(origem).resize({
          width: largura,
          withoutEnlargement: true,
        });
        const buffer = await (formato === "avif"
          ? pipeline.avif({ quality: QUALIDADE.avif, effort: 6 })
          : pipeline.webp({ quality: QUALIDADE.webp, effort: 6 })
        ).toBuffer();
        await fs.writeFile(destino, buffer);
        totalBytes += buffer.length;
      }
    }

    // A altura do manifesto é a do original: a proporção não muda, e é ela
    // que o <img width/height> usa para reservar o espaço (CLS zero).
    manifesto[item.arquivo] = {
      largura: meta.width,
      altura: meta.height,
      formato: formatoBase,
      larguras,
    };

    const maior = larguras.at(-1);
    console.log(
      `${item.arquivo.padEnd(32)} ${meta.width}x${meta.height} -> ` +
        `${larguras.length} larguras até ${maior}px`,
    );
  }

  await fs.mkdir(path.dirname(MANIFESTO), { recursive: true });
  const json = JSON.stringify(manifesto, null, 2) + "\n";
  await fs.writeFile(MANIFESTO, json);

  const assinatura = createHash("sha1").update(json).digest("hex").slice(0, 8);
  console.log(
    `\n${IMAGENS.length} imagens, ${Math.round(totalBytes / 1024)} KB ` +
      `em public/img. Manifesto ${assinatura} em src/data/imagens.json.`,
  );
}

main().catch((erro) => {
  console.error(erro.message);
  process.exitCode = 1;
});
