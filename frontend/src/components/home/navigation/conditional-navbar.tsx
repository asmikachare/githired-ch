"use client";

import { usePathname } from "next/navigation";
import Navbar from "./navbar";

export default function ConditionalNavbar() {
    const pathname = usePathname();
    
    // Hide navbar on assessment page
    if (pathname === "/assessment") {
        return null;
    }
    
    return <Navbar />;
}
