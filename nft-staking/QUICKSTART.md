# 🚀 Quick Start Guide

Get the NFT Staking program running in 5 minutes!

## Prerequisites Check

Before starting, verify you have:

```bash
# Check Rust
rustc --version
# Should show: rustc 1.70+ or higher

# Check Solana
solana --version
# Should show: solana-cli 1.18+ or higher

# Check Anchor
anchor --version
# Should show: anchor-cli 0.30.1 or higher

# Check Node/Yarn
node --version  # Should be 16+ or higher
yarn --version
```

If any are missing, see the [Installation](#installation) section below.

---

## 🏃 Quick Start (5 minutes)

### Step 1: Navigate to Project
```bash
cd nft-staking
```

### Step 2: Install Dependencies
```bash
yarn install
```

### Step 3: Build the Program
```bash
anchor build
```

This creates:
- `target/deploy/nft_staking.so` - Your compiled program
- `target/idl/nft_staking.json` - Interface Definition Language file

### Step 4: Get the Program ID
```bash
anchor keys list
```

Copy the program ID (looks like: `7x9F...xyz`)

### Step 5: Update Program ID

Edit TWO files:

**File 1:** `programs/nft-staking/src/lib.rs` (line 8)
```rust
declare_id!("PASTE_YOUR_PROGRAM_ID_HERE");
```

**File 2:** `Anchor.toml` (line 9 and 12)
```toml
[programs.localnet]
nft_staking = "PASTE_YOUR_PROGRAM_ID_HERE"

[programs.devnet]
nft_staking = "PASTE_YOUR_PROGRAM_ID_HERE"
```

### Step 6: Rebuild with Correct ID
```bash
anchor build
```

### Step 7: Start Local Validator
Open a NEW terminal and run:
```bash
solana-test-validator
```

Keep this running! It's your local blockchain.

### Step 8: Run Tests
In your original terminal:
```bash
anchor test --skip-local-validator
```

You should see:
```
  nft-staking
    ✔ Initializes the staking pool
    ✔ Creates a mock NFT for testing
    ✔ Stakes the NFT
    ✔ Claims rewards after some time
    ✔ Unstakes the NFT and claims final rewards
    ✔ Updates the reward rate (admin only)
    ✔ Fails to update reward rate with non-authority

  7 passing (15s)
```

### Step 9: Celebrate! 🎉

You just:
- Built a Solana program
- Deployed it locally
- Ran comprehensive tests

---

## 📖 What to Do Next

### Option 1: Learn the Code (Recommended)
Follow the structured learning path:
```bash
# Read in this order:
1. README.md          # Overview and concepts
2. LEARNING_GUIDE.md  # Detailed walkthrough
3. lib.rs             # The actual code
4. tests/nft-staking.ts  # How to use it
```

### Option 2: Modify the Program
Try simple changes:
- Change the reward rate
- Add a minimum stake time
- Add more test cases

### Option 3: Deploy to Devnet
```bash
# Configure Solana for devnet
solana config set --url devnet

# Get some SOL for testing
solana airdrop 2

# Deploy!
anchor deploy
```

---

## 🔧 Installation (If Needed)

### Install Rust
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
```

### Install Solana CLI
```bash
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Add to PATH (Linux/Mac)
echo 'export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### Install Anchor
```bash
cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.1 anchor-cli --locked
```

### Install Node.js & Yarn
```bash
# Install Node Version Manager (nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Install Node.js
nvm install 18
nvm use 18

# Install Yarn
npm install -g yarn
```

### Verify Installation
```bash
rustc --version
solana --version
anchor --version
node --version
yarn --version
```

---

## 🐛 Troubleshooting

### "anchor: command not found"
```bash
# Make sure ~/.cargo/bin is in your PATH
echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### "program ID mismatch"
You forgot to update the program ID after building! Go back to Step 5.

### Tests hang or timeout
Make sure `solana-test-validator` is running in a separate terminal.

### "unable to confirm transaction"
The validator might not be ready. Wait 10 seconds and try again.

### Anchor build fails with "error: package collision"
```bash
rm -rf target/
anchor build
```

### Can't install Anchor
Try using a specific version:
```bash
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install 0.30.1
avm use 0.30.1
```

---

## 📂 Project Structure

```
nft-staking/
├── programs/
│   └── nft-staking/
│       ├── src/
│       │   └── lib.rs          ← The Solana program (smart contract)
│       └── Cargo.toml          ← Rust dependencies
│
├── tests/
│   └── nft-staking.ts          ← Test suite
│
├── app/
│   └── example-client.ts       ← Example client code
│
├── target/                     ← Build output (generated)
│   ├── deploy/                 ← Compiled program (.so file)
│   └── idl/                    ← Interface definition
│
├── Anchor.toml                 ← Anchor config
├── Cargo.toml                  ← Workspace config
├── package.json                ← Node dependencies
├── README.md                   ← Project overview
├── LEARNING_GUIDE.md           ← Detailed learning path
└── QUICKSTART.md               ← This file
```

---

## 🎯 Learning Path

**If you're new to Solana:**
1. Run the Quick Start above ✅
2. Read `README.md` to understand what the program does
3. Follow `LEARNING_GUIDE.md` step by step
4. Try the exercises in the learning guide
5. Modify the code and experiment!

**If you're experienced with Solana:**
1. Run the Quick Start ✅
2. Read `lib.rs` directly
3. Study the PDA and CPI patterns
4. Use this as a template for your own projects

---

## 💡 Tips

- **Use VS Code** with the Rust extension for better code navigation
- **Keep the validator running** in a separate terminal while developing
- **Check logs** with `solana logs` (in another terminal)
- **Test often** - run `anchor test` after every change
- **Read error messages carefully** - Solana errors are usually informative

---

## 🆘 Getting Help

- **Discord:** Join Solana Discord (https://discord.gg/solana)
- **Stack Exchange:** https://solana.stackexchange.com/
- **Anchor Docs:** https://book.anchor-lang.com/
- **This Project:** Open an issue if you find bugs or have questions

---

## ✅ Checklist

- [ ] Installed all prerequisites
- [ ] Built the program successfully
- [ ] Updated program ID in both files
- [ ] Started local validator
- [ ] All tests passing
- [ ] Read the README.md
- [ ] Ready to start learning!

---

**Happy Learning! 🚀**

Next: Open `LEARNING_GUIDE.md` for a structured learning path!
