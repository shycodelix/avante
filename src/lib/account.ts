import type { UserProvider } from "@/lib/types";

/** How a sign-in method is named in the interface. */
export function providerLabel(provider: UserProvider): string {
  if (provider === "google") return "Google";
  if (provider === "apple") return "Apple";
  return "email";
}

/** Capitalised form for a sentence start: "Email", "Google", "Apple". */
export function providerName(provider: UserProvider): string {
  const label = providerLabel(provider);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
