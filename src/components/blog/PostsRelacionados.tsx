import CartaoPost from "./CartaoPost";
import type { Post } from "@/lib/blog";

/** Três posts da mesma categoria, no fim do post. */
export default function PostsRelacionados({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;

  return (
    <section
      aria-labelledby="relacionados"
      className="border-t border-border-subtle pt-12 md:pt-16"
    >
      <p className="eyebrow">Para continuar lendo</p>
      <h2 id="relacionados" className="t-h2 mt-4 text-navy-900">
        Outros artigos sobre o assunto
      </h2>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <CartaoPost
            key={post.slug}
            post={post}
            sizes="(min-width: 1024px) 340px, (min-width: 640px) 45vw, 92vw"
          />
        ))}
      </div>
    </section>
  );
}
