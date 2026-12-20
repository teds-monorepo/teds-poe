import './globals.css';

export const metadata = {
  title: "Ted's POE Tools",
  description:
    'Path of Exile 2 trade helpers: saved searches, Addition groups, Enchant Notable, Skill Gem, Socket and Exchange.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex h-screen overflow-hidden bg-bg text-text font-sans">
        <main className="flex-1 min-w-0 flex">{children}</main>
      </body>
    </html>
  );
}
