import Link from "next/link";
import { notFound } from "next/navigation";
import { modules } from "../../lib/modules";
const planned = modules.filter(m=>m.slug !== "" && m.slug !== "guild-roster");
export function generateStaticParams() { return planned.map(m=>({module:m.slug})); }
export const dynamicParams = false;
type Props = {params: Promise<{module:string}>};
export async function generateMetadata({params}:Props) {
  const {module}=await params;
  return {title:planned.find(m=>m.slug===module)?.title??"Module"};
}
export default async function Module({params}:Props) {
  const {module}=await params;
  const item=planned.find(m=>m.slug===module);
  if (!item) notFound();
  return <div className="command-content">
    <header className="page-heading"><div><p className="eyebrow">OPERATIONS / MODULE</p><h1>{item.title}</h1></div></header>
    <section className="panel placeholder"><span className="placeholder-glyph" aria-hidden="true">{item.glyph}</span>
      <p className="eyebrow">IN DEVELOPMENT</p><h2>{item.title}</h2><p className="text-muted">{item.description}</p>
      <Link href="/" className="button">Back to battlefield</Link>
    </section>
  </div>;
}
