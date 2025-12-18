# 🏗️ Architecture Overview

Visual guide to understanding the NFT Staking Platform architecture.

## 🎯 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        USERS                                │
│  (Anyone with wallet + NFTs)                                │
└────────────┬────────────────────────────────────────────────┘
             │
             │ Sends transactions
             │
┌────────────▼────────────────────────────────────────────────┐
│                   STAKING PROGRAM                           │
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌─────────────┐  │
│  │ Instructions │    │    Accounts  │    │   Errors    │  │
│  │              │    │              │    │             │  │
│  │ • initialize │    │ • Pool       │    │ • Unauth    │  │
│  │ • stake      │    │ • UserStake  │    │ • NoRewards │  │
│  │ • claim      │    │ • Vault      │    │ • Underflow │  │
│  │ • unstake    │    │              │    │             │  │
│  └──────────────┘    └──────────────┘    └─────────────┘  │
│                                                             │
└────────────┬────────────────────────────────────────────────┘
             │
             │ Makes CPIs (Cross-Program Invocations)
             │
┌────────────▼────────────────────────────────────────────────┐
│                   TOKEN PROGRAM (SPL)                       │
│  (Handles all token/NFT operations)                         │
│                                                             │
│  • Transfer NFTs                                            │
│  • Mint reward tokens                                       │
│  • Manage token accounts                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Account Relationships

```
┌──────────────────────────────────────────────────────────────┐
│                         AUTHORITY                            │
│                    (Pool Administrator)                      │
└───────────┬──────────────────────────────────────────────────┘
            │ creates
            │
            ▼
      ┌─────────────────┐
      │  STAKING POOL   │◄────────────┐
      │     (PDA)       │              │
      │                 │              │ references
      │ • authority     │              │
      │ • reward_mint   │──────────┐   │
      │ • reward_rate   │          │   │
      │ • total_staked  │          │   │
      └────┬───────┬────┘          │   │
           │       │               │   │
           │       │ owns          │   │
           │       │               │   │
           │       ▼               │   │
           │   ┌──────────┐       │   │
           │   │  VAULT   │       │   │
           │   │  (ATA)   │       │   │
           │   │          │       │   │
           │   │ Holds    │       │   │
           │   │ staked   │       │   │
           │   │ NFTs     │       │   │
           │   └──────────┘       │   │
           │                      │   │
           │ referenced by        │   │
           │                      │   │
           ▼                      │   │
    ┌──────────────┐             │   │
    │  USER STAKE  │             │   │
    │    (PDA)     │─────────────┘   │
    │              │                 │
    │ • user       │                 │
    │ • pool       │─────────────────┘
    │ • nft_mint   │
    │ • stake_time │
    │ • last_claim │
    └──────────────┘
           ▲
           │ belongs to
           │
    ┌──────┴──────┐
    │    USER     │
    │  (Staker)   │
    └─────────────┘
```

---

## 🔄 Staking Flow

### 1. Initialize Pool (One-Time Setup)

```
Admin                    Program                  Token Program
  │                         │                          │
  │─── initialize() ───────>│                          │
  │                         │                          │
  │                         │ Create Pool PDA          │
  │                         ├─────────────┐            │
  │                         │             │            │
  │                         │<────────────┘            │
  │                         │                          │
  │<─── Pool Created ───────│                          │
  │                         │                          │
```

**Result:**
- Pool PDA created with configuration
- Pool becomes mint authority for reward tokens

---

### 2. Stake NFT

```
User                    Program                  Token Program
  │                         │                          │
  │─── stake_nft() ───────>│                          │
  │                         │                          │
  │                         │ Verify user owns NFT     │
  │                         ├──────────────┐           │
  │                         │              │           │
  │                         │<─────────────┘           │
  │                         │                          │
  │                         │─── transfer(NFT) ───────>│
  │                         │    from: user            │
  │                         │    to: vault             │
  │                         │                          │
  │                         │<─── NFT transferred ─────│
  │                         │                          │
  │                         │ Create UserStake PDA     │
  │                         ├──────────────┐           │
  │                         │ • record time│           │
  │                         │ • record NFT │           │
  │                         │<─────────────┘           │
  │                         │                          │
  │<─── Staked! ───────────│                          │
  │                         │                          │
```

**Result:**
- NFT transferred from user → vault (escrow)
- UserStake account created/updated
- Stake time recorded

---

### 3. Claim Rewards

```
User                    Program                  Token Program
  │                         │                          │
  │                         │ ⏰ Time passes...         │
  │                         │                          │
  │─── claim_rewards() ────>│                          │
  │                         │                          │
  │                         │ Calculate rewards        │
  │                         ├──────────────┐           │
  │                         │ time_elapsed │           │
  │                         │ × rate       │           │
  │                         │<─────────────┘           │
  │                         │                          │
  │                         │─── mint_to(rewards) ────>│
  │                         │    using PDA as signer   │
  │                         │                          │
  │                         │<─── Rewards minted ──────│
  │                         │                          │
  │                         │ Update last_claim_time   │
  │                         ├──────────────┐           │
  │                         │              │           │
  │                         │<─────────────┘           │
  │                         │                          │
  │<─── Rewards! ──────────│                          │
  │                         │                          │
```

**Result:**
- Reward tokens minted to user
- `last_claim_time` updated

---

### 4. Unstake NFT

```
User                    Program                  Token Program
  │                         │                          │
  │─── unstake_nft() ──────>│                          │
  │                         │                          │
  │                         │ Calculate final rewards  │
  │                         ├──────────────┐           │
  │                         │              │           │
  │                         │<─────────────┘           │
  │                         │                          │
  │                         │─── mint_to(rewards) ────>│
  │                         │    (if any pending)      │
  │                         │                          │
  │                         │<─── Rewards minted ──────│
  │                         │                          │
  │                         │─── transfer(NFT) ───────>│
  │                         │    from: vault           │
  │                         │    to: user              │
  │                         │    using PDA as signer   │
  │                         │                          │
  │                         │<─── NFT transferred ─────│
  │                         │                          │
  │                         │ Update stake_count       │
  │                         ├──────────────┐           │
  │                         │ • count -= 1 │           │
  │                         │<─────────────┘           │
  │                         │                          │
  │<─── Unstaked! ─────────│                          │
  │                         │                          │
```

**Result:**
- Final rewards claimed
- NFT returned to user
- Stake count decremented

---

## 🔐 PDA (Program Derived Address) Seeds

PDAs are deterministic addresses derived from seeds. Here's how each PDA is derived:

### Pool PDA
```
Seeds: ["pool", authority.pubkey]
       │       │
       │       └─ The admin's public key (32 bytes)
       └───────── A constant string

Address = hash("pool" + authority + program_id) + bump
```

**Why?**
- Each authority can only have ONE pool
- Anyone can find the pool address knowing the authority
- The pool can "sign" transactions using these seeds

### UserStake PDA
```
Seeds: ["user-stake", user.pubkey, pool.pubkey, nft_mint.pubkey]
       │              │            │            │
       │              │            │            └─ Which NFT (32 bytes)
       │              │            └────────────── Which pool (32 bytes)
       │              └─────────────────────────── Which user (32 bytes)
       └────────────────────────────────────────── Constant string

Address = hash("user-stake" + user + pool + nft_mint + program_id) + bump
```

**Why?**
- Each user can stake multiple NFTs (one UserStake per NFT)
- Deterministic: always find the same address for same inputs
- No collision: different NFT = different address

### Vault ATA (Associated Token Account)
```
Owner: Pool PDA
Mint: NFT Mint

Address = ATA algorithm(owner=pool, mint=nft_mint)
```

**Why?**
- Standard Solana pattern for token accounts
- Deterministic address (can always find it)
- Pool owns it, so pool can sign to transfer NFT back

---

## 🔄 State Transitions

### Pool State
```
┌──────────────┐
│ Non-existent │
└──────┬───────┘
       │ initialize()
       ▼
┌──────────────┐     update_reward_rate()
│ Initialized  │◄──────────────────────────┐
│              │                           │
│ total_staked │───────────────────────────┘
│ = 0          │
└──────┬───────┘
       │ stake_nft()
       ▼
┌──────────────┐
│ Has Stakes   │
│              │
│ total_staked │
│ > 0          │
└──────┬───────┘
       │ unstake_nft() (last one)
       ▼
┌──────────────┐
│ Initialized  │
│ (back to 0)  │
└──────────────┘
```

### UserStake State
```
┌──────────────┐
│ Non-existent │
└──────┬───────┘
       │ stake_nft()
       ▼
┌──────────────┐     claim_rewards()
│    Staked    │◄────────────────────┐
│              │                     │
│ stake_count  │─────────────────────┘
│ = 1          │     (updates last_claim_time)
│              │
│ last_claim   │
│ = now        │
└──────┬───────┘
       │ unstake_nft()
       ▼
┌──────────────┐
│   Unstaked   │
│              │
│ stake_count  │
│ = 0          │
└──────────────┘
```

---

## 💡 Key Design Patterns

### 1. Escrow Pattern
```
User NFT ──transfer──> Vault (owned by Pool PDA)
                       │
                       │ Held until unstake
                       │
Vault ──transfer──────> User NFT (on unstake)
     (signed by PDA)
```

**Benefit:** User can't access NFT while staked, ensuring fair rewards.

### 2. Time-Based Calculation
```
Rewards = (current_time - last_claim_time) × rate_per_second

Example:
- Staked at: 1000
- Claimed at: 1100
- Rate: 10 tokens/second

Rewards = (1100 - 1000) × 10 = 1000 tokens
```

**Benefit:** Simple, predictable, linear rewards.

### 3. PDA as Authority
```
Pool PDA "signs" by providing seeds:

let seeds = &[b"pool", authority.as_ref(), &[bump]];
let signer = &[&seeds[..]];

CpiContext::new_with_signer(program, accounts, signer)
```

**Benefit:** No private key needed, program has full control.

---

## 🛡️ Security Model

### Access Control Layers

1. **Signer Checks**
   ```rust
   pub user: Signer<'info>  // Must sign transaction
   ```

2. **Ownership Validation**
   ```rust
   constraint = user_nft_account.owner == user.key()
   ```

3. **PDA Verification**
   ```rust
   seeds = [b"pool", authority.as_ref()],
   bump = pool.bump
   ```

4. **Logic Checks**
   ```rust
   require!(
       counter.authority == user.key(),
       Unauthorized
   );
   ```

### Attack Prevention

| Attack | Prevention |
|--------|-----------|
| Stake someone else's NFT | Check NFT owner = signer |
| Unstake wrong NFT | Verify NFT mint matches stake record |
| Claim without staking | Require UserStake exists |
| Mint rewards directly | Pool PDA is mint authority |
| Overflow rewards | Use checked_mul |
| Negative time | Use checked_sub |
| Update rate (non-admin) | Verify signer = authority |

---

## 📊 Data Layout

### StakingPool (41 bytes)
```
┌────────────────┬──────┐
│ authority      │ 32 B │
├────────────────┼──────┤
│ reward_mint    │ 32 B │
├────────────────┼──────┤
│ reward_rate    │  8 B │
├────────────────┼──────┤
│ total_staked   │  8 B │
├────────────────┼──────┤
│ bump           │  1 B │
└────────────────┴──────┘
Total: 81 B (with discriminator)
```

### UserStake (112 bytes)
```
┌────────────────┬──────┐
│ user           │ 32 B │
├────────────────┼──────┤
│ pool           │ 32 B │
├────────────────┼──────┤
│ nft_mint       │ 32 B │
├────────────────┼──────┤
│ stake_time     │  8 B │
├────────────────┼──────┤
│ last_claim     │  8 B │
├────────────────┼──────┤
│ stake_count    │  8 B │
└────────────────┴──────┘
Total: 120 B (with discriminator)
```

---

## 🎓 Learning Checkpoints

After studying this architecture, you should be able to answer:

1. **PDAs:** Why does the pool need to be a PDA?
2. **CPIs:** How does the program transfer NFTs without a private key?
3. **Time:** Where does the timestamp come from?
4. **Security:** What prevents unauthorized reward minting?
5. **State:** What happens to UserStake after unstaking?

---

**Next:** Read `lib.rs` to see how this architecture is implemented in code!
