import { createContext, useContext } from 'react';

interface LayoutCtx {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

export const LayoutContext = createContext<LayoutCtx>({
  collapsed: false,
  setCollapsed: () => {},
  mobileOpen: false,
  setMobileOpen: () => {},
});

export const useLayout = () => useContext(LayoutContext);
