# Community Treasury Management DApp

A premium, production-grade Web3 Decentralized Application (DApp) built for the **Stellar network** to manage community funds, organize decentralized voting, and execute automatic grants or disbursements using **Soroban smart contracts**.

Built with a modern, developer-focused, glassmorphic dark-mode interface utilizing **Next.js 15**, **TypeScript**, **Tailwind CSS**, **StellarWalletsKit**, **Zustand**, and **React Query**.

---

## Key Features

- **Robust Multi-Wallet Integration**: Out-of-the-box support for Freighter, Albedo, Lobstr, and xBull via `StellarWalletsKit`. Includes full wallet connection states, balance polling, disconnect actions, and network detection.
- **Soroban Governance Smart Contract**: A custom Rust governance contract managing whitelisted community membership, proposal creation with target funding parameters (amounts, recipient address, asset type), member voting (Approve/Reject), and secure execution.
- **Dual-Driver Simulation Mode**: Enables 100% offline interactivity out of the box (`NEXT_PUBLIC_MOCK_BLOCKCHAIN=true`). Simulates proposal lifecycles, voting delays, user signatures, events, and balances directly in localStorage so you can test the DApp instantly without installing Rust or Cargo.
- **Visual Transaction Tracking**: Live transaction logs tracking status (Pending, Success, Failed) with dummy hashes or live Testnet explorer links (StellarExpert).
- **Live Event Feed**: Real-time event polling from the ledger/smart contract events displaying community activity logs.
- **Stellar Friendbot Integration**: Instant faucet funding link directly in the wallet dashboard for testnet addresses.

---

## Directory Structure

```
├── contracts/                  # Soroban Rust contracts Cargo workspace
│   ├── contracts/treasury/
│   │   ├── src/
│   │   │   ├── lib.rs          # Core Treasury Governance Smart Contract
│   │   │   └── test.rs         # Contract unit tests covering voting rules
│   │   └── Cargo.toml
│   └── Cargo.toml
├── scripts/
│   └── deploy.js               # Node.js script to compile & deploy WASM to Testnet
├── src/
│   ├── app/                    # Next.js App Router subpages
│   │   ├── activity/           # Live Event activity feed logs
│   │   ├── transactions/       # Transaction timeline & hash tracker
│   │   ├── treasury/           # Proposal card lists, voting panels, & deposit forms
│   │   ├── wallet/             # Stellar wallet connection details & balances
│   │   ├── layout.tsx
│   │   ├── globals.css         # Styling with glassmorphism effects & gradients
│   │   └── page.tsx            # Main dashboard showing governance statistics
│   ├── components/             # Reusable UI React Components
│   │   ├── Navbar.tsx          # Shared responsive navigation header
│   │   ├── ProposalCard.tsx    # Governance proposal voting & execution interface
│   │   ├── ProposalModal.tsx   # Dialog modal to submit new proposals
│   │   ├── providers.tsx       # Zustand & React Query wraps
│   │   └── ui/
│   │       └── Toast.tsx       # Premium toast notification system
│   ├── hooks/                  # React hooks for state sync & balance checks
│   │   ├── use-stellar-wallet.ts
│   │   └── use-treasury.ts
│   └── lib/
│       ├── stellar-client.ts   # StellarWalletsKit & RPC connection parameters
│       ├── soroban-client.ts   # Dual mock/live RPC contract read & write calls
│       └── store.ts            # Zustand global storage cache for wallet & tx logs
├── package.json
└── tsconfig.json
```

---

## Getting Started

### 1. Prerequisites
- **Node.js**: `v20.16.0` or higher
- **NPM**: `v10.8.1` or higher

### 2. Install Dependencies
In the root directory, run:
```bash
npm install --legacy-peer-deps
```

### 3. Environment Configuration
Create a `.env.local` file in the project root:
```env
# Toggle client-side simulation driver (true) or live Testnet contract (false)
NEXT_PUBLIC_MOCK_BLOCKCHAIN="true"

# Deployed Contract ID on Stellar Testnet (used when simulation is false)
NEXT_PUBLIC_CONTRACT_ID="CCDAO_TREASURY_MOCK_CONTRACT_ID"

# RPC Nodes configuration
PUBLIC_STELLAR_RPC_URL="https://soroban-testnet.stellar.org"
PUBLIC_STELLAR_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"

# Private key for deployment script (keep secure)
STELLAR_SECRET_KEY="SAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASILVER"
```

### 4. Running the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Compiling for Production Build
```bash
npm run build
```

---

## Deploying the Smart Contract to Stellar Testnet

When you have a local Rust/Cargo toolchain with the `wasm32-unknown-unknown` target configured:

1. **Compile the contract**:
   ```bash
   cd contracts
   cargo build --target wasm32-unknown-unknown --release
   ```
   This compiles the contract and generates the WASM file at `contracts/target/wasm32-unknown-unknown/release/treasury.wasm`.

2. **Configure your secret key**:
   Ensure `STELLAR_SECRET_KEY` in `.env.local` is set to an active Stellar private key. If the account is empty, the deployer script will automatically query Friendbot to fund it on Testnet.

3. **Deploy the contract**:
   In the main directory, run:
   ```bash
   node scripts/deploy.js
   ```
   The script will:
   - Upload the WASM bytecode to Testnet.
   - Instantiate the contract.
   - Call the `initialize` method with the deployer as admin, a `1 Day` voting period, and an approval threshold of `2` votes.
   - Automatically write the new `NEXT_PUBLIC_CONTRACT_ID` into your `.env.local` file.

4. **Toggle Live Mode**:
   Update `NEXT_PUBLIC_MOCK_BLOCKCHAIN="false"` in your `.env.local` to switch the frontend from the simulation layer to the live Testnet smart contract.

---

## Governance Voting Flow

The treasury contract runs on simple, secure governance rules:
1. **Whitelisted Membership**: Only whitelisted members registered in the contract can submit proposals or cast votes. (The admin is whitelisted automatically during initialization).
2. **Proposals**: Members create proposals specifying a recipient address, native XLM amount, title, and description.
3. **Voting Period**: A proposal is active for voting. Whitelisted members cast `APPROVE` or `REJECT` votes.
4. **Execution**: If the proposal receives approvals equal to or greater than the threshold before the voting period ends, any member can invoke the contract execution. The smart contract automatically transfers the requested XLM tokens from its reserves to the recipient address.
