import { createContext, useContext } from 'react';

export interface Viewer {
  userId: string | null;
  email: string | null;
}

/** The signed-in reviewer, provided by App above the router (null ids in demo mode). */
export const ViewerContext = createContext<Viewer>({ userId: null, email: null });
export const useViewer = () => useContext(ViewerContext);
