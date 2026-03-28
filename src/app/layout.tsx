import type { Metadata } from "next";
import EncliviaRuntimeProvider from "@/components/chat/EncliviaRuntimeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zero",
  description: "The last app you'll ever need.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <EncliviaRuntimeProvider>{children}</EncliviaRuntimeProvider>
      </body>
    </html>
  );
}
