"use client";

import { useState } from "react";

type CopyrightYearProps = {
  className?: string;
  clubName: string;
};

export function CopyrightYear({ className, clubName }: CopyrightYearProps) {
  const [year] = useState(() => new Date().getFullYear());

  return (
    <p className={className} suppressHydrationWarning>
      © {year} {clubName}
    </p>
  );
}
