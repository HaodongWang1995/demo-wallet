import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ContractAddressProvider } from "./context/ContractAddressContext";
import { Web3Provider } from "./context/Web3Context";
import "./global.css";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Web3Provider>
        <ContractAddressProvider>
          <App />
        </ContractAddressProvider>
      </Web3Provider>
    </QueryClientProvider>
  </StrictMode>
);
