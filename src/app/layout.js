import { Poppins, Open_Sans } from "next/font/google";
import Script from "next/script";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Suspense } from "react";
import "./globals.css";
import ConditionalNavbar from "./_components/ConditionalNavbar";
import PwaInstallPrompt from "./_components/PwaInstallPrompt";
import { AuthProvider } from "./_context/AuthContext";
import { CartProvider } from "./_context/CartContext";

const poppins = Poppins({
  weight: ["400", "500", "600", "700", "800", "900"],
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata = {
  title: "Apexguard - Doorstep Screen Protector Installation",
  description: "Choose a compatible protector, pick a convenient time, and get professional installation at your doorstep within 1 hour.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Apexguard",
  },
};

export const viewport = {
  themeColor: "#4361EE",
};

export default function RootLayout({ children }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html
      lang="en"
      className={`h-full antialiased ${poppins.variable} ${openSans.variable}`}
    >
      <head>
        <link rel="icon" href="logo.ico" />
        
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <AuthProvider>
          <CartProvider>
            <Suspense fallback={null}>
              <ConditionalNavbar />
            </Suspense>
            {children}
            <Suspense fallback={null}>
              <PwaInstallPrompt />
            </Suspense>
          </CartProvider>
        </AuthProvider>
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=G-4HCVKQZ37Y"
          strategy="afterInteractive"
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
        {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
      </body>
    </html>
  );
}
