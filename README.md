# Solana Counter Tutorial

A comprehensive tutorial project for learning Solana development by building a simple counter program.

## What You'll Learn

This project demonstrates:
- **Solana Program (Smart Contract)** written in Rust using the Anchor framework
- **Client interactions** with TypeScript
- **Core Solana concepts**: Accounts, Instructions, Transactions, Rent, Signers
- **Testing** on-chain programs
- **Deployment** to local validator and devnet

## Project Structure

```
solana-test/
├── programs/
│   └── counter/
│       ├── src/
│       │   └── lib.rs          # The Solana program (smart contract)
│       ├── Cargo.toml
│       └── Xargo.toml
├── tests/
│   └── counter.ts              # Test file (also great for learning!)
├── client/
│   └── interact.ts             # Standalone client to interact with program
├── target/                     # Build output (generated)
├── Anchor.toml                 # Anchor configuration
├── Cargo.toml                  # Rust workspace config
├── package.json                # Node.js dependencies
└── README.md                   # This file
```

## Prerequisites

Before you start, install:

1. **Rust** (for writing Solana programs)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source $HOME/.cargo/env
   ```

2. **Solana CLI** (for deploying and interacting with Solana)
   ```bash
   sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
   ```

3. **Anchor** (framework for Solana development)
   ```bash
   cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
   avm install latest
   avm use latest
   ```

4. **Node.js & Yarn** (for client code)
   ```bash
   # Install Node.js from https://nodejs.org/ or use nvm
   npm install -g yarn
   ```

## Setup Instructions

### Step 1: Install Dependencies

```bash
# Install Node.js dependencies
yarn install
```

### Step 2: Configure Solana CLI

```bash
# Set to localhost for local development
solana config set --url localhost

# Create a wallet (if you don't have one)
solana-keygen new

# Check your configuration
solana config get
```

### Step 3: Start Local Validator

In a **separate terminal window**, start a local Solana validator:

```bash
solana-test-validator
```

Keep this running while you develop. It creates a local blockchain for testing.

### Step 4: Airdrop SOL to Your Wallet

You need SOL to deploy programs and pay transaction fees:

```bash
# Airdrop 2 SOL to your wallet
solana airdrop 2

# Check balance
solana balance
```

### Step 5: Build the Program

```bash
# Build the Rust program
anchor build
```

This compiles your Rust code to BPF bytecode that runs on Solana.

### Step 6: Deploy the Program

```bash
# Deploy to local validator
anchor deploy
```

This uploads your program to the blockchain and returns a Program ID.

### Step 7: Run Tests

```bash
# Run the test suite
anchor test --skip-local-validator
```

The tests demonstrate all the program's functionality.

### Step 8: Run the Client

```bash
# Run the standalone client
npm run client
```

This shows how to interact with your deployed program from TypeScript.

## Understanding the Code

### 📄 `programs/counter/src/lib.rs`

This is the Solana program (smart contract) written in Rust. Key parts:

1. **Program ID**: Unique identifier for your program
   ```rust
   declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");
   ```

2. **Instructions**: Functions users can call
   ```rust
   pub fn initialize(ctx: Context<Initialize>) -> Result<()> { ... }
   pub fn increment(ctx: Context<Increment>) -> Result<()> { ... }
   ```

3. **Account Structures**: What accounts each instruction needs
   ```rust
   #[derive(Accounts)]
   pub struct Initialize<'info> { ... }
   ```

4. **Data Structures**: What data is stored on-chain
   ```rust
   #[account]
   pub struct Counter {
       pub count: u64,
       pub authority: Pubkey,
   }
   ```

### 📄 `tests/counter.ts`

Test file that demonstrates:
- Initializing a counter
- Incrementing/decrementing
- Setting values
- Transferring authority
- Handling errors

### 📄 `client/interact.ts`

Standalone client showing:
- Connecting to Solana
- Loading a wallet
- Calling program instructions
- Fetching account data
- Subscribing to account changes

## Key Solana Concepts Explained

### 1. Accounts

Everything in Solana is an account:
- **Program Accounts**: Store executable code
- **Data Accounts**: Store data (like our Counter)
- **Wallet Accounts**: User accounts that hold SOL

### 2. Transactions & Instructions

- **Transaction**: A signed message to modify blockchain state
- **Instruction**: A call to a specific program function
- One transaction can have multiple instructions

### 3. Rent

Accounts require SOL to stay on-chain (called "rent"). If you deposit enough SOL (about 2 years of rent), the account becomes "rent-exempt" and stays forever.

### 4. Signers

Transactions must be signed by:
- The wallet paying for fees
- Any new accounts being created
- Anyone who needs to authorize an action

### 5. Program Derived Addresses (PDAs)

Special accounts owned by programs (not shown in this basic example). Used for deterministic account addresses.

### 6. Serialization

Data is serialized to binary format:
- Anchor uses Borsh serialization
- First 8 bytes are a "discriminator" (account type ID)

## Common Commands

```bash
# Build the program
anchor build

# Deploy to local validator
anchor deploy

# Run tests
anchor test --skip-local-validator

# Deploy to devnet (after switching network)
solana config set --url devnet
solana airdrop 2 --url devnet
anchor deploy --provider.cluster devnet

# Check program ID
anchor keys list

# View program logs
solana logs

# Check account data
solana account <ACCOUNT_ADDRESS>
```

## Modifying the Code

Try these exercises to learn:

1. **Add a new instruction**: Create a `reset()` function that sets count to 0
2. **Add validation**: Prevent the counter from going above 100
3. **Add a field**: Store the number of times incremented/decremented
4. **Multiple counters**: Allow each user to have multiple named counters
5. **Events**: Emit events when counter changes (use Anchor events)

## Troubleshooting

### "Error: Account not found"
- Make sure the local validator is running
- Deploy your program first with `anchor deploy`

### "Error: Insufficient funds"
- Airdrop more SOL: `solana airdrop 2`

### "Error: Program ID mismatch"
- Run `anchor keys list` to get your program ID
- Update `declare_id!()` in `lib.rs`
- Rebuild: `anchor build`

### "RPC connection error"
- Check if local validator is running: `solana-test-validator`
- Verify URL: `solana config get`

## Next Steps

After mastering this counter program:

1. **Learn PDAs**: Build a program using Program Derived Addresses
2. **Cross-Program Invocation**: Call other programs from your program
3. **Token Program**: Create and manage SPL tokens
4. **NFTs**: Build an NFT minting program
5. **DeFi**: Create a simple DEX or lending protocol

## Resources

- [Solana Documentation](https://docs.solana.com/)
- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Cookbook](https://solanacookbook.com/)
- [Solana Stack Exchange](https://solana.stackexchange.com/)
- [Anchor Examples](https://github.com/coral-xyz/anchor/tree/master/tests)

## File-by-File Learning Guide

### Start Here
1. Read `programs/counter/src/lib.rs` - The core program
2. Read `tests/counter.ts` - See how to interact with it
3. Run `anchor test --skip-local-validator` - Watch it work
4. Modify the program - Add a new function
5. Read `client/interact.ts` - Standalone client example

### Experiment
- Change the counter to start at 10 instead of 0
- Add a `multiply()` instruction
- Add a `description` field to the Counter struct
- Create two counters in the test file

## Understanding Anchor Macros

Anchor uses Rust macros to reduce boilerplate:

- `#[program]` - Marks the module with your instructions
- `#[derive(Accounts)]` - Validates accounts for instructions
- `#[account]` - Marks a struct as on-chain data
- `#[error_code]` - Defines custom errors

These macros generate a lot of code behind the scenes!

## Cost of Operations

On mainnet (real money):
- **Program deployment**: ~2-5 SOL (one-time)
- **Creating a counter account**: ~0.001 SOL (rent-exempt minimum)
- **Transaction fee**: ~0.000005 SOL per transaction

On devnet and localnet: FREE (test SOL)

---

**Happy Learning!** 🚀

Modify the code, break things, fix them, and you'll understand Solana deeply!
