"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { modules } from "../lib/modules";

export function Navigation() {
  const pathname = usePathname();
  return <aside className="sidebar">
    <Link href="/" className="brand">
      <span className="seal" lang="zh">战</span>
      <span><strong>GVG</strong><small>COMMAND CENTRE</small></span>
    </Link>
    <nav aria-label="Command Centre modules">
      <p className="nav-label">OPERATIONS</p>
      {modules.map(module=>{
        const href = "/"+module.slug, active = pathname === href;
        return <Link key={href} href={href} aria-current={active?"page":undefined}>
          <span aria-hidden="true" className="nav-glyph">{module.glyph}</span>{module.title}
        </Link>;
      })}
    </nav>
    <div className="sidebar-footer"><span lang="zh">燕云十六声</span><span>WHERE WINDS MEET</span></div>
  </aside>;
}
