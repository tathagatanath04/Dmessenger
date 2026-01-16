# DMessenger 📨

> **Zero servers. Zero surveillance. Just you and the blockchain.**

DMessenger is a decentralized chat application built on the Ethereum blockchain. It allows users to register usernames, send friend requests, and chat privately without relying on centralized messaging servers.

![Status](https://img.shields.io/badge/Status-Active-green)
![Tech](https://img.shields.io/badge/Blockchain-Ethereum%2FHardhat-blue)

## ✨ Features

-   **Wallet Authentication**: Secure login using MetaMask (via RainbowKit/Wagmi).
-   **Decentralized Registry**: Map your wallet address to a readable username on-chain.
-   **Friend System**: Send and accept friend requests via smart contract events.
-   **Real-time Chat**: Messages are synced instantly using blockchain event listeners.
-   **Smart UI**:
    -   Auto-scrolling chat window.
    -   **Unread Message Counters** (persisted locally).
    -   Real-time online/status updates.
-   **Local Development**: Fully automated local deployment with Hardhat.

## 🛠️ Tech Stack

-   **Frontend**: [Next.js 14](https://nextjs.org/) (App Router), TypeScript, Tailwind CSS.
-   **Web3 Integration**: [Wagmi](https://wagmi.sh/), [Viem](https://viem.sh/), [RainbowKit](https://www.rainbowkit.com/).
-   **Smart Contracts**: Solidity (v0.8.19), Hardhat.
-   **Local Environment**: Hardhat Network.

## 🚀 Getting Started

Follow these steps to run the application locally.

### Prerequisites
-   [Node.js](https://nodejs.org/) (v18 or higher)
-   [MetaMask](https://metamask.io/) browser extension

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/dmessenger.git
    cd dmessenger
    ```

2.  **Install Root Dependencies** (Hardhat & Scripts)
    ```bash
    npm install
    ```

3.  **Install Client Dependencies** (Frontend)
    ```bash
    cd client
    npm install
    cd ..
    ```

### Running the App

We've provided a PowerShell script to automate the entire startup process (Node + Deploy + Frontend).

1.  **Run the Startup Script**
    ```powershell
    .\start_app.ps1
    ```
    *This script will:*
    *   Start a local Hardhat JSON-RPC node.
    *   Deploy the `UserRegistry` and `Chat` contracts.
    *   Update `client/config/contracts.ts` with the new addresses.
    *   Start the Next.js frontend at `http://localhost:3000`.

### MetaMask Setup (Localhost)

To interact with the app locally, you need to use the specialized **Hardhat Test Accounts** (since they have pre-funded fake ETH).

1.  Open MetaMask and switch the network to **Localhost 8545**.
2.  **Import Account**:
    -   Click the account icon -> Import Account.
    -   Paste one of the Hardhat Private Keys (displayed in the terminal when the node starts).
    -   **Example Key**: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` (Account #0)

## 📂 Project Structure

```
dmessenger/
├── contracts/          # Solidity smart contracts (Chat.sol, UserRegistry.sol)
├── scripts/            # Deployment and maintenance scripts
├── test/               # Hardhat tests
├── client/             # Next.js Frontend application
│   ├── app/            # App Router pages
│   ├── components/     # React Components (ChatInterface, etc.)
│   ├── hooks/          # Custom Web3 hooks (useChat, useUserRegistry)
│   └── config/         # Contract addresses and Wagmi config
└── hardhat.config.js   # Hardhat configuration
```

## 📜 License

This project is open source and available under the [MIT License](LICENSE).
