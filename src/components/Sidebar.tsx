import React from "react";
import {
  Home,
  Search,
  Sparkles,
  LayoutGrid,
  Compass,
  Layers,
  Folder,
  History,
  Bookmark,
  Settings,
  ChevronLeft,
  ChevronRight,
  Globe,
  X
} from "lucide-react";
import { AppView } from "../types";

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  isOpen,
  onClose,
  isCollapsed,
  onToggleCollapse
}) => {
  const navItems: { id: AppView; label: string; icon: React.ElementType }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "results", label: "Search", icon: Search },
    { id: "ai-mode", label: "AI Mode", icon: Sparkles },
    { id: "ai-tools", label: "AI Tools", icon: LayoutGrid },
    { id: "landing", label: "Explore", icon: Compass },
    { id: "world-updates", label: "World Updates", icon: Globe },
    { id: "workspace", label: "Workspace", icon: Layers },
    { id: "folders", label: "Folders", icon: Folder },
    { id: "history", label: "History", icon: History },
    { id: "saved", label: "Saved", icon: Bookmark },
    { id: "settings", label: "Settings", icon: Settings }
  ];

  const handleSelect = (id: AppView) => {
    if (id === "results" && activeView !== "results") {
      onNavigate("home");
    } else {
      onNavigate(id);
    }
    if (window.innerWidth < 768) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-18 bottom-0 left-0 z-40 flex flex-col bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border-r border-light-outline-variant dark:border-dark-outline-variant backdrop-blur-md transition-all duration-200 ease-out ${
          isCollapsed ? "w-16" : "w-56"
        } ${
          isOpen ? "translate-x-0" : (activeView === "home" ? "-translate-x-full" : "-translate-x-full md:translate-x-0")
        }`}
        id="omni-primary-sidebar"
        aria-label="Sidebar Navigation"
      >
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Navigation</span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id ||
              (item.id === "results" && activeView === "results") ||
              (item.id === "history" && activeView === "dashboard");

            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                } ${isCollapsed ? "justify-center px-0" : ""}`}
                id={`sidebar-nav-${item.id}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop Collapse Toggle */}
        <div className="hidden md:flex items-center justify-end p-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            onClick={onToggleCollapse}
            className={`p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer ${
              isCollapsed ? "mx-auto" : ""
            }`}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            id="sidebar-toggle-collapse"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
