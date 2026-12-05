import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";

import { EmailAuthForm } from "@/components/email-auth-form";
import { PageHeader } from "@/components/page-header";
import { providerName } from "@/lib/account";
import { authEnabled, providerAvailability } from "@/lib/auth/config";
import { originFromHeaders } from "@/lib/auth/oauth";
import { getSessionUser } from "@/lib/auth/session";
import { teamById } from "@/data/catalogue";
import { getArticles, getTitle } from "@/lib/content";
import { openGraphBase } from "@/lib/site";
import type { AuthProvider } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your account",
  description: "Create an account with your email, or continue with Google or Apple.",
  alternates: { canonical: "/account" },
  openGraph: openGraphBase("/account"),
  robots: { index: false, follow: false },
};

const PROVIDERS: { id: AuthProvider; label: string; note: string }[] = [
  { id: "google", label: "Continue with Google", note: "Uses your Google name and email" },
  { id: "apple", label: "Continue with Apple", note: "Apple may use a private relay address" },
];

/**
 * The desk's own words for every failure code the callback route can redirect
 * with. The URL's error parameter is never printed as received — it is a query
 * string anyone can craft — so an unknown code gets a generic line, and the
 * callback's diagnostic message stays in the deployment logs.
 */
const SIGNIN_ERRORS: Record<string, string> = {
  unknown_provider: "That sign-in provider does not exist here.",
  provider_error: "The provider refused the sign-in. Check the callback URIs below.",
  missing_code: "The provider did not return an authorisation code. Start the sign-in again.",
  not_configured: "That provider is not switched on for this deployment yet.",
  state_missing: "The sign-in session expired. Start the sign-in again.",
  state_mismatch: "The sign-in could not be verified. Start the sign-in again.",
  token_exchange_failed: "The authorisation code could not be exchanged. Try again; if it repeats, the provider credentials need checking.",
  no_token: "The provider returned no token. Try again.",
  profile_failed: "The profile could not be read from the provider. Try again.",
  no_email: "The provider returned no email address, so no account can be made.",
  bad_id_token: "The identity token could not be read. Try again.",
  bad_issuer: "The identity token came from an unexpected issuer.",
  expired_token: "The identity token has expired. Start the sign-in again.",
  bad_key: "The Apple key could not be read. Check APPLE_PRIVATE_KEY in the deployment settings.",
  oauth_failed: "Sign-in failed. Try again, or email the desk.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reason?: string }>;
}) {
  const [user, params, head] = await Promise.all([
    getSessionUser(),
    searchParams,
    headers(),
  ]);
  const providers = providerAvailability();
  const emailEnabled = authEnabled();
  const oauthProviders = PROVIDERS.filter((provider) => providers[provider.id]);

  const origin = originFromHeaders(head);
  const callbacks = {
    google: `${origin}/api/auth/callback/google`,
    apple: `${origin}/api/auth/callback/apple`,
  };

  // Saved slugs resolve against the desk's own file plus the CMS, so a saved
  // story shows its title rather than a URL fragment.
  const articles = user ? await getArticles() : [];
  const articleBySlug = new Map(articles.map((article) => [article.slug, article]));

  return (
    <>
      <PageHeader
        label="Account"
        title={user ? <>Good to see you, {user.name.split(" ")[0]}.</> : <>Your feed, your titles.</>}
        description={
          user
            ? "Your follows, favourites and saved stories are stored against this account."
            : "Create an account with your email, or use Google or Apple if you prefer. Reading never requires one."
        }
      />

      <div className="wrap grid gap-10 py-12 md:py-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {params.error && (
            <div
              role="alert"
              className="mb-8 border border-live/40 bg-live/10 p-4 text-[12px] text-bone/80"
            >
              <p className="font-display text-[14px] tracking-[-0.02em] text-bone">
                Sign-in did not complete.
              </p>
              <p className="mt-1 text-bone/60">
                {SIGNIN_ERRORS[params.error] ??
                  "Something went wrong. Start the sign-in again, or email the desk."}
              </p>
              {params.error === "provider_error" && (
                <>
                  <p className="mt-3 text-[11px] leading-relaxed text-bone/50">
                    If the provider refused the redirect, register exactly these URIs in its
                    console — the scheme, host and path all have to match:
                  </p>
                  <ul className="mt-2 space-y-1 font-mono text-[11px] text-bone/70">
                    <li>{callbacks.google}</li>
                    <li>{callbacks.apple}</li>
                  </ul>
                </>
              )}
            </div>
          )}

          {user ? (
            <div className="space-y-8">
              <section className="border border-bone/15 bg-ink-2 p-6">
                <h2 className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
                  Signed in
                </h2>
                <p className="mt-2 text-[15px] text-bone">{user.name}</p>
                <p className="text-[12px] text-bone/50">{user.email}</p>
                <p className="mt-2 text-[11px] text-bone/35">
                  Via {providerName(user.provider)} · member since{" "}
                  {new Date(user.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </section>

              <section>
                <h2 className="display-lg">Your titles</h2>
                {user.favoriteGames.length === 0 ? (
                  <p className="mt-3 text-[13px] text-bone/45">
                    None yet. Pick the games you follow from the account panel in the header.
                  </p>
                ) : (
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {user.favoriteGames.map((id) => (
                      <li key={id}>
                        <Link
                          href={`/news?title=${id}`}
                          className="border border-cobalt/50 bg-cobalt/10 px-2.5 py-1 text-[11px] text-bone/85 transition-colors hover:border-cobalt"
                        >
                          {getTitle(id)?.name ?? id}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h2 className="display-lg">Following · {user.followedTeams.length}</h2>
                {user.followedTeams.length === 0 ? (
                  <p className="mt-3 text-[13px] text-bone/45">
                    No teams followed yet.
                  </p>
                ) : (
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {user.followedTeams.map((teamId) => (
                      <li
                        key={teamId}
                        className="border border-bone/15 px-2.5 py-1 text-[11px] text-bone/60"
                      >
                        <Link href={`/teams/${teamId}`} className="transition-colors hover:text-bone">
                          {teamById.get(teamId)?.name ?? teamId}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h2 className="display-lg">Saved stories · {user.bookmarkedArticles.length}</h2>
                {user.bookmarkedArticles.length === 0 ? (
                  <p className="mt-3 text-[13px] text-bone/45">
                    Nothing saved yet. Use “Save” on any story.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-bone/10 border-y border-bone/10">
                    {user.bookmarkedArticles.map((slug) => {
                      const article = articleBySlug.get(slug);
                      return (
                        <li key={slug}>
                          <Link
                            href={`/news/${slug}`}
                            className="block py-2.5 text-[13px] text-bone/70 transition-colors hover:text-bone"
                          >
                            {article?.title ?? `/news/${slug}`}
                            {article && (
                              <span className="block text-[11px] text-bone/40">
                                {article.author.name} · {article.category}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          ) : (
            <div>
              <div className="border border-bone/15 bg-ink-2 p-5 sm:p-6">
                <h2 className="font-display text-xl tracking-[-0.03em] text-bone">
                  Email &amp; password
                </h2>
                <p className="mb-4 mt-1 text-[11px] text-bone/40">
                  The built-in method — no Google account needed.
                </p>
                {emailEnabled ? (
                  <EmailAuthForm />
                ) : (
                  <p className="border border-dashed border-bone/20 px-3 py-3 text-[11px] leading-relaxed text-bone/40">
                    Accounts are switched off on this deployment (
                    <code className="text-bone/60">AUTH_ACCOUNTS=0</code>).
                  </p>
                )}
              </div>

              {oauthProviders.length > 0 && (
                <>
                  <div className="my-6 flex items-center gap-3">
                    <span className="h-px flex-1 bg-bone/10" aria-hidden />
                    <span className="text-[10px] uppercase tracking-[0.12em] text-bone/25">
                      or
                    </span>
                    <span className="h-px flex-1 bg-bone/10" aria-hidden />
                  </div>

                  <div className="space-y-3">
                    {oauthProviders.map((provider) => (
                      <a
                        key={provider.id}
                        href={`/api/auth/signin/${provider.id}?next=/account`}
                        className="flex items-center justify-between border border-bone/25 px-4 py-3 text-[13px] text-bone transition-colors hover:border-cobalt hover:bg-cobalt/10"
                      >
                        <span>{provider.label}</span>
                        <span className="text-[10px] text-bone/40">{provider.note}</span>
                      </a>
                    ))}
                  </div>
                </>
              )}

              <p className="mt-4 text-[11px] leading-relaxed text-bone/35">
                {oauthProviders.length > 0
                  ? "Google is an optional shortcut; email accounts work without it."
                  : "Email accounts need nothing else. Google appears here once GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set."}
              </p>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="border-t border-bone/15 pt-4">
            <h2 className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
              What an account does
            </h2>
            <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-bone/50">
              <li>Filters your newsroom and board by the titles you follow.</li>
              <li>Keeps a list of teams you follow across every competition desk.</li>
              <li>Saves stories you want to come back to.</li>
            </ul>
            <p className="mt-5 text-[11px] leading-relaxed text-bone/30">
              Reads, matches, transfers and stats stay open to everyone. Email sign-in
              stores a scrypt hash of your password and nothing else; Google and Apple pass
              through an OAuth provider and no password is kept for those.
            </p>
            <a
              href="mailto:avanteesports@gmail.com"
              className="mt-6 inline-flex border-b border-bone/25 pb-0.5 text-[12px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
            >
              avanteesports@gmail.com
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}
