import { About } from "@/components/home/about";
import { AreasOfFocus } from "@/components/home/areas-of-focus";
import { Events } from "@/components/home/events";
import { GetInvolved } from "@/components/home/get-involved";
import { Hero } from "@/components/home/hero";
import { Impact } from "@/components/home/impact";
import { Leadership } from "@/components/home/leadership";
import { News } from "@/components/home/news";
import { Projects } from "@/components/home/projects";

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <About />
      <AreasOfFocus />
      <Impact />
      <Projects />
      <Events />
      <News />
      <Leadership />
      <GetInvolved />
    </main>
  );
}
