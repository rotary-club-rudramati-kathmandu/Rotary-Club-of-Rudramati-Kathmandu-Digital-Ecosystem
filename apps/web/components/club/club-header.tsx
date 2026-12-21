import Link from "next/link";

export function ClubHeader({
  club,
  isAdmin,
  currentPath,
}: {
  club: {
    id: string;
    name: string;
    slug: string;
    description: string;
    logo_url: string | null;
    parent_club_id: string | null;
    website: string | null;
  };
  isAdmin: boolean;
  currentPath?: string;
}) {
  return (
    <header className="mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          {club.logo_url ? (
            <img
              alt={`${club.name} logo`}
              aria-label={`Club logo: ${club.name}`}
              className="h-11 w-11 rounded-md object-cover"
              src={club.logo_url}
            />
          ) : (
            <div
              aria-label={`${club.name} club mark`}
              className="h-11 w-11 rounded-md bg-royal flex items-center justify-center"
            >
              <span className="text-white font-bold text-lg">R</span>
            </div>
          )}
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
          <h1 className="text-[20px] font-bold text-navy">{club.name}</h1>
          {club.parent_club_id && (
            <span className="inline-flex items-center rounded-[4px] bg-surface px-3 py-1 text-[12px] font-semibold text-navy">
              Affiliated club
            </span>
          )}
          {isAdmin && (
            <Link
              aria-current={currentPath === `/clubs/${club.slug}/admin` ? "page" : undefined}
              href={`/clubs/${club.slug}/admin`}
              className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
            >
              Club administration
            </Link>
          )}
        </div>
      </div>
      {club.description && (
        <p className="mt-4 text-[15px] leading-relaxed text-body">
          {club.description}
        </p>
      )}
    </header>
  );
}
