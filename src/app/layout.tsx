import "@fontsource-variable/inter/index.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@openuidev/react-ui/styles/index.css";
import "./globals.css";
export const metadata = {
  title: "HackScout · Mission Board",
  description: "Scout hackathons, check the rules and plan your build.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
