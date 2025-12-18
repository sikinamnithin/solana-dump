# 📖 Learning Guide: NFT Staking Platform

This guide will walk you through understanding the NFT staking program step-by-step, from beginner to advanced concepts.

## 🎯 Learning Objectives

By the end of this guide, you will understand:
- How PDAs (Program Derived Addresses) work and why they're crucial
- How to perform Cross-Program Invocations (CPIs)
- How to handle NFTs and tokens in Solana programs
- How to implement time-based logic
- How to structure complex Solana programs
- How to write comprehensive tests

---

## 📚 Study Path

### Level 1: Basic Understanding (30 minutes)

**Goal:** Understand what the program does and why

1. **Read the README.md** (15 min)
   - Understand the feature list
   - Look at the flow diagram
   - Read "How It Works" section

2. **Review the account structures** (15 min)
   - Open `programs/nft-staking/src/lib.rs`
   - Scroll to the "DATA STRUCTURES" section (line 200+)
   - Study `StakingPool` and `UserStake` structs
   - **Question to answer:** What information does each struct store and why?

**Self-Check Questions:**
- What are the 5 main functions of this program?
- What data is stored in a `UserStake` account?
- Why do we need a `last_claim_time` field?

---

### Level 2: PDAs & Account Validation (1 hour)

**Goal:** Master Program Derived Addresses and account validation

1. **Study PDA Derivation** (20 min)
   - In `lib.rs`, find all `seeds = [...]` annotations
   - There are 3 different PDAs:
     - Pool: `["pool", authority]`
     - UserStake: `["user-stake", user, pool, nft_mint]`
     - Vault: Associated Token Account owned by pool

   **Exercise:** On paper, draw out the relationships:
   ```
   Authority → Pool PDA
                  ↓
           UserStake PDA ← User + NFT
                  ↓
             Vault ATA
   ```

2. **Understand Account Validation Structs** (20 min)
   - Study the `StakeNft` struct (line 158)
   - Notice the different annotations:
     - `#[account(init_if_needed, ...)]` - Creates if doesn't exist
     - `#[account(mut)]` - Will be modified
     - `constraint = ...` - Custom validation
     - `seeds = ...` - PDA validation

   **Exercise:** For each account in `StakeNft`, answer:
   - Why is it needed?
   - What constraints are applied?
   - What would happen if we removed a constraint?

3. **PDAs in TypeScript** (20 min)
   - Open `tests/nft-staking.ts`
   - Find where PDAs are derived (line 90+)
   - Compare Rust and TypeScript PDA derivation

   **Exercise:** Try deriving a PDA yourself in TypeScript using different seeds

**Self-Check Questions:**
- What makes a PDA different from a regular account?
- Why can't you create a PDA with just any seeds?
- What's the purpose of the bump seed?
- How does Solana verify a PDA belongs to a program?

---

### Level 3: Cross-Program Invocations (1 hour)

**Goal:** Understand how programs call other programs

1. **Study Token Transfer CPI** (20 min)
   - In `lib.rs`, find the `stake_nft` function (line 46)
   - Look at the CPI code (line 67-73):
   ```rust
   let cpi_accounts = Transfer { ... };
   let cpi_ctx = CpiContext::new(program, cpi_accounts);
   token::transfer(cpi_ctx, 1)?;
   ```

   **Key Points:**
   - We're calling the Token program
   - `Transfer` struct specifies which accounts
   - `authority` is the signer (the user)

2. **Study Mint CPI (with PDA signer)** (20 min)
   - Find the `claim_rewards` function (line 76)
   - Look at the mint CPI (line 96-107)
   - Notice: `CpiContext::new_with_signer(program, accounts, signer)`

   **Critical Concept:** The PDA "signs" by providing its seeds!
   ```rust
   let seeds = &[b"pool", pool.authority.as_ref(), &[pool.bump]];
   let signer = &[&seeds[..]];
   ```

3. **Trace the Full Flow** (20 min)
   - Pick the `unstake_nft` function
   - Trace every step:
     1. Calculate rewards
     2. Mint rewards (CPI with PDA signer)
     3. Transfer NFT back (CPI with PDA signer)
     4. Update state

   **Exercise:** Draw a sequence diagram showing:
   ```
   User → Program → Token Program (mint)
        → Program → Token Program (transfer)
        → Program → Updates state
   ```

**Self-Check Questions:**
- Why do we need CPIs instead of directly modifying token accounts?
- What's the difference between `CpiContext::new()` and `CpiContext::new_with_signer()`?
- How does a PDA "sign" a transaction without a private key?
- What would happen if we didn't provide the correct seeds?

---

### Level 4: Time-Based Logic & Calculations (45 min)

**Goal:** Understand reward calculation and time handling

1. **Study Clock Usage** (15 min)
   - Find `let clock = Clock::get()?;`
   - Understand `clock.unix_timestamp` (seconds since Jan 1, 1970)

   **Concept:** Solana's Clock sysvar provides blockchain time

2. **Analyze Reward Calculation** (15 min)
   - In `claim_rewards` function:
   ```rust
   let time_elapsed = clock.unix_timestamp - user_stake.last_claim_time;
   let rewards = time_elapsed * pool.reward_rate_per_second;
   ```

   **Exercise:** Calculate manually:
   - Stake time: 1000
   - Current time: 1010
   - Rate: 100 tokens/second
   - Rewards = ?

3. **Consider Edge Cases** (15 min)
   - What if `time_elapsed` is 0?
   - What if it's negative? (look for `checked_sub`)
   - What about integer overflow? (look for `checked_mul`)

   **Study the Error Handling:**
   ```rust
   let time_elapsed = clock.unix_timestamp
       .checked_sub(user_stake.last_claim_time)
       .ok_or(StakingError::InvalidCalculation)?;
   ```

**Self-Check Questions:**
- Why use Unix timestamp instead of block numbers?
- What's the risk of not using `checked_mul`?
- How would you implement a different reward formula (e.g., exponential)?

---

### Level 5: Testing & Integration (1 hour)

**Goal:** Learn how to test Solana programs effectively

1. **Study Test Setup** (20 min)
   - Open `tests/nft-staking.ts`
   - Understand the `before()` hook (line 51)
   - See how test accounts are created

   **Key Concepts:**
   - Airdrops for test SOL
   - Keypair generation
   - Provider configuration

2. **Analyze Test Flow** (20 min)
   - Follow the tests in order:
     1. Initialize pool → creates configuration
     2. Create NFT → mints test NFT
     3. Stake → transfers to vault
     4. Claim → mints rewards
     5. Unstake → returns NFT + final rewards

   **Exercise:** Add a new test that:
   - Stakes an NFT
   - Claims twice (with delay between)
   - Verifies rewards are correct for both claims

3. **Understand Assertions** (20 min)
   - Study how balances are checked:
   ```typescript
   const balanceBefore = await getAccount(connection, account);
   // ... do transaction ...
   const balanceAfter = await getAccount(connection, account);
   assert.equal(balanceAfter.amount, expectedAmount);
   ```

   **Exercise:** Add assertions to verify:
   - Pool's `total_staked` increases on stake
   - Vault holds exactly 1 NFT after staking
   - User's NFT balance is 0 after staking

**Self-Check Questions:**
- Why do we need to airdrop SOL to test accounts?
- How do you get an account's data in TypeScript?
- What's the difference between `.rpc()` and `.simulate()`?

---

### Level 6: Security & Best Practices (45 min)

**Goal:** Identify security patterns and potential vulnerabilities

1. **Study Access Control** (15 min)
   - Find all `require!()` statements
   - Example from `increment`:
   ```rust
   require!(
       counter.authority == ctx.accounts.user.key(),
       CounterError::Unauthorized
   );
   ```

   **Exercise:** List all access control checks in the program

2. **Analyze Constraints** (15 min)
   - In `StakeNft` struct, find all constraints:
   ```rust
   #[account(
       mut,
       constraint = user_nft_account.mint == nft_mint.key(),
       constraint = user_nft_account.owner == user.key(),
       constraint = user_nft_account.amount == 1
   )]
   ```

   **Question:** What attack does each constraint prevent?

3. **Consider Attack Vectors** (15 min)
   - What if someone passes the wrong NFT mint?
   - What if they try to unstake someone else's NFT?
   - What if they manipulate the time?

   **Exercise:** Try to break the program:
   - Modify a test to pass wrong accounts
   - Try to claim rewards you didn't earn
   - Attempt to mint rewards directly

**Self-Check Questions:**
- Why check both `mint` and `owner` for NFT account?
- Could someone drain the reward pool?
- What prevents unauthorized minting?
- How does PDA ownership prevent attacks?

---

### Level 7: Modifications & Extensions (Practice)

**Goal:** Apply your knowledge by modifying the program

Choose one or more exercises:

#### Beginner Exercise: View Function
Add a read-only function to view pending rewards without claiming:
```rust
pub fn view_pending_rewards(ctx: Context<ViewRewards>) -> Result<u64> {
    // Calculate and return (don't mint)
}
```

#### Intermediate Exercise: Minimum Stake Time
Add a lock period - users can't unstake for 24 hours:
```rust
pub struct StakingPool {
    // ... existing fields ...
    pub min_stake_seconds: i64,
}

// In unstake_nft:
let time_staked = clock.unix_timestamp - user_stake.stake_time;
require!(
    time_staked >= pool.min_stake_seconds,
    StakingError::StakeLocked
);
```

#### Advanced Exercise: Multiple NFTs
Modify to support multiple NFTs per user using a `Vec`:
- Consider: How to store dynamic arrays?
- Should each NFT have separate rewards?
- How to iterate and calculate total rewards?

---

## 🎓 Final Project Ideas

After completing this guide, try building:

1. **NFT Rental System**
   - Owner stakes NFT
   - Others can "rent" it
   - Rewards split between owner and renter

2. **Tiered Staking**
   - Different reward rates for different stake durations
   - Bronze (1-7 days): 1x
   - Silver (8-30 days): 1.5x
   - Gold (30+ days): 2x

3. **Collection-Verified Staking**
   - Only accept NFTs from specific collections
   - Use Metaplex metadata verification
   - Different rates for different collections

---

## 📚 Additional Resources

**Recommended Reading Order:**
1. [Anchor Book - PDAs](https://book.anchor-lang.com/anchor_references/space.html)
2. [Solana Cookbook - PDAs](https://solanacookbook.com/core-concepts/pdas.html)
3. [Solana Cookbook - CPIs](https://solanacookbook.com/core-concepts/cpi.html)
4. [SPL Token Documentation](https://spl.solana.com/token)

**Practice Projects:**
- Build other programs from Solana Cookbook
- Contribute to open-source Solana projects
- Join hackathons (great for learning under pressure!)

---

## ✅ Self-Assessment Checklist

Mark each as you master it:

**PDAs:**
- [ ] I can explain what a PDA is to someone else
- [ ] I can derive a PDA in both Rust and TypeScript
- [ ] I understand bump seeds and why they exist
- [ ] I know when to use PDAs vs regular accounts

**CPIs:**
- [ ] I can perform a basic CPI
- [ ] I understand CpiContext::new vs new_with_signer
- [ ] I can make a PDA sign a CPI
- [ ] I know which programs I can call via CPI

**Tokens & NFTs:**
- [ ] I understand SPL token accounts
- [ ] I know the difference between mint and token account
- [ ] I can transfer tokens via CPI
- [ ] I can mint tokens with a PDA authority

**Time & Math:**
- [ ] I can use the Clock sysvar
- [ ] I understand checked arithmetic
- [ ] I can implement time-based logic
- [ ] I can handle edge cases in calculations

**Testing:**
- [ ] I can write a basic Anchor test
- [ ] I can create test accounts and fund them
- [ ] I can assert account state changes
- [ ] I can test error cases

**Security:**
- [ ] I check all account ownerships
- [ ] I validate all constraints
- [ ] I use require! for access control
- [ ] I consider overflow and underflow

---

## 🎉 Congratulations!

If you've completed this guide, you now have a solid understanding of intermediate-to-advanced Solana programming concepts. You're ready to build real projects!

**Next Steps:**
1. Build your own project from scratch
2. Contribute to open-source Solana projects
3. Join the Solana Discord and help others
4. Participate in hackathons
5. Consider getting a security audit for production code

**Keep Learning!** 🚀

The Solana ecosystem evolves quickly. Stay updated:
- Follow @SolanaLabs on Twitter
- Join Solana Discord
- Read the Solana changelog
- Experiment with new features

---

**Questions?** Open an issue or reach out to the Solana community. We're here to help!
