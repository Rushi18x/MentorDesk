import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "MentorDesk — Code together, learn together",
  description: "A private coding workspace for one-to-one mentorship."
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){
  return <html lang="en"><body>{children}</body></html>;
}
