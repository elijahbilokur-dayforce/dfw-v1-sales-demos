import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DFW V1 Sales Demos",
  description:
    "Dayforce Flex Work V1 sales demo hub — deployable walkthrough builds of the Flex Work V1 app.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
