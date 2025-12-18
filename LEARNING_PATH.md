# Solana Learning Path

A structured guide to understand this project and learn Solana development.

## 🎯 Learning Objectives

By the end of this tutorial, you will understand:
- How Solana programs (smart contracts) work
- How to write programs in Rust using Anchor
- How to interact with programs from TypeScript
- Key Solana concepts: accounts, instructions, transactions, rent
- How to test and deploy Solana programs

## 📚 Step-by-Step Learning Path

### Phase 1: Understand the Basics (30 minutes)

#### 1. Read the Main Program (`programs/counter/src/lib.rs`)

**Focus on:**
- The `#[program]` module - these are your "smart contract functions"
- Each instruction: `initialize`, `increment`, `decrement`, etc.
- The `Counter` struct - this is your on-chain data
- The `#[derive(Accounts)]` structs - these validate what accounts each instruction needs

**Key Questions to Answer:**
- What data does the Counter account store?
- Who can increment the counter?
- What happens if someone unauthorized tries to increment?

#### 2. Read the Test File (`tests/counter.ts`)

**Focus on:**
- How to connect to Solana (the `provider`)
- How to call instructions (`program.methods.initialize()`)
- How to fetch account data (`program.account.counter.fetch()`)
- How transactions work (`.rpc()` sends the transaction)

**Key Questions to Answer:**
- How do you create a new account on Solana?
- What's the difference between `.accounts()` and `.signers()`?
- How do you check if an instruction succeeded?

### Phase 2: Run the Code (30 minutes)

#### 1. Set Up Your Environment

```bash
# Run the setup script
chmod +x scripts/setup.sh
./scripts/setup.sh
```

#### 2. Start the Local Validator

In a **new terminal**:
```bash
solana-test-validator
```

Keep this running!

#### 3. Build and Deploy

```bash
# Build the program
anchor build

# Deploy to local validator
anchor deploy

# Note the Program ID that's printed!
```

#### 4. Run the Tests

```bash
anchor test --skip-local-validator
```

Watch the output. Each test should pass and show logs.

#### 5. Run the Client

```bash
npm run client
```

See how the client interacts with your deployed program.

### Phase 3: Experiment (1-2 hours)

Now modify the code to learn by doing!

#### Exercise 1: Add a Reset Function

**Goal**: Add a `reset()` instruction that sets the counter back to 0.

**Steps:**
1. Add the instruction in `lib.rs`:
   ```rust
   pub fn reset(ctx: Context<Reset>) -> Result<()> {
       let counter = &mut ctx.accounts.counter;
       counter.count = 0;
       msg!("Counter reset to 0");
       Ok(())
   }
   ```

2. Add the account validation struct:
   ```rust
   #[derive(Accounts)]
   pub struct Reset<'info> {
       #[account(mut)]
       pub counter: Account<'info, Counter>,
       pub user: Signer<'info>,
   }
   ```

3. Rebuild and test:
   ```bash
   anchor build
   anchor deploy
   ```

4. Add a test in `tests/counter.ts`:
   ```typescript
   it("Resets the counter", async () => {
     await program.methods
       .reset()
       .accounts({
         counter: counterKeypair.publicKey,
         user: provider.wallet.publicKey,
       })
       .rpc();

     const counterAccount = await program.account.counter.fetch(
       counterKeypair.publicKey
     );
     assert.equal(counterAccount.count.toNumber(), 0);
   });
   ```

#### Exercise 2: Add a Max Value Check

**Goal**: Prevent the counter from going above 100.

**Hint**: Use `require!()` in the `increment` function:
```rust
require!(
    counter.count < 100,
    CounterError::MaxValueReached
);
```

Don't forget to add the new error code!

#### Exercise 3: Add a Description Field

**Goal**: Let users add a description to their counter.

**Steps:**
1. Modify the `Counter` struct:
   ```rust
   #[account]
   #[derive(InitSpace)]
   pub struct Counter {
       pub count: u64,
       pub authority: Pubkey,
       #[max_len(50)]  // Max 50 characters
       pub description: String,
   }
   ```

2. Update `initialize` to accept a description:
   ```rust
   pub fn initialize(ctx: Context<Initialize>, description: String) -> Result<()> {
       let counter = &mut ctx.accounts.counter;
       counter.count = 0;
       counter.authority = ctx.accounts.user.key();
       counter.description = description;
       Ok(())
   }
   ```

3. Update the test to pass a description:
   ```typescript
   await program.methods
     .initialize("My first counter!")
     .accounts({ ... })
     .rpc();
   ```

#### Exercise 4: Add an Event

**Goal**: Emit an event whenever the counter changes.

**Steps:**
1. Define an event:
   ```rust
   #[event]
   pub struct CounterChanged {
       pub counter: Pubkey,
       pub old_value: u64,
       pub new_value: u64,
   }
   ```

2. Emit it in `increment`:
   ```rust
   let old_value = counter.count;
   counter.count += 1;

   emit!(CounterChanged {
       counter: ctx.accounts.counter.key(),
       old_value,
       new_value: counter.count,
   });
   ```

3. Listen for events in tests (see Anchor docs for examples)

### Phase 4: Deep Dive (2+ hours)

#### Understand Program Derived Addresses (PDAs)

PDAs are a core Solana concept not shown in this basic example.

**Reading:**
- [Anchor PDA Guide](https://www.anchor-lang.com/docs/pdas)
- [Solana Cookbook - PDAs](https://solanacookbook.com/core-concepts/pdas.html)

**Exercise**: Modify the program so each user has a counter at a PDA derived from their wallet address.

#### Understand Cross-Program Invocations (CPIs)

Learn how programs can call other programs.

**Reading:**
- [Anchor CPI Guide](https://www.anchor-lang.com/docs/cross-program-invocations)
- [Solana Cookbook - CPIs](https://solanacookbook.com/references/programs.html#how-to-do-cross-program-invocation)

#### Explore Token Programs

**Next Project Idea**: Build a simple token faucet that distributes tokens.

## 🔍 Key Concepts Explained

### Accounts in Solana

Unlike Ethereum where storage is implicit, Solana requires you to explicitly create accounts.

**Think of it like:**
- Ethereum: "I'll just store data in my contract"
- Solana: "I need to create a file (account) to store data"

**Types of accounts:**
1. **Executable accounts** - Store program code
2. **Data accounts** - Store data (like our Counter)
3. **Native accounts** - Built-in Solana accounts (System, Token, etc.)

### Rent

Accounts cost SOL to keep alive (called "rent"). But if you deposit enough SOL (about 2 years of rent), the account becomes "rent-exempt" and stays forever.

**Why?** Solana wants to prevent spam accounts filling up the blockchain.

### Transactions vs Instructions

- **Instruction**: A single call to a program function
- **Transaction**: Can contain multiple instructions
- All instructions in a transaction execute atomically (all or nothing)

### Signers

Who needs to sign a transaction?
1. The wallet paying for transaction fees
2. The wallet paying rent for new accounts
3. Anyone whose private key proves authorization

### Serialization

Data on Solana is binary. Anchor handles serialization for you using Borsh.

**The first 8 bytes** of an account are a "discriminator" - it identifies what type of account it is.

## 🎓 Advanced Topics

Once you're comfortable with this project:

1. **PDAs**: Deterministic account addresses
2. **CPIs**: Calling other programs
3. **SPL Tokens**: Creating and managing tokens
4. **NFTs**: Building an NFT collection
5. **Metaplex**: The NFT standard on Solana
6. **Serum**: Decentralized exchange
7. **Anchor testing**: Advanced test patterns

## 📖 Recommended Reading Order

1. [Solana Docs - Core Concepts](https://docs.solana.com/developing/programming-model/overview)
2. [Anchor Book](https://book.anchor-lang.com/)
3. [Solana Cookbook](https://solanacookbook.com/)
4. [Anchor Examples](https://github.com/coral-xyz/anchor/tree/master/tests)

## 💡 Tips for Learning

1. **Read the code comments** - They explain every concept
2. **Run the code early** - See it work, then understand why
3. **Break things intentionally** - Remove a `#[account(mut)]` and see what happens
4. **Compare to Ethereum** - If you know Solidity, compare the patterns
5. **Build something** - The best way to learn is by creating

## 🐛 Common Mistakes

1. **Forgetting `mut`** - If you modify an account, mark it `mut`
2. **Wrong signer** - Make sure the right wallet signs the transaction
3. **Not enough space** - When creating accounts, allocate enough space
4. **Forgetting to rebuild** - After changing Rust code, run `anchor build`
5. **Wrong cluster** - Make sure you're on the right network (local/devnet/mainnet)

## 🚀 Next Steps

After mastering this project:

1. **Build a Todo List** - Store multiple todos per user using PDAs
2. **Build a Voting App** - Multiple choice voting with results
3. **Build a Token** - Create your own SPL token
4. **Build an NFT Minter** - Mint NFTs on Solana
5. **Build a DEX** - A simple token swap

---

**Remember**: The goal is not to memorize, but to understand. Take your time, experiment, and have fun! 🎉
