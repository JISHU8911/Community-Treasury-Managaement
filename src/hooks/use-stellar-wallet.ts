import { useCallback } from "react";
import { getStellarKit, HORIZON_URL } from "../lib/stellar-client";
import { useTreasuryStore } from "../lib/store";
import { checkMemberStatus } from "../lib/soroban-client";

export const useStellarWallet = () => {
  const store = useTreasuryStore();

  const queryBalanceAndPermissions = useCallback(async (address: string) => {
    try {
      // 1. Fetch balance from Horizon
      const res = await fetch(`${HORIZON_URL}/accounts/${address}`);
      if (res.status === 404) {
        // Account exists but is unfunded on Testnet
        useTreasuryStore.setState({
          balance: "0.00000 (Unfunded)",
          error: "Your account is not funded on Stellar Testnet. Please fund it via Friendbot.",
        });
        return;
      }
      
      const data = await res.json();
      const nativeBal = data.balances?.find((b: any) => b.asset_type === "native");
      const balanceStr = nativeBal ? parseFloat(nativeBal.balance).toFixed(4) : "0.0000";
      
      // Update balance
      useTreasuryStore.setState({ balance: balanceStr });
    } catch (err) {
      console.error("Failed to query Horizon balance:", err);
    }
  }, []);

  const connect = useCallback(async () => {
    store.setConnecting(true);
    store.setError(null);
    const kit = getStellarKit();

    try {
      await kit.openModal({
        onWalletSelected: async (option) => {
          try {
            kit.setWallet(option.id);
            const { address } = await kit.getAddress();
            
            if (!address) {
              throw new Error("No address was returned from the wallet.");
            }

            store.setWallet(address, option.id);
            
            // Check if member is whitelisted
            const isMember = await checkMemberStatus(address);
            if (!isMember) {
              // Add to store's warning but don't disconnect
              console.log("Account is connected but not registered in this community treasury.");
            }

            await queryBalanceAndPermissions(address);
          } catch (err: any) {
            console.error("Wallet connection callback error:", err);
            
            // Error handling: Rejected / Not installed
            let friendlyError = "Failed to connect wallet.";
            if (err?.message?.includes("User rejected") || err?.message?.includes("declined")) {
              friendlyError = "Connection request was rejected by the user.";
            } else if (err?.message?.includes("install") || err?.message?.includes("not found")) {
              friendlyError = `${option.name} extension was not found. Please install the wallet extension.`;
            } else {
              friendlyError = err?.message || friendlyError;
            }
            store.setError(friendlyError);
            store.setConnecting(false);
          }
        },
      });
    } catch (err: any) {
      console.error("Failed to open wallet kit modal:", err);
      store.setError(err?.message || "Failed to open wallet selection modal.");
      store.setConnecting(false);
    }
  }, [store, queryBalanceAndPermissions]);

  const connectMock = useCallback(() => {
    store.setWallet("GAYD2A4BQCXQ3W2SPKNSHEJEXHOS2P7D6UOSZOH7N6E4NOHGOW3REDAO", "mock-wallet");
    store.setBalance("25000.0000");
    store.addToast({
      title: "Simulation Connected",
      description: "Logged in as whitelisted community member GAYD2A...REDAO.",
      type: "success",
    });
  }, [store]);

  const disconnect = useCallback(() => {
    store.clearWallet();
  }, [store]);

  return {
    address: store.address,
    walletId: store.walletId,
    balance: store.balance,
    network: store.network,
    isConnecting: store.isConnecting,
    error: store.error,
    connect,
    connectMock,
    disconnect,
    refreshBalance: () => store.address && queryBalanceAndPermissions(store.address),
  };
};
