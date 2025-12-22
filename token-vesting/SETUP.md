# Setup and Deployment Guide

## Prerequisites Installation

### 1. Install Rust (if not already installed)

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
rustc --version  # Verify installation
```

### 2. Install Solana CLI

```bash
sh -c "$(curl -sSfL https://release.solana.com/v1.18.22/install)"

# Add to PATH
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"

# Verify
solana --version
```

### 3. Install Anchor

```bash
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install 0.30.1
avm use 0.30.1

# Verify
anchor --version
```

### 4. Install Node.js (if not installed)

```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18

# Verify
node --version
npm --version
```

---

## Build and Deploy Steps

### Step 1: Install Dependencies

```bash
cd token-vesting
npm install
```

### Step 2: Build the Program

```bash
anchor build
```

This will:
- Compile your Rust program
- Generate TypeScript types
- Create the program binary in `target/deploy/`

### Step 3: Get Your Program ID

```bash
solana address -k target/deploy/token_vesting-keypair.json
```

**Copy this address!** It's your program ID.

### Step 4: Update Program ID in Code

Open `programs/token-vesting/src/lib.rs` and update:

```rust
declare_id!("YOUR_PROGRAM_ID_HERE");
```

Also update `Anchor.toml`:

```toml
[programs.localnet]
token_vesting = "YOUR_PROGRAM_ID_HERE"

[programs.devnet]
token_vesting = "YOUR_PROGRAM_ID_HERE"
```

### Step 5: Rebuild with New Program ID

```bash
anchor build
```

### Step 6: Configure Solana for Devnet

```bash
# Set cluster to devnet
solana config set --url devnet

# Create a new keypair for devnet (or use existing)
solana-keygen new --outfile ~/.config/solana/devnet.json

# Set as default keypair
solana config set --keypair ~/.config/solana/devnet.json

# Check your address
solana address

# Check balance
solana balance
```

### Step 7: Get Devnet SOL (Airdrop)

```bash
# Request airdrop (2 SOL at a time)
solana airdrop 2

# Check balance
solana balance

# You need ~5 SOL for deployment, so airdrop multiple times if needed
solana airdrop 2
solana airdrop 2
```

**Note:** If airdrop fails (rate limited), use the [Solana Faucet](https://faucet.solana.com/)

### Step 8: Deploy to Devnet

```bash
anchor deploy --provider.cluster devnet
```

This will:
- Upload your program to devnet
- Initialize the program account
- Cost ~3-5 SOL in rent

### Step 9: Verify Deployment

```bash
# Check program exists
solana program show <YOUR_PROGRAM_ID> --url devnet

# Should show:
# - Program ID
# - Owner
# - ProgramData Address
# - Authority
# - Last Deployed Slot
# - Data Length
```

---

## Testing on Devnet

### Option 1: Update Tests for Devnet

In `Anchor.toml`, change:

```toml
[provider]
cluster = "devnet"  # Changed from "Localnet"
wallet = "~/.config/solana/devnet.json"
```

Then run:

```bash
anchor test --skip-local-validator
```

### Option 2: Manual Testing with Solana Playground

1. Go to https://beta.solpg.io
2. Import your program
3. Build and deploy
4. Test instructions manually

### Option 3: Create a Simple Test Script

Create `scripts/test-devnet.ts`:

```typescript
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { TokenVesting } from "../target/types/token_vesting";

async function main() {
  // Configure for devnet
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.TokenVesting as Program<TokenVesting>;

  console.log("Program ID:", program.programId.toString());
  console.log("Connected to devnet!");

  // Add your test logic here
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
```

Run with:
```bash
anchor run test-devnet
```

---

## Common Issues and Solutions

### Issue: "Insufficient funds"

**Solution:**
```bash
solana balance
solana airdrop 2
```

### Issue: "Program account does not exist"

**Solution:** Make sure you:
1. Built the program (`anchor build`)
2. Updated the program ID in code
3. Rebuilt after updating ID
4. Deployed to the correct cluster

### Issue: "Transaction simulation failed"

**Solution:** Check:
- All accounts are initialized
- Correct account ownership
- Sufficient token balances
- Clock/time requirements

### Issue: Airdrop fails (rate limited)

**Solution:** Use the [web faucet](https://faucet.solana.com/) instead

### Issue: "anchor: command not found"

**Solution:**
```bash
# Add to PATH
export PATH="$HOME/.cargo/bin:$PATH"
source ~/.bashrc  # or ~/.zshrc
```

---

## Quick Reference Commands

```bash
# Check Solana config
solana config get

# Check balance
solana balance

# Check program
solana program show <PROGRAM_ID>

# Build
anchor build

# Test locally
anchor test

# Test on devnet
anchor test --skip-local-validator

# Deploy
anchor deploy --provider.cluster devnet

# Upgrade (after changes)
anchor upgrade target/deploy/token_vesting.so \
  --program-id <PROGRAM_ID> \
  --provider.cluster devnet
```

---

## Next Steps After Deployment

1. ✅ Program deployed on devnet
2. 📝 Note your program ID
3. 🧪 Test with small amounts first
4. 🎨 Build the frontend
5. 🔗 Connect frontend to devnet
6. 🚀 Consider mainnet deployment (after thorough testing)

---

## Useful Links

- [Solana Faucet](https://faucet.solana.com/)
- [Solana Explorer (Devnet)](https://explorer.solana.com/?cluster=devnet)
- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Cookbook](https://solanacookbook.com/)

---

## Cost Estimates

- **Devnet:** Free (use faucet)
- **Mainnet deployment:** ~5-10 SOL
- **Mainnet upgrade:** ~2-5 SOL
- **Account rent:** Refundable when closed
