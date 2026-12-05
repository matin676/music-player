import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErrorBoundary, FallbackProps } from "react-error-boundary";
import App from "./App";

const queryClient = new QueryClient();

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-white p-6 bg-red-900/20 rounded-xl border border-red-500/50">
      <h2 className="text-xl font-bold mb-4 text-red-400">Application Error</h2>
      <pre className="text-sm bg-black/50 p-4 rounded overflow-auto max-w-full text-red-200">
        {error instanceof Error ? error.message : String(error)}
      </pre>
      <button 
        onClick={resetErrorBoundary}
        className="mt-6 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
