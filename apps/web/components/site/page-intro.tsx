type PageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export function PageIntro({ eyebrow, title, description }: PageIntroProps) {
  return (
    <section className="border-b border-line bg-paper py-12 sm:py-14 lg:py-16">
      <div className="shell">
        <div className="max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="section-title mt-5 text-[2.25rem] sm:text-[2.75rem]">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-body sm:text-[17px]">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
