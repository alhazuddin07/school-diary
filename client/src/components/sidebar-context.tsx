"use client";

import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
} from "react";

interface SidebarContextValue {
    isMobileSidebarOpen: boolean;
    openMobileSidebar: () => void;
    closeMobileSidebar: () => void;
    toggleMobileSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const openMobileSidebar = useCallback(() => setIsMobileSidebarOpen(true), []);
    const closeMobileSidebar = useCallback(() => setIsMobileSidebarOpen(false), []);
    const toggleMobileSidebar = useCallback(
        () => setIsMobileSidebarOpen((prev) => !prev),
        []
    );

    return (
        <SidebarContext.Provider
            value={{
                isMobileSidebarOpen,
                openMobileSidebar,
                closeMobileSidebar,
                toggleMobileSidebar,
            }}
        >
            {children}
        </SidebarContext.Provider>
    );
}

export function useSidebar(): SidebarContextValue {
    const context = useContext(SidebarContext);
    if (!context) {
        throw new Error("useSidebar must be used within a SidebarProvider.");
    }
    return context;
}
