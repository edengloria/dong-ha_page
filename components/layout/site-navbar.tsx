"use client"
import { withBasePath } from "@/lib/paths"
import { useScene } from "@/components/scene/scene-context"
import { primaryNavigation } from "@/content/site"

export function SiteNavbar() {
  const { pathname } = useScene()
  return <nav className="directory" aria-label="Primary"><ol>{primaryNavigation.map((items, index) => <li key={index}>{items.map((item, linkIndex) => {
    const href = withBasePath(item.href)
    const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`))
    return <span key={item.href}>{linkIndex > 0 && " / "}<a href={`${href.replace(/\/$/, "")}/`} aria-current={active ? "page" : undefined}>{item.label}</a></span>
  })}</li>)}</ol></nav>
}
