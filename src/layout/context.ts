import { createContext, useContext } from 'react';
import { useOutletContext } from 'react-router';
import type { Notice } from '../components/DecisionButtons';

export interface Viewer {
  userId: string | null;
  email: string | null;
}

/** Signed-in reviewer, provided by App above the router (null ids in demo mode). */
export const ViewerContext = createContext<Viewer>({ userId: null, email: null });
export const useViewer = () => useContext(ViewerContext);

export interface LayoutContext {
  onNotice: (n: Notice | null) => void;
}

export const useLayout = () => useOutletContext<LayoutContext>();
