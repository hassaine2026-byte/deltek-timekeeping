import "./globals.css";
import Nav from "@/components/Nav";

export const metadata = { title: "Deltek Time & Expense", description: "Deltek timekeeping for the Deltek-to-ADP time-to-payroll integration." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
