"use client";

import { AuthProvider } from "@/context/AuthContext";
import { SidebarProvider } from "@/components/ui/sidebar";
import ProtectedLayoutWrapper from "@/components/ProtectedLayoutWrapper";
import FontOverride from "@/components/ui/FontOverride";

// Client-side providers, kept out of layout.js so the root layout can stay a
// server component (and export page metadata).
export default function Providers({ children }) {
  return (
    <AuthProvider>
      <SidebarProvider>
        <FontOverride />
        <ProtectedLayoutWrapper>{children}</ProtectedLayoutWrapper>
      </SidebarProvider>
    </AuthProvider>
  );
}
