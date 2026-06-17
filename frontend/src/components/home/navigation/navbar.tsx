import Image from "next/image";
import { Container } from "@/components";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";

const Navbar = () => {
    return (
        <header className="px-4 h-14 sticky top-0 inset-x-0 w-full bg-background/40 backdrop-blur-lg border-b border-border z-50">
            <Container reverse>
                <div className="flex items-center justify-between h-full mx-auto md:max-w-screen-xl">
                    <div className="flex items-start">
                        <Link href="/" className="flex items-center gap-[6px]">
                            <div className="flex items-center">
                                <Image
                                    src="/assets/logo.png"
                                    alt="GitHired Logo"
                                    width={52}
                                    height={52}
                                    className="rounded-lg -translate-y-[2px]"
                                    priority
                                />
                            </div>
                            <span className="text-xl font-semibold tracking-tight text-white mt-[2px]">
                                GitHired
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-4">
                        <Link
                            href="#perks"
                            className={buttonVariants({
                                size: "sm",
                                variant: "ghost",
                            })}
                        >
                            Learn More
                        </Link>
                        <Link
                            href="/assessment"
                            className={buttonVariants({
                                size: "sm",
                                className: "hidden md:flex",
                            })}
                        >
                            Assessment
                        </Link>
                        <Link
                            href="/create-job"
                            className={buttonVariants({
                                size: "sm",
                                className: "hidden md:flex",
                            })}
                        >
                            Create Application Form
                        </Link>
                    </div>
                </div>
            </Container>
        </header>
    );
};

export default Navbar;
