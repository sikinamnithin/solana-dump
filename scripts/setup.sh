#!/bin/bash

# Setup script for Solana Counter Tutorial
# This script helps you set up your development environment

set -e

echo "====================================="
echo "Solana Counter - Setup Script"
echo "====================================="
echo ""

# Check if Rust is installed
echo "Checking Rust installation..."
if ! command -v rustc &> /dev/null; then
    echo "❌ Rust is not installed"
    echo "Install with: curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh"
    exit 1
else
    echo "✓ Rust is installed: $(rustc --version)"
fi

# Check if Solana is installed
echo "Checking Solana CLI..."
if ! command -v solana &> /dev/null; then
    echo "❌ Solana CLI is not installed"
    echo "Install with: sh -c \"\$(curl -sSfL https://release.solana.com/stable/install)\""
    exit 1
else
    echo "✓ Solana CLI is installed: $(solana --version)"
fi

# Check if Anchor is installed
echo "Checking Anchor..."
if ! command -v anchor &> /dev/null; then
    echo "❌ Anchor is not installed"
    echo "Install with:"
    echo "  cargo install --git https://github.com/coral-xyz/anchor avm --locked --force"
    echo "  avm install latest"
    echo "  avm use latest"
    exit 1
else
    echo "✓ Anchor is installed: $(anchor --version)"
fi

# Check if Node.js is installed
echo "Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    echo "Install from: https://nodejs.org/"
    exit 1
else
    echo "✓ Node.js is installed: $(node --version)"
fi

# Check if Yarn is installed
echo "Checking Yarn..."
if ! command -v yarn &> /dev/null; then
    echo "⚠️  Yarn is not installed, installing..."
    npm install -g yarn
else
    echo "✓ Yarn is installed: $(yarn --version)"
fi

echo ""
echo "====================================="
echo "Installing dependencies..."
echo "====================================="

# Install Node.js dependencies
yarn install

echo ""
echo "====================================="
echo "Configuring Solana CLI..."
echo "====================================="

# Set to localhost
echo "Setting cluster to localhost..."
solana config set --url localhost

# Create wallet if it doesn't exist
if [ ! -f ~/.config/solana/id.json ]; then
    echo "Creating new wallet..."
    solana-keygen new --no-bip39-passphrase
else
    echo "✓ Wallet already exists"
fi

# Show configuration
echo ""
echo "Current Solana configuration:"
solana config get

echo ""
echo "====================================="
echo "✓ Setup Complete!"
echo "====================================="
echo ""
echo "Next steps:"
echo "1. Start local validator in a new terminal:"
echo "   solana-test-validator"
echo ""
echo "2. Airdrop SOL to your wallet:"
echo "   solana airdrop 2"
echo ""
echo "3. Build the program:"
echo "   anchor build"
echo ""
echo "4. Deploy the program:"
echo "   anchor deploy"
echo ""
echo "5. Run tests:"
echo "   anchor test --skip-local-validator"
echo ""
