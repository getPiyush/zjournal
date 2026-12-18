import { isRouteErrorResponse, useRouteError } from "react-router-dom";

export default function RouteErrorBoundary() {
  const error = useRouteError();

  const message = isRouteErrorResponse(error)
    ? (error.data as string) || error.statusText
    : error instanceof Error
      ? error.message
      : "Something went wrong.";

  return (
    <div className="pz:container" role="alert">
      <h2>Something went wrong</h2>
      <p>{message}</p>
    </div>
  );
}
