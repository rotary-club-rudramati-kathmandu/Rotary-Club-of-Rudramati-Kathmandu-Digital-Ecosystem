"use client";

import { useSyncExternalStore } from "react";

type CopyrightYearProps = {
  className?: string;
  clubName: string;
};

function subscribe() {
  return () => {};
}

function getYear() {
  return new Date().getFullYear();
}

function getServerYear() {
  return 2026;
}

export function CopyrightYear({ className, clubName }: CopyrightYearProps) {
  const year = useSyncExternalStore(subscribe, getYear, getServerYear);

  return (
    <p className={className}>
      © {year} {clubName}
    </p>
  );
}
