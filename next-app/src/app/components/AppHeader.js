"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { logoutWithNest } from "../lib/nest-api";
// import { logoutUser } from "../lib/storage";
export default function AppHeader({ name, activePage }) {
  const router = useRouter();
  async function logout() {
    try { await logoutWithNest(); }
    finally { router.replace("/login"); }
  }
  return <header className="site-header"><Link className="brand" href="/home"><span className="brand-mark">A</span><span>vasia</span></Link><nav className="site-nav" aria-label="Main navigation"><Link className={activePage === "home" ? "nav-link active" : "nav-link"} href="/home">Home</Link><Link className={activePage === "settings" ? "nav-link active" : "nav-link"} href="/settings">Settings</Link><button className="button button-outline button-small" onClick={logout} type="button">Log out</button></nav></header>;
}
