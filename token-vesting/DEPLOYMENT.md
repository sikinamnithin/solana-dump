# Deployment Guide

## Prerequisites

Install all required tools:

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"

# Install Anchor
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install 0.30.1
avm use 0.30.1

# Install Node dependencies
npm install
```

## Build

```bash
# Build the program
anchor build

# Get the program ID
solana address -k target/deploy/token_vesting-keypair.json
```

Update `declare_id!()` in `programs/token-vesting/src/lib.rs` with your program ID, then rebuild:

```bash
anchor build
```

## Test Locally

```bash
# Start local validator
solana-test-validator

# In another terminal, run tests
anchor test --skip-local-validator
```

## Deploy to Devnet

```bash
# Configure Solana CLI for devnet
solana config set --url devnet

# Create a new keypair (or use existing)
solana-keygen new -o ~/.config/solana/devnet.json

# Set it as default
solana config set --keypair ~/.config/solana/devnet.json

# Airdrop SOL for deployment
solana airdrop 2

# Deploy
anchor deploy --provider.cluster devnet

# Verify deployment
solana program show <PROGRAM_ID> --url devnet
```

## Deploy to Mainnet

⚠️ **WARNING**: Deploying to mainnet costs real SOL and cannot be undone. Test thoroughly on devnet first!

```bash
# Configure for mainnet
solana config set --url mainnet-beta

# Set your mainnet keypair (with sufficient SOL)
solana config set --keypair ~/.config/solana/mainnet.json

# Check balance (need ~5-10 SOL for deployment)
solana balance

# Deploy
anchor deploy --provider.cluster mainnet-beta

# Verify
solana program show <PROGRAM_ID> --url mainnet-beta
```

## Upgrade Program

If you need to upgrade after deployment:

```bash
# Build with changes
anchor build

# Upgrade on devnet
anchor upgrade target/deploy/token_vesting.so \
  --program-id <PROGRAM_ID> \
  --provider.cluster devnet

# Upgrade on mainnet (be careful!)
anchor upgrade target/deploy/token_vesting.so \
  --program-id <PROGRAM_ID> \
  --provider.cluster mainnet-beta
```

## Security Checklist

Before mainnet deployment:

- [ ] All tests passing
- [ ] Security audit completed (for production use)
- [ ] Program ID updated in all places:
  - `lib.rs` declare_id!()
  - `Anchor.toml`
  - Frontend code
- [ ] Sufficient SOL for deployment (~5-10 SOL)
- [ ] Backup of all keypairs
- [ ] Tested on devnet thoroughly
- [ ] Frontend connected to correct program ID
- [ ] Error handling tested
- [ ] Edge cases covered

## Post-Deployment

1. **Verify the program:**
   ```bash
   solana program show <PROGRAM_ID>
   ```

2. **Test with small amounts first**
   - Create test vesting schedule with minimal tokens
   - Test claim functionality
   - Test revoke (if applicable)

3. **Monitor the program:**
   - Watch transactions
   - Monitor for errors
   - Have an upgrade plan ready

## Frontend Deployment

After deploying the program, update your frontend:

1. Update program ID in frontend config
2. Deploy frontend to Vercel/Netlify
3. Test with actual wallets (Phantom, Solflare)
4. Verify all instructions work correctly

## Costs

Approximate costs:

- **Devnet**: Free (use faucet)
- **Mainnet deployment**: ~5-10 SOL
- **Mainnet upgrade**: ~2-5 SOL
- **Rent exemption per account**: ~0.002 SOL

## Troubleshooting

### "Insufficient funds"
```bash
# Check balance
solana balance

# Airdrop on devnet
solana airdrop 2

# On mainnet, transfer SOL to your wallet
```

### "Program account does not exist"
- Make sure you've deployed to the correct cluster
- Verify program ID matches

### "Transaction simulation failed"
- Check account constraints
- Verify all accounts are initialized
- Ensure sufficient token balances

## Support

For issues:
- Check Anchor documentation: https://www.anchor-lang.com/
- Solana Stack Exchange: https://solana.stackexchange.com/
- Discord: Anchor/Solana Discord servers
