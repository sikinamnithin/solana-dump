#!/bin/bash

# Token Vesting Platform - Setup Script
# Run this to install dependencies and prepare for deployment

set -e

echo "🚀 Token Vesting Platform - Setup Script"
echo "=========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Step 1: Check Rust
echo "1️⃣  Checking Rust installation..."
if command_exists rustc; then
    echo -e "${GREEN}✓ Rust is installed: $(rustc --version)${NC}"
else
    echo -e "${YELLOW}⚠ Rust not found. Installing...${NC}"
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
    source $HOME/.cargo/env
    echo -e "${GREEN}✓ Rust installed${NC}"
fi

# Step 2: Check Solana CLI
echo ""
echo "2️⃣  Checking Solana CLI..."
if command_exists solana; then
    echo -e "${GREEN}✓ Solana CLI is installed: $(solana --version)${NC}"
else
    echo -e "${YELLOW}⚠ Solana CLI not found.${NC}"
    echo "Please install manually:"
    echo "  sh -c \"\$(curl -sSfL https://release.solana.com/v1.18.22/install)\""
    echo "  export PATH=\"\$HOME/.local/share/solana/install/active_release/bin:\$PATH\""
    exit 1
fi

# Step 3: Check Anchor
echo ""
echo "3️⃣  Checking Anchor..."
if command_exists anchor; then
    echo -e "${GREEN}✓ Anchor is installed: $(anchor --version)${NC}"
else
    echo -e "${YELLOW}⚠ Anchor not found.${NC}"
    echo "Please install manually:"
    echo "  cargo install --git https://github.com/coral-xyz/anchor avm --locked --force"
    echo "  avm install 0.30.1"
    echo "  avm use 0.30.1"
    exit 1
fi

# Step 4: Check Node.js
echo ""
echo "4️⃣  Checking Node.js..."
if command_exists node; then
    echo -e "${GREEN}✓ Node.js is installed: $(node --version)${NC}"
else
    echo -e "${RED}✗ Node.js not found. Please install Node.js 18+${NC}"
    exit 1
fi

# Step 5: Install npm dependencies
echo ""
echo "5️⃣  Installing npm dependencies..."
npm install
echo -e "${GREEN}✓ Dependencies installed${NC}"

# Step 6: Configure Solana for devnet
echo ""
echo "6️⃣  Configuring Solana for devnet..."
solana config set --url devnet
echo -e "${GREEN}✓ Configured for devnet${NC}"

# Step 7: Check/create keypair
echo ""
echo "7️⃣  Checking keypair..."
KEYPAIR_PATH="$HOME/.config/solana/devnet.json"
if [ -f "$KEYPAIR_PATH" ]; then
    echo -e "${GREEN}✓ Keypair exists at $KEYPAIR_PATH${NC}"
else
    echo -e "${YELLOW}⚠ Creating new keypair...${NC}"
    mkdir -p "$HOME/.config/solana"
    solana-keygen new --outfile "$KEYPAIR_PATH" --no-bip39-passphrase
fi

solana config set --keypair "$KEYPAIR_PATH"
WALLET_ADDRESS=$(solana address)
echo -e "${GREEN}✓ Wallet address: $WALLET_ADDRESS${NC}"

# Step 8: Check balance
echo ""
echo "8️⃣  Checking devnet SOL balance..."
BALANCE=$(solana balance | awk '{print $1}')
echo "Current balance: $BALANCE SOL"

if (( $(echo "$BALANCE < 5" | bc -l) )); then
    echo -e "${YELLOW}⚠ Insufficient balance for deployment (need ~5 SOL)${NC}"
    echo "Requesting airdrop..."

    for i in {1..3}; do
        echo "  Airdrop attempt $i..."
        solana airdrop 2 || true
        sleep 2
    done

    BALANCE=$(solana balance | awk '{print $1}')
    echo "New balance: $BALANCE SOL"

    if (( $(echo "$BALANCE < 5" | bc -l) )); then
        echo -e "${YELLOW}⚠ Still need more SOL. Use the faucet: https://faucet.solana.com/${NC}"
        echo "Your address: $WALLET_ADDRESS"
    fi
else
    echo -e "${GREEN}✓ Sufficient balance${NC}"
fi

# Step 9: Build
echo ""
echo "9️⃣  Building program..."
anchor build
echo -e "${GREEN}✓ Build complete${NC}"

# Step 10: Get program ID
echo ""
echo "🔟 Getting program ID..."
PROGRAM_ID=$(solana address -k target/deploy/token_vesting-keypair.json)
echo -e "${GREEN}✓ Program ID: $PROGRAM_ID${NC}"

echo ""
echo "=========================================="
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "📝 IMPORTANT: Update your program ID in these files:"
echo "   1. programs/token-vesting/src/lib.rs"
echo "      declare_id!(\"$PROGRAM_ID\");"
echo ""
echo "   2. Anchor.toml"
echo "      [programs.localnet]"
echo "      token_vesting = \"$PROGRAM_ID\""
echo "      [programs.devnet]"
echo "      token_vesting = \"$PROGRAM_ID\""
echo ""
echo "Then run:"
echo "   anchor build          # Rebuild with new ID"
echo "   anchor deploy --provider.cluster devnet   # Deploy to devnet"
echo ""
echo "📚 See SETUP.md for detailed documentation"
echo "=========================================="
