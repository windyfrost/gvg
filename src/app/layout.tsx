import type { Metadata } from "next";
import { Navigation } from "../components/navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: {default:"Battlefield | GVG Command Centre",template:"%s | GVG Command Centre"},
  description:"Tactical battlefield reference for Where Winds Meet.",
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="shell"><Navigation/><main id="main">{children}</main></div>
  </body></html>;
}
