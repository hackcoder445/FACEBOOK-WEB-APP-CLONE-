import "./globals.css";

export const metadata = {
  title: "Facebook Clone MVP",
  description: "MVP with dynamic likes and real-time updates"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
