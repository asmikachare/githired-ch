import { SITE_CONFIG } from "@/config";
import { cn } from "@/lib/utils";
import "@/styles/globals.css";
import { Inter } from "next/font/google";
import ConditionalNavbar from "@/components/home/navigation/conditional-navbar";
import { Toaster } from "sonner";

const font = Inter({ subsets: ["latin"] });

export const metadata = SITE_CONFIG;

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body
                className={cn(
                    "min-h-screen bg-background text-foreground antialiased max-w-full overflow-x-hidden",
                    font.className
                )}
            >
                <div className="flex flex-col items-center w-full">
                    <ConditionalNavbar />
                    {children}
                </div>
                <Toaster />
            </body>
        </html>
    );
};
