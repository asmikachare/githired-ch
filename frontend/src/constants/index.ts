import { Icons } from "@/components";

export const perks = [
    {
        icon: Icons.auth,
        title: "Analyze GitHub Like Never Before",
        info: "We go beyond green squares. Understand each developer's real tech stack, rank the complexity and quality of their top projects, and detect fake or spammy commits.",
    },
    {
        icon: Icons.customize,
        title: "Filter Signal from Noise",
        info: "We detect automated or superficial commits and highlight actual work — no more fake green charts. See what developers really build.",
    },
    {
        icon: Icons.launch,
        title: "Match With Your Role",
        info: "Our AI compares each developer's GitHub footprint with your job description and ranks the most relevant engineers instantly.",
    },
    {
        icon: Icons.server,
        title: "Test with AI-Powered Assessments",
        info: "Invite candidates to take AI-assisted coding challenges directly on our platform. Built-in coding assistant helps them reason, not cheat.",
    },
];

export const features = [
    {
        icon: Icons.bolt,
        title: "Real Tech Stack Analysis",
    },
    {
        icon: Icons.palette,
        title: "Project Complexity Ranking",
    },
    {
        icon: Icons.seo,
        title: "Commit Quality Detection",
    },
    {
        icon: Icons.monitor,
        title: "Smart Candidate Matching",
    },
    {
        icon: Icons.shop,
        title: "Live Coding Assessments",
    },
    {
        icon: Icons.server,
        title: "Keystroke Analytics",
    },
];

export const pricingCards = [
    {
        title: "Starter",
        description: "Perfect for small teams",
        price: "Free",
        duration: "",
        highlight: "Key features",
        buttonText: "Start Free",
        features: ["5 GitHub profile analyses/month", "Basic commit quality detection", "Tech stack identification", "Community support"],
        priceId: "",
    },
    {
        title: "Pro",
        description: "For growing startups",
        price: "$199",
        duration: "month",
        highlight: "Key features",
        buttonText: "Start Pro Trial",
        features: ["Unlimited GitHub analyses", "AI-powered candidate matching", "Advanced commit quality scoring", "Live coding assessments", "Keystroke analytics", "Priority support"],
        priceId: "",
    },
    {
        title: "Enterprise",
        description: "For scaling companies",
        price: "Custom",
        duration: "",
        highlight: "Everything in Pro, plus",
        buttonText: "Contact Sales",
        features: ["Custom integration with ATS", "Dedicated success manager", "Custom assessment templates", "Advanced analytics dashboard", "SLA guarantee", "White-label options"],
        priceId: "",
    },
];

export const reviews = [
    {
        name: "Sarah Chen",
        username: "@sarahchen",
        body: "We hired 3 engineers in 2 weeks. Their GitHub analysis revealed talent we would've missed with traditional screening.",
    },
    {
        name: "Marcus Rodriguez",
        username: "@marcusdev",
        body: "Finally, a platform that looks at what developers actually build. The commit quality detection is a game-changer.",
    },
    {
        name: "Emily Thompson",
        username: "@emilyt",
        body: "The AI-powered assessments show us how candidates think and debug. It's like pair programming during the interview.",
    },
    {
        name: "David Park",
        username: "@davidpark",
        body: "No more resume lies. We found a 10x engineer who had a modest CV but incredible GitHub activity. Best hire we've made.",
    },
    {
        name: "Lisa Martinez",
        username: "@lisamartinez",
        body: "The matching algorithm saved us hundreds of hours. It surfaces candidates who actually fit our tech stack and complexity needs.",
    },
    {
        name: "James Wilson",
        username: "@jameswilson",
        body: "Keystroke analytics revealed problem-solving patterns we never would have caught in a traditional interview. Brilliant.",
    },
];
