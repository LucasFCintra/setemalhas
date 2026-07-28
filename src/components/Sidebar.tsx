import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Package,
  ShoppingCart,
  Warehouse,
  ClipboardList,
  BarChart3,
  Settings,
  Store,
  Users,
  Truck,
  FileText,
  Layers,
  Radio,
  Building,
  User,
  Group,
  CalendarCheck,
  Cylinder,
  ArrowUpDown,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SidebarProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

interface NavItemProps {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  end?: boolean;
  open?: boolean;
}

const NavItem = ({ to, icon: Icon, label, end, open }: NavItemProps) => {
  const navLink = (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "flex items-center transition-all duration-200 border-0 outline-none",
          open 
            ? cn(
                "gap-x-3 py-2.5 px-3.5 mx-2 rounded-xl text-sm font-medium",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground font-bold shadow-sm"
                  : "text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"
              )
            : cn(
                "w-full h-10 justify-center items-center p-0 bg-transparent hover:bg-sidebar-accent/40",
                isActive ? "text-sidebar-primary font-bold" : "text-sidebar-foreground/75 hover:text-sidebar-foreground"
              )
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon 
            className={cn(
              "flex-shrink-0 transition-all duration-200 border-0", 
              open 
                ? cn(
                    "h-5 w-5",
                    isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/80 group-hover:text-sidebar-foreground"
                  )
                : cn(
                    "h-6 w-6 stroke-[2.2] mx-auto",
                    isActive ? "text-sidebar-primary scale-110" : "text-sidebar-foreground/75 group-hover:text-sidebar-primary"
                  )
            )} 
          />
          {open && (
            <span className="transition-opacity duration-200 whitespace-nowrap overflow-hidden text-ellipsis">
              {label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );

  // Retorna com tooltip no estado minimizado
  if (!open) {
    return (
      <Tooltip delayDuration={50}>
        <TooltipTrigger asChild>{navLink}</TooltipTrigger>
        <TooltipContent side="right" className="font-semibold shadow-lg text-xs bg-slate-900 text-white border-slate-800">
          {label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return navLink;
};

export default function Sidebar({ open, setOpen }: SidebarProps) {
  const toggleSidebar = () => setOpen(!open);

  return (
    <>
      {/* Overlay para dispositivos móveis */}
      {open && (
        <div
          className="fixed inset-0 z-10 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      
      {/* Sidebar Principal */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-20 flex flex-col bg-sidebar border-r border-sidebar-border h-screen transition-all duration-300 ease-in-out shadow-lg dark:shadow-xl dark:shadow-black/30",
          open ? "w-64 translate-x-0" : "w-16 -translate-x-full md:translate-x-0"
        )}
      >
        {/* Cabeçalho da Sidebar */}
        {open ? (
          <div className="p-4 border-b border-sidebar-border/40 flex items-center justify-between">
            <div className="flex items-center gap-x-2">
              <img 
                src="/logo-setemalhas.webp" 
                alt="Sete Malhas" 
                className="h-11 w-auto object-contain max-w-[190px] dark:brightness-0 dark:invert transition-all duration-200" 
              />
            </div>
            <Tooltip delayDuration={50}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-sidebar-foreground hover:bg-sidebar-accent/80 transition-colors h-8 w-8 rounded-lg"
                  onClick={toggleSidebar}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  <span className="sr-only">Fechar menu</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-semibold shadow-lg text-xs bg-slate-900 text-white border-slate-800">
                Minimizar menu
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="py-3 flex justify-center w-full">
            <Tooltip delayDuration={50}>
              <TooltipTrigger asChild>
                <button
                  className="w-11 h-11 flex items-center justify-center hover:scale-105 transition-all border-0 bg-transparent p-1"
                  onClick={toggleSidebar}
                >
                  <img
                    src="/favicon.ico"
                    alt="Sete Malhas"
                    className="h-9 w-9 object-contain drop-shadow-xs"
                  />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-semibold shadow-lg text-xs bg-slate-900 text-white border-slate-800">
                Expandir menu
              </TooltipContent>
            </Tooltip>
          </div>
        )}
        
        {/* Navegação */}
        <TooltipProvider>
          <nav className={cn("flex-1 overflow-y-auto flex flex-col", open ? "p-2 space-y-1.5 scrollbar-thin" : "py-2 px-0 space-y-3 items-center w-full scrollbar-none")}>
            <NavItem to="/" icon={BarChart3} label="Dashboard" end open={open} />
            <NavItem to="/materia-prima" icon={Cylinder} label="Materia Prima" open={open} />
            <NavItem to="/produtos" icon={Package} label="Produtos" open={open} />
            <NavItem to="/terceiros" icon={Building} label="Terceiros" open={open} />
            <NavItem to="/fichas" icon={ArrowUpDown} label="Fichas" open={open} />
            <NavItem to="/relatorios" icon={FileText} label="Relatórios" open={open} />
            <NavItem to="/fechamento-semanal" icon={CalendarCheck} label="Fechamento Semanal" open={open} />
            <NavItem to="/configuracoes" icon={Settings} label="Configurações" open={open} />
          </nav>
        </TooltipProvider>
      </aside>
    </>
  );
}
