import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess, type ClubAccess } from "@/lib/club-access";

export const metadata: Metadata = {
  title: "Your club profile",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const access = await getClubAccess(slug);

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind === "no-access") {
    redirect("/access-denied");
  }

  return await ClubProfileContent(access);
}

async function ClubProfileContent(access: ClubAccess) {
  if (access.kind !== "club-member" && access.kind !== "club-admin") {
    throw new Error("Club access required.");
  }

  const supabase = await (await import("@/lib/supabase/server")).createSupabaseServerClient();

  const { data: profile, error } = await supabase
    .from("member_profiles")
    .select("id,email,display_name,role,status")
    .eq("id", access.user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to load profile.");
  }

  if (!profile) {
    redirect("/access-denied");
  }

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-8">
        <div>
          <p className="eyebrow">Your club profile</p>
          <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
            Profile in {access.club.name}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Your membership details within this club.
          </p>
        </div>
      </div>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.9fr)]">
        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Account details</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">Profile</h2>
          <p className="mt-3 break-all text-[14px] text-body">
            Verified email: <strong>{profile.email}</strong>
          </p>
          <p className="mt-4 text-[14px] text-body">
            Club role: <strong>{access.membership.role}</strong>
          </p>
          <p className="mt-1 text-[14px] text-body">
            Membership status:{" "}
            <span className={`font-semibold ${access.membership.status === "active" ? "text-success" : "text-body"}`}>
              {access.membership.status}
            </span>
          </p>
          <p className="mt-1 text-[14px] text-muted">
            Joined {new Date(access.membership.created_at).toLocaleDateString()}
          </p>
        </article>

        <aside className="rounded-card border border-line bg-paper p-6 sm:p-8">
          <p className="eyebrow">Club context</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">Club</h2>
          <p className="mt-3 text-[14px] text-body">{access.club.name}</p>
          {access.club.description && (
            <p className="mt-2 text-[14px] text-body">
              {access.club.description}
            </p>
          )}
          {access.club.website && (
            <p className="mt-2 text-[14px] text-body">
              <a
                href={access.club.website}
                className="text-royal underline-offset-4 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Club website
              </a>
            </p>
          )}
        </aside>
      </section>
    </main>
  );
}
