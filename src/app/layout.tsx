import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import { ChalkDefs } from "@/components/Chalk";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import SiteInteractions from "@/components/SiteInteractions";
import { BLOG_FEED_URL, BUSINESS, SITE_URL } from "@/lib/site";
import "./globals.css";

/* Serifa editorial nos títulos, sans limpa no texto — mesma dupla da
   referência. Fraunces é variável: o eixo SOFT arredonda as serifas e casa
   com o traço de giz dos desenhos.

   `axes` pede só o que o CSS realmente usa. O WONK saiu: ele estava na lista,
   mas o globals.css o fixa em 0, que já é o padrão da fonte — era eixo
   carregado à toa nos dois arquivos de Fraunces. O opsz fica porque o
   navegador o aplica sozinho pelo tamanho do texto (font-optical-sizing:
   auto), e é ele que afina as serifas nos títulos grandes. */
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const TITLE =
  "Farmácia de Manipulação em São Miguel Paulista | Águia de Ouro";
const DESCRIPTION =
  "Farmácia de manipulação em São Miguel Paulista desde 1988. Envie sua receita pelo WhatsApp e receba o orçamento. Fórmulas conferidas por farmacêutico responsável.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/`,
    // Vira <link rel="alternate" type="application/rss+xml"> no <head>.
    types: { "application/rss+xml": BLOG_FEED_URL },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: `${SITE_URL}/`,
    siteName: BUSINESS.name,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

// [PENDENTE] ID de medição do fluxo de dados web (G-XXXXXXXXXX).
// O 329327830 informado é o ID da propriedade, que o GoogleAnalytics não aceita.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${fraunces.variable} ${dmSans.variable}`}
    >
      <body className="antialiased">
        {/* Liga só a entrada do hero (.js .hero-enter), que precisa valer já
            no primeiro paint. As revelações no scroll usam outra classe,
            .reveal-on, posta pelo SiteInteractions depois de revelar o que já
            está na tela. Sem JavaScript nada fica escondido; se a hidratação
            falhar, este script se desarma em 5s. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('js');" +
              "setTimeout(function(){if(!window.__hydrated)" +
              "document.documentElement.classList.remove('js')},5000);",
          }}
        />
        <ChalkDefs />
        <Nav />
        {children}
        <Footer />
        <FloatingWhatsApp />
        <SiteInteractions />
        {/* O Lighthouse pedia preconnect para a origem do GA: a conexão só
            começava depois de o HTML ser lido. O React 19 iça estes <link>
            para o <head> sozinho. Só entram quando há GA para carregar — na
            prévia do GitHub Pages não há. */}
        {GA_ID ? (
          <>
            <link rel="preconnect" href="https://www.googletagmanager.com" />
            <link
              rel="preconnect"
              href="https://www.google-analytics.com"
              crossOrigin=""
            />
            <GoogleAnalytics gaId={GA_ID} />
          </>
        ) : null}
      </body>
    </html>
  );
}
