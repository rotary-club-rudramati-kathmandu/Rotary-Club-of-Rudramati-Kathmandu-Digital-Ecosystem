import { About } from "@/components/home/about";
import { AreasOfFocus } from "@/components/home/areas-of-focus";
import { Events } from "@/components/home/events";
import { GetInvolved } from "@/components/home/get-involved";
import { Hero } from "@/components/home/hero";
import { Impact } from "@/components/home/impact";
import { Leadership } from "@/components/home/leadership";
import { News } from "@/components/home/news";
import { Projects } from "@/components/home/projects";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <div id="top" className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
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
      <SiteFooter />
    </div>
  );
}
