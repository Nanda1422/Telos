"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"

interface MenuItem {
  label?: string
  action?: string
  separator?: boolean
}

interface Menu {
  [key: string]: MenuItem[]
}

interface NavigationMenuProps {
  onMenuAction?: (action: string) => void
}

export function NavigationMenu({ onMenuAction }: NavigationMenuProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null)

  const menuItems: Menu = {
    Telos: [
      { label: "New Project", action: "new-project" },
      { label: "Open Project", action: "open-project" },
      { label: "Save Project", action: "save-project" },
      { separator: true },
      { label: "Settings", action: "settings" },
      { label: "Exit", action: "exit" },
    ],
    Project: [
      { label: "Project Options", action: "project-options" },
      { label: "Target Scope", action: "target-scope" },
      { label: "Sessions", action: "sessions" },
      { separator: true },
      { label: "Save State", action: "save-state" },
      { label: "Restore State", action: "restore-state" },
    ],
    Intruder: [
      { label: "New Attack", action: "new-attack" },
      { label: "Load Payloads", action: "load-payloads" },
      { label: "Attack Options", action: "attack-options" },
    ],
    Repeater: [
      { label: "New Tab", action: "new-repeater-tab" },
      { label: "Send to Intruder", action: "send-to-intruder" },
      { label: "Request Options", action: "request-options" },
    ],
    View: [
      { label: "Show/Hide Panels", action: "toggle-panels" },
      { label: "Zoom In", action: "zoom-in" },
      { label: "Zoom Out", action: "zoom-out" },
      { separator: true },
      { label: "Full Screen", action: "fullscreen" },
    ],
    Help: [
      { label: "Documentation", action: "documentation" },
      { label: "Keyboard Shortcuts", action: "shortcuts" },
      { separator: true },
      { label: "About Telos", action: "about" },
    ],
  }

  const handleMenuClick = (menu: string) => {
    setActiveMenu(activeMenu === menu ? null : menu)
  }

  const handleAction = (action: string) => {
    onMenuAction?.(action)
    setActiveMenu(null)
  }

  return (
    <nav className="flex space-x-4">
      {Object.entries(menuItems).map(([menuName, items]) => (
        <DropdownMenu key={menuName}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="text-sm text-gray-300 hover:text-white px-2 py-1 rounded hover:bg-gray-700 transition-colors"
            >
              {menuName}
              <ChevronDown className="w-3 h-3 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-gray-800 border-gray-700">
            {items.map((item, index) =>
              item.separator ? (
                <DropdownMenuSeparator key={index} className="bg-gray-700" />
              ) : (
                <DropdownMenuItem
                  key={index}
                  onClick={() => item.action && handleAction(item.action)}
                  className="text-gray-300 hover:text-white hover:bg-gray-700 cursor-pointer"
                >
                  {item.label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ))}
    </nav>
  )
}
