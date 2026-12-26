import type { ComponentType } from "react";

/**
 * Makes a page its own loading state: `component: ListsPage, pendingComponent: loadingState(ListsPage)`.
 * The title, toolbar and column names are the real ones, and the page draws placeholders where `whileLoading` data is
 * undefined. React replaces this copy with the real page when the data arrives, which would drop typed text and close
 * an open dialog, so it takes no input until then. Everything outside the page, such as the sidebar, still does.
 */
export function loadingState(Page: ComponentType) {
  return function LoadingState() {
    return (
      <div inert aria-busy style={{ display: "contents" }}>
        <Page />
      </div>
    );
  };
}

/** Types the loader data of a page that is also its own loading state: undefined until the data arrives. */
export const whileLoading = <T,>(data: T): T | undefined => data;
