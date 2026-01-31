import { Header } from "@/components/layout/header";
import { ChatWidget } from "@/components/chat/chat-widget";
import { Toaster } from "@/components/ui/toaster";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  const navLinks = [
    { href: "/dashboard", label: "My Reports" },
    { href: "/dashboard/report", label: "Report a New Issue" },
    { href: "/dashboard/projects", label: "Projects" },
    { href: "/dashboard/community", label: "Community" },
    { href: "/dashboard/events", label: "Events" },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header navLinks={navLinks} />
      <main className="flex flex-1 flex-col gap-4 p-4 pt-24 md:gap-8 md:p-8 md:pt-32">
        {children}
      </main>
      <ChatWidget />
      <Toaster />
    </div>
  );
}
