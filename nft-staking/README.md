# 🎨 NFT Staking Platform

A complete Solana program that allows users to stake their NFTs and earn reward tokens over time.

## 📚 What You'll Learn

This project demonstrates advanced Solana/Anchor concepts:

1. **Program Derived Addresses (PDAs)** - Deterministic account addresses
2. **Cross-Program Invocations (CPIs)** - Calling other Solana programs
3. **Token Operations** - Transfers, minting, associated token accounts
4. **Time-based Logic** - Calculating rewards based on elapsed time
5. **Access Control** - Admin-only functions
6. **Account Validation** - Using constraints to ensure security
7. **NFT Handling** - Working with SPL tokens as NFTs

## 🎯 Features

- ✅ Stake NFTs to earn rewards
- ✅ Time-based reward calculation (tokens per second)
- ✅ Claim rewards without unstaking
- ✅ Unstake NFTs and auto-claim final rewards
- ✅ Admin can update reward rates
- ✅ Support for multiple users
- ✅ Secure escrow mechanism

## 🏗️ Project Structure

```
nft-staking/
├── programs/
│   └── nft-staking/
│       ├── src/
│       │   └── lib.rs          # Main program code
│       └── Cargo.toml
├── tests/
│   └── nft-staking.ts          # Comprehensive tests
├── Anchor.toml                 # Anchor configuration
└── README.md                   # This file
```

## 🔑 Key Concepts Explained

### 1. Program Derived Addresses (PDAs)

PDAs are accounts controlled by the program (not by private keys). They're derived deterministically from seeds:

```rust
// Pool PDA - derived from authority
seeds = [b"pool", authority.key().as_ref()]

// User Stake PDA - unique per user + pool + NFT
seeds = [b"user-stake", user.key(), pool.key(), nft_mint.key()]
```

**Why use PDAs?**
- The program can "sign" transactions (for transferring NFTs back to users)
- Deterministic addresses (always find the same account with same seeds)
- No private key needed

### 2. Cross-Program Invocations (CPIs)

The staking program calls the Token program to:
- Transfer NFTs (stake/unstake)
- Mint reward tokens

```rust
// Example: Minting rewards via CPI
let cpi_accounts = MintTo {
    mint: reward_mint.to_account_info(),
    to: user_reward_account.to_account_info(),
    authority: pool.to_account_info(), // PDA is authority!
};
let cpi_ctx = CpiContext::new_with_signer(program, cpi_accounts, signer_seeds);
token::mint_to(cpi_ctx, amount)?;
```

The `new_with_signer` uses PDA seeds to prove the program has authority.

### 3. Time-Based Rewards

```rust
// Calculate elapsed time
let time_elapsed = current_time - last_claim_time;

// Calculate rewards
let rewards = time_elapsed * reward_rate_per_second;
```

Uses Solana's `Clock` sysvar to get the current Unix timestamp.

### 4. Account Structure

#### StakingPool
```rust
pub struct StakingPool {
    authority: Pubkey,              // Admin
    reward_mint: Pubkey,            // Reward token
    reward_rate_per_second: u64,   // Tokens per second
    total_staked: u64,              // Stats
    bump: u8,                       // PDA bump
}
```

#### UserStake
```rust
pub struct UserStake {
    user: Pubkey,           // Who staked
    pool: Pubkey,           // Which pool
    nft_mint: Pubkey,       // Which NFT
    stake_time: i64,        // When staked
    last_claim_time: i64,   // Last reward claim
    stake_count: u64,       // Number staked
}
```

## 🚀 How It Works

### Flow Diagram

```
┌─────────────┐
│    User     │
│ (has NFT)   │
└──────┬──────┘
       │
       │ 1. Stake NFT
       ↓
┌─────────────────────────────┐
│   Staking Program           │
│                             │
│  ┌──────────────┐          │
│  │ Vault (PDA)  │          │
│  │  holds NFT   │          │
│  └──────────────┘          │
│                             │
│  ┌──────────────┐          │
│  │  User Stake  │          │
│  │   (record)   │          │
│  └──────────────┘          │
└─────────────────────────────┘
       │
       │ 2. Time passes...
       │
       │ 3. Claim/Unstake
       ↓
┌─────────────┐
│    User     │
│ (+ rewards) │
│ (+ NFT)     │
└─────────────┘
```

### Step-by-Step Process

#### Initialize Pool (Once)
```typescript
await program.methods
  .initializePool(rewardRate, bump)
  .accounts({
    pool: poolPda,
    rewardMint: rewardMint,
    authority: admin.publicKey,
  })
  .rpc();
```

Creates the pool configuration. The pool PDA becomes the mint authority for reward tokens.

#### Stake NFT
```typescript
await program.methods
  .stakeNft()
  .accounts({
    pool: poolPda,
    userStake: userStakePda,
    nftMint: nftMint,
    userNftAccount: userNftAccount,
    vaultNftAccount: vaultNftAccount,
    user: user.publicKey,
  })
  .signers([user])
  .rpc();
```

1. Transfers NFT from user → vault (escrow)
2. Creates/updates user stake record
3. Records stake time

#### Claim Rewards
```typescript
await program.methods
  .claimRewards()
  .accounts({
    pool: poolPda,
    userStake: userStakePda,
    rewardMint: rewardMint,
    userRewardAccount: userRewardAccount,
    user: user.publicKey,
  })
  .signers([user])
  .rpc();
```

1. Calculates: `rewards = (now - last_claim) * rate`
2. Mints reward tokens to user
3. Updates `last_claim_time`

#### Unstake NFT
```typescript
await program.methods
  .unstakeNft()
  .accounts({
    pool: poolPda,
    userStake: userStakePda,
    nftMint: nftMint,
    userNftAccount: userNftAccount,
    vaultNftAccount: vaultNftAccount,
    rewardMint: rewardMint,
    userRewardAccount: userRewardAccount,
    user: user.publicKey,
  })
  .signers([user])
  .rpc();
```

1. Claims any pending rewards
2. Transfers NFT from vault → user
3. Updates stake count

## 🛠️ Setup & Installation

### Prerequisites
```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Install Anchor (version 0.30.1)
cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.1 anchor-cli
```

### Build the Program
```bash
cd nft-staking

# Install dependencies
yarn install

# Build the program
anchor build

# Get the program ID
anchor keys list
```

### Update Program ID

1. Copy the program ID from `anchor keys list`
2. Update in two places:
   - `programs/nft-staking/src/lib.rs` - `declare_id!("...")`
   - `Anchor.toml` - under `[programs.localnet]`

3. Rebuild:
```bash
anchor build
```

### Run Tests
```bash
# Start local validator (in separate terminal)
solana-test-validator

# Run tests
anchor test --skip-local-validator
```

## 📖 Learning Path

### 1. Start with lib.rs
Read `programs/nft-staking/src/lib.rs` from top to bottom. It's heavily commented with explanations.

**Focus areas:**
- How PDAs are defined in account structs
- How CPIs are used for token operations
- Time-based reward calculation logic
- Account validation constraints

### 2. Study the Tests
Read `tests/nft-staking.ts` to see how to interact with the program.

**Key learnings:**
- How to derive PDAs in TypeScript
- How to call program instructions
- How to verify results

### 3. Experiment
Try modifying the program:
- Add a minimum stake time (e.g., can't unstake for 1 day)
- Implement boosted rewards for rare NFTs
- Add a reward pool cap (limited total rewards)
- Support staking multiple NFTs per user

## 🔒 Security Considerations

This program includes several security measures:

✅ **PDA Authority** - Only the program can transfer NFTs from vault
✅ **Ownership Checks** - Verifies user owns NFT before staking
✅ **Constraint Validation** - Anchor constraints prevent invalid accounts
✅ **Checked Math** - Uses `checked_mul`, `checked_sub` to prevent overflow
✅ **NFT Verification** - Ensures correct NFT is unstaked

**Note:** This is an educational project. For production use, consider:
- Professional security audit
- Reward pool funding mechanism (not unlimited minting)
- Collection verification (only allow specific NFT collections)
- Emergency pause/withdraw functions
- Overflow protection for large time periods

## 🎓 Key Takeaways

After studying this project, you should understand:

1. **PDAs** - How to derive them and why they're useful
2. **CPIs** - How programs call other programs
3. **Token Operations** - Transfers, minting, ATAs
4. **Time Logic** - Using Solana's Clock for time-based features
5. **Account Design** - Structuring on-chain data efficiently
6. **Access Control** - Implementing admin functions
7. **Testing** - Writing comprehensive integration tests

## 🚧 Potential Enhancements

For learning or production use, consider adding:

### Beginner Enhancements
- [ ] View function to calculate pending rewards (without claiming)
- [ ] Event emission for indexing
- [ ] Better error messages

### Intermediate Enhancements
- [ ] Support for multiple NFTs per user (dynamic arrays)
- [ ] Tiered reward rates based on stake duration
- [ ] Collection verification (verify NFT is from approved collection)
- [ ] Lock periods (minimum stake time)

### Advanced Enhancements
- [ ] Reward multipliers for rare NFTs (integrate with Metaplex metadata)
- [ ] Reward pool with limited supply (not unlimited minting)
- [ ] Compounding rewards
- [ ] NFT rental system (stake someone else's NFT, share rewards)
- [ ] DAO governance for reward rate changes

## 📚 Resources

- [Anchor Book](https://book.anchor-lang.com/)
- [Solana Cookbook](https://solanacookbook.com/)
- [Solana Program Library (SPL)](https://spl.solana.com/)
- [Metaplex Docs](https://docs.metaplex.com/)

## 🤝 Contributing

This is an educational project. Feel free to:
- Fork and experiment
- Add improvements
- Create tutorials based on this
- Share learnings with the community

## 📄 License

MIT License - Feel free to use for learning and building!

---

**Happy Learning! 🎉**

If you build something cool with this, share it with the Solana community!
