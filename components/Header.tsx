  import Link from "next/link";
  import { headers } from "next/headers";
  import { auth } from "@/lib/auth";
  import { logout } from "@/app/actions/auth";

  export const instant = false;

  type Show = "all" | "guest" | "user" | "admin";

  const links: { href: string; label: string; show: Show }[] = [
    { href: "/", label: "Home", show: "all" },
    { href: "/guest-houses", label: "Houses", show: "guest" },
    { href: "/dashboard", label: "Dashboard", show: "user" },
    { href: "/dashboard", label: "Dashboard", show: "admin" },
    { href: "/houses/new", label: "Upload a House", show: "user" },
    { href: "/register", label: "Register", show: "guest" },
    { href: "/login", label: "Login", show: "guest" },
    { href: "/export", label: "Export Excel", show: "user" },
    { href: "/admin/houses", label: "Houses", show: "admin" },
    { href: "/admin/buyers/new", label: "Make buyer", show: "admin" },
    { href: "/admin/buyers", label: "Buyers", show: "admin" },
    { href: "/houses", label: "Houses", show: "user" },
    { href: "/admin/facebook", label: "Facebook posts", show: "admin" },
  ];

  export default async function Header() {
    const session = await auth.api.getSession({ headers: await headers() });
    const isAdmin = session?.user.role === "admin";

    const visible = links.filter(
      (l) =>
        l.show === "all" ||
        (l.show === "guest" && !session) ||
        (l.show === "user" && !!session && !isAdmin) ||
        (l.show === "admin" && isAdmin)
    );

    return (
      <header className="border-b border-gray-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold">
            Techo
          </Link>

          <nav>
            <ul className="flex items-center gap-6 text-sm">
              {visible.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
              {session && (
                <li>
                  <form action={logout}>
                    <button type="submit" className="hover:underline">
                      Log out
                    </button>
                  </form>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </header>
    );
  }