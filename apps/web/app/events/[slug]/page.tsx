import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clubContent } from "@/content/homepage";
import { ProjectDetail } from "@/components/site/project-detail";

type RouteProps = { params: Promise<{ slug: string }> };

export const instant = false;

export function generateStaticParams() {
  return clubContent.projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) return {};
  return { title: `${project.title} — activity`, description: project.summary };
}

export default async function ActivityPage({ params }: RouteProps) {
  const { slug } = await params;
  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) notFound();

  return <ProjectDetail project={project} kind="activity" />;
}
