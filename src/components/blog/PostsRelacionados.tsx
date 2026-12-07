import CartaoPost from "./CartaoPost";
import Chalk from "@/components/Chalk";
import Drawing from "@/components/Drawing";
import Reveal from "@/components/Reveal";
import type { Post } from "@/lib/blog";

/**
 * Três posts da mesma categoria, numa faixa pastel de largura total com as
 * bordas em giz — o mesmo recurso do passo a passo da home. A faixa separa o
 * fim da leitura do que vem depois sem precisar de uma linha divisória.
 */
export default function PostsRelacionados({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;

  return (
    <section aria-labelledby="relacionados" className="relative mt-20 md:mt-28">
      <Chalk
        shape="edge-top"
        className="block h-6 w-full text-pastel-navy md:h-10"
      />

      <div className="bg-pastel-navy pt-12 pb-16 md:pt-16 md:pb-20">
        <div className="container-page">
          <Reveal className="text-center">
            <Drawing
              name="blog"
              decorativo
              sizes="(min-width: 768px) 130px, 96px"
              className="mx-auto h-20 w-auto -rotate-6 md:h-24"
            />
            <p className="eyebrow mt-6">Para continuar lendo</p>
            <h2 id="relacionados" className="t-h2 mx-auto mt-4 max-w-[24ch]">
              Outros artigos sobre o assunto
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 md:mt-14 md:gap-8 lg:grid-cols-3">
            {posts.map((post, i) => (
              <Reveal key={post.slug} delay={i * 90} className="h-full">
                <CartaoPost
                  post={post}
                  sizes="(min-width: 1024px) 340px, (min-width: 640px) 45vw, 92vw"
                  inclinacao={i % 2 === 0 ? "-0.7deg" : "0.7deg"}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      <Chalk
        shape="edge-bottom"
        className="block h-6 w-full text-pastel-navy md:h-10"
      />
    </section>
  );
}
