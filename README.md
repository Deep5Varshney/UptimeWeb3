# UptimeWeb3 – Decentralized Ethereum Transaction Platform

UptimeWeb3 is a decentralized application (DApp) that enables users to securely send Ethereum transactions through MetaMask while recording transaction history on the Ethereum blockchain. Built using React, Solidity, Hardhat, and Ethers.js, the platform demonstrates the integration of modern frontend technologies with smart contracts for Web3 applications.

---

# Overview

Traditional payment systems rely on centralized intermediaries for processing financial transactions.

UptimeWeb3 leverages blockchain technology to eliminate intermediaries by allowing users to directly transfer Ethereum between wallets using smart contracts deployed on the Ethereum network.

The application provides a clean user interface for connecting MetaMask, initiating transactions, and viewing transaction history in a decentralized environment.

---

# Architecture

```text
               User
                 │
                 ▼
          React Frontend
                 │
         Connect MetaMask
                 │
                 ▼
          Ethers.js Library
                 │
                 ▼
        Solidity Smart Contract
                 │
                 ▼
         Ethereum Blockchain
                 │
                 ▼
      Transaction Confirmation
```

---

# Tech Stack

| Technology | Purpose |
|------------|---------|
| React.js | Frontend Development |
| Vite | React Build Tool |
| Solidity | Smart Contract Development |
| Hardhat | Smart Contract Development & Testing |
| Ethers.js | Blockchain Interaction |
| MetaMask | Ethereum Wallet |
| Ethereum | Blockchain Network |
| Sepolia Testnet | Smart Contract Deployment |
| Tailwind CSS | UI Styling |
| Git & GitHub | Version Control |

---

# Features

- 🔗 Connect MetaMask Wallet
- 💰 Send Ethereum Transactions
- 📜 Smart Contract Integration
- ⛓️ Blockchain Transaction Recording
- 📋 Transaction History
- 🔐 Secure Wallet Authentication
- ⚡ Fast Web3 Interaction using Ethers.js
- 🌐 Decentralized Architecture
- 🎨 Responsive User Interface

---

# Smart Contract Workflow

```text
User Connects Wallet
        │
        ▼
Enter Receiver Address
        │
        ▼
Enter ETH Amount
        │
        ▼
Call Smart Contract
        │
        ▼
MetaMask Confirmation
        │
        ▼
Ethereum Transaction
        │
        ▼
Blockchain Validation
        │
        ▼
Transaction Stored
```

---

# Project Workflow

```text
React UI
     │
     ▼
Connect MetaMask
     │
     ▼
Ethers.js
     │
     ▼
Solidity Contract
     │
     ▼
Ethereum Network
     │
     ▼
Transaction Receipt
```

---

# Installation

Clone the repository

```bash
git clone https://github.com/Deep5Varshney/UptimeWeb3.git
```

Navigate into the project

```bash
cd UptimeWeb3
```

Install dependencies

```bash
npm install
```

Run the development server

```bash
npm run dev
```

---

## Smart Contract Setup

Compile contracts

```bash
npx hardhat compile
```

Deploy contract

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

Start local Hardhat node (optional)

```bash
npx hardhat node
```

---

# Usage

1. Install MetaMask.
2. Connect your wallet.
3. Switch to the Sepolia Test Network.
4. Enter the recipient wallet address.
5. Specify the ETH amount.
6. Confirm the transaction in MetaMask.
7. Wait for blockchain confirmation.
8. View transaction history.

---

# Project Structure

```text
UptimeWeb3/
│
├── client/
│   ├── src/
│   ├── components/
│   ├── context/
│   ├── assets/
│   └── package.json
│
├── smart_contract/
│   ├── contracts/
│   │      Transactions.sol
│   ├── scripts/
│   ├── artifacts/
│   ├── hardhat.config.js
│   └── package.json
│
├── README.md
└── LICENSE
```

---

# Smart Contract Features

- Ethereum Transfer
- Transaction Logging
- Wallet Verification
- Immutable Transaction Records
- Secure Blockchain Storage

---

# Web3 Features

- MetaMask Wallet Integration
- Ethereum Testnet Support
- Smart Contract Deployment
- Decentralized Payments
- Blockchain-Based Transactions
- Secure Wallet Authentication

---

# Security

- Smart Contract Validation
- Wallet-Based Authentication
- Blockchain Transaction Verification
- Immutable Ledger Storage
- No Centralized Payment Gateway

---

# Performance Highlights

- Lightweight React Frontend
- Fast Blockchain Interaction with Ethers.js
- Efficient Smart Contract Execution
- Decentralized Transaction Processing
- Responsive User Experience

---

# Future Enhancements

- Multi-Token Support (ERC-20)
- Transaction Analytics Dashboard
- NFT Marketplace Integration
- WalletConnect Support
- ENS Domain Support
- Gas Fee Estimation
- QR Code Payments
- Multi-chain Compatibility
- User Transaction Search
- Dark Mode

---

# Learning Outcomes

This project strengthened my understanding of:

- Blockchain Fundamentals
- Ethereum Ecosystem
- Solidity Smart Contracts
- Hardhat Development Environment
- Ethers.js
- MetaMask Integration
- Web3 Development
- Decentralized Applications (DApps)
- Smart Contract Deployment
- Blockchain Security

---

# Why This Project?

This project demonstrates practical experience in **Web3 development**, including smart contract development, blockchain interaction, decentralized application architecture, and secure wallet integration. It showcases the ability to build real-world blockchain applications using the Ethereum ecosystem and modern JavaScript technologies.

---
## License

This project is licensed under the MIT License.
