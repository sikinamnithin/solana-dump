#!/bin/bash

# Development workflow script
# This script automates the build-deploy-test cycle

set -e

echo "====================================="
echo "Solana Counter - Development Script"
echo "====================================="
echo ""

# Check if validator is running
echo "Checking if local validator is running..."
if ! solana cluster-version &> /dev/null; then
    echo "❌ Local validator is not running!"
    echo "Start it with: solana-test-validator"
    exit 1
else
    echo "✓ Validator is running"
fi

# Check balance
echo "Checking wallet balance..."
BALANCE=$(solana balance | awk '{print $1}')
echo "Balance: $BALANCE SOL"

if (( $(echo "$BALANCE < 1" | bc -l) )); then
    echo "⚠️  Low balance, airdropping 2 SOL..."
    solana airdrop 2
fi

echo ""
echo "====================================="
echo "Building program..."
echo "====================================="
anchor build

echo ""
echo "====================================="
echo "Deploying program..."
echo "====================================="
anchor deploy

echo ""
echo "====================================="
echo "Running tests..."
echo "====================================="
anchor test --skip-local-validator

echo ""
echo "====================================="
echo "✓ Development cycle complete!"
echo "====================================="
echo ""
echo "Your program is deployed and tested."
echo "Run 'npm run client' to interact with it."
echo ""
