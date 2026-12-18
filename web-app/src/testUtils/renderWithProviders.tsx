import { createContext, ReactElement, ReactNode, useContext, useState } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, useInRouterContext } from "react-router-dom";

import { JournalProvider } from "../datastore/contexts/JournalContext";
import { ArticleProvider } from "../datastore/contexts/ArticleContext";
import { ContactProvider } from "../datastore/contexts/ContactContext";
import { QnAProvider } from "../datastore/contexts/QnAContext";

type Options = Omit<RenderOptions, "wrapper"> & { route?: string };

// Lets a test's children reach the data router below (whose routes are fixed when it's created),
// so rerender() with new children still updates what the router renders.
const RoutedChildren = createContext<ReactNode>(null);
const RoutedChildrenSlot = () => <>{useContext(RoutedChildren)}</>;

function TestDataRouter({ children }: { children: ReactNode }) {
  const [router] = useState(() => createMemoryRouter([{ path: "*", element: <RoutedChildrenSlot /> }]));
  return (
    <RoutedChildren.Provider value={children}>
      <RouterProvider router={router} />
    </RoutedChildren.Provider>
  );
}

// Outside a router, wraps the providers in a data router, so components using useBlocker (the
// unsaved-changes guard) work when a test renders them with plain render().
export function AllProviders({ children }: { children: ReactNode }) {
  const inRouter = useInRouterContext();
  const providers = <Providers>{children}</Providers>;
  return inRouter ? providers : <TestDataRouter>{providers}</TestDataRouter>;
}

function Providers({ children }: { children: ReactNode }) {
  return (
    <JournalProvider>
      <ArticleProvider>
        <ContactProvider>
          <QnAProvider>{children}</QnAProvider>
        </ContactProvider>
      </ArticleProvider>
    </JournalProvider>
  );
}

// A data router (like the real app's createBrowserRouter), so components using useBlocker work.
// Returns the router too, for tests that navigate.
export function renderWithProviders(ui: ReactElement, { route = "/", ...options }: Options = {}) {
  const router = createMemoryRouter([{ path: "*", element: <Providers>{ui}</Providers> }], {
    initialEntries: [route],
  });
  return { router, ...render(<RouterProvider router={router} />, options) };
}
