import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type Ctx = {
  contractAddress: string;
  setContractAddress: (v: string) => void;
};

const ContractAddressContext = createContext<Ctx | null>(null);

export function ContractAddressProvider({ children }: { children: ReactNode }) {
  const [contractAddress, setContractAddress] = useState("");
  const value = useMemo(
    () => ({ contractAddress, setContractAddress }),
    [contractAddress]
  );
  return (
    <ContractAddressContext.Provider value={value}>
      {children}
    </ContractAddressContext.Provider>
  );
}

export function useContractAddress() {
  const ctx = useContext(ContractAddressContext);
  if (!ctx) throw new Error("useContractAddress must be used within ContractAddressProvider");
  return ctx;
}
