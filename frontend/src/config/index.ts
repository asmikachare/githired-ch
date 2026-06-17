import { Metadata } from "next";

export const SITE_CONFIG: Metadata = {
    title: {
        default: "GitHired",
        template: `%s | GitHired`
    },
    description: "GitHired is a platform that helps you find the best developers for your projects by analyzing their GitHub profiles.",
    icons: {
        icon: [
            {
                url: "/icons/favicon.ico",
                href: "/icons/favicon.ico",
            }
        ]
    },
    openGraph: {
        title: "GitHired",
        description: "GitHired is a platform that helps you find the best developers for your projects by analyzing their GitHub profiles.",
        images: [
            {
                url: "/assets/og-image.png",
            }
        ]
    },
    twitter: {
        card: "summary_large_image",
        creator: "@Raghav_b11",
        title: "GitHired",
        description: "GitHired is a platform that helps you find the best developers for your projects by analyzing their GitHub profiles.",
        images: [
            {
                url: "/assets/logo.png",
            }
        ]
    },
    metadataBase: new URL("https://githired.tech"),
};
