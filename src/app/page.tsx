import Authority from "@/components/Authority";
import Hero from "@/components/Hero";
import HowToOrder from "@/components/HowToOrder";
import JsonLd from "@/components/JsonLd";
import Newsletter from "@/components/Newsletter";
import Testimonials from "@/components/Testimonials";
import Tradition from "@/components/Tradition";

export default function Home() {
  return (
    <main>
      {/* Só a farmácia: a home é o topo, não tem trilha. */}
      <JsonLd />

      <Hero />
      <Authority />
      <Tradition />
      <HowToOrder />
      <Testimonials />
      <Newsletter />
    </main>
  );
}
