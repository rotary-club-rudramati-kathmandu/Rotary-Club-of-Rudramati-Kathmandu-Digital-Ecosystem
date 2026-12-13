import { cacheLife } from "next/cache";

type CopyrightYearProps = {
  className?: string;
  clubName: string;
};

export async function CopyrightYear({ className, clubName }: CopyrightYearProps) {
  "use cache";
  cacheLife("days");

  const year = new Date().getFullYear();

  return (
    <p className={className}>
      © {year} {clubName}
    </p>
  );
}
