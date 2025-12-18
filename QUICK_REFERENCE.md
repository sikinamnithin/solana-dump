# Quick Reference Guide

## Common Commands

### Setup & Configuration

```bash
# Install dependencies
yarn install

# Configure Solana CLI
solana config set --url localhost          # Use local validator
solana config set --url devnet             # Use devnet
solana config get                          # View current config

# Create/check wallet
solana-keygen new                          # Create new wallet
solana address                             # Show wallet address
solana balance                             # Check balance

# Get test SOL
solana airdrop 2                           # Localhost/devnet only
```

### Development Workflow

```bash
# Start local validator (in separate terminal)
solana-test-validator

# Build, deploy, and test
anchor build                               # Compile Rust program
anchor deploy                              # Deploy to current cluster
anchor test                                # Run all tests
anchor test --skip-local-validator         # Run tests (validator already running)

# Run client
npm run client                             # Run standalone client script

# Development shortcut
./scripts/dev.sh                           # Build + deploy + test
```

### Debugging

```bash
# View program logs
solana logs                                # Stream all logs
solana logs <PROGRAM_ID>                   # Filter by program

# View account data
solana account <ACCOUNT_ADDRESS>           # Show raw account data
solana account <ACCOUNT_ADDRESS> --output json-compact

# View program
solana program show <PROGRAM_ID>           # Program info
```

### Anchor CLI

```bash
anchor init <name>                         # Create new project
anchor build                               # Build program
anchor deploy                              # Deploy program
anchor test                                # Run tests
anchor upgrade <PROGRAM_ID> target/deploy/program.so  # Upgrade program
anchor keys list                           # Show program IDs
anchor idl init <PROGRAM_ID> -f target/idl/program.json  # Initialize IDL
```

## File Structure

```
programs/counter/src/lib.rs    → Solana program (Rust)
tests/counter.ts               → Test suite (TypeScript)
client/interact.ts             → Standalone client (TypeScript)
Anchor.toml                    → Anchor config
Cargo.toml                     → Rust workspace config
package.json                   → Node.js dependencies
target/idl/counter.json        → Generated IDL (Interface Definition)
target/types/counter.ts        → Generated TypeScript types
```

## Code Patterns

### Instruction Template (Rust)

```rust
pub fn my_instruction(ctx: Context<MyInstruction>, param: u64) -> Result<()> {
    let my_account = &mut ctx.accounts.my_account;
    my_account.value = param;
    msg!("Value set to: {}", param);
    Ok(())
}

#[derive(Accounts)]
pub struct MyInstruction<'info> {
    #[account(mut)]
    pub my_account: Account<'info, MyAccount>,
    pub user: Signer<'info>,
}
```

### Account Constraints

```rust
#[account(
    init,                                  // Create new account
    payer = user,                          // Who pays rent
    space = 8 + MyAccount::INIT_SPACE      // How much space
)]

#[account(mut)]                            // Account will be modified

#[account(
    mut,
    has_one = authority,                   // Verify authority matches
    constraint = my_account.value < 100 @ MyError::TooLarge
)]
```

### Client Call Pattern (TypeScript)

```typescript
const tx = await program.methods
  .myInstruction(new anchor.BN(42))        // Instruction + params
  .accounts({                              // Accounts needed
    myAccount: accountKeypair.publicKey,
    user: wallet.publicKey,
  })
  .signers([accountKeypair])               // Additional signers
  .rpc();                                  // Send transaction

// Fetch account data
const account = await program.account.myAccount.fetch(
  accountKeypair.publicKey
);
```

## Common Data Types

### Rust → TypeScript

| Rust | TypeScript | Notes |
|------|------------|-------|
| `u64` | `anchor.BN` | Use `new anchor.BN(value)` |
| `i64` | `anchor.BN` | Can be negative |
| `String` | `string` | UTF-8 text |
| `Pubkey` | `PublicKey` | 32-byte address |
| `bool` | `boolean` | true/false |
| `Vec<T>` | `Array<T>` | Dynamic array |

## Account Space Calculation

```rust
#[account]
#[derive(InitSpace)]
pub struct MyAccount {
    pub value: u64,        // 8 bytes
    pub owner: Pubkey,     // 32 bytes
    #[max_len(50)]
    pub name: String,      // 4 + 50 bytes (length prefix + data)
}

// Total = 8 (discriminator) + 8 + 32 + 54 = 102 bytes
// Anchor calculates this automatically with InitSpace
```

## Error Handling

```rust
#[error_code]
pub enum MyError {
    #[msg("Value is too large")]
    TooLarge,
    #[msg("Unauthorized access")]
    Unauthorized,
}

// Use in code
require!(value < 100, MyError::TooLarge);
```

## Testing Patterns

```typescript
describe("my_program", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.MyProgram;

  it("Does something", async () => {
    // Setup
    const keypair = Keypair.generate();

    // Execute
    const tx = await program.methods
      .myInstruction()
      .accounts({ ... })
      .rpc();

    // Assert
    const account = await program.account.myAccount.fetch(...);
    assert.equal(account.value.toNumber(), 42);
  });
});
```

## Program Derived Addresses (PDAs)

```rust
// Find PDA in Rust
let (pda, bump) = Pubkey::find_program_address(
    &[b"seed", user.key().as_ref()],
    ctx.program_id
);

// Use in account validation
#[account(
    init,
    seeds = [b"seed", user.key().as_ref()],
    bump,
    payer = user,
    space = 8 + MyAccount::INIT_SPACE
)]
pub my_pda: Account<'info, MyAccount>,
```

```typescript
// Find PDA in TypeScript
const [pda, bump] = await PublicKey.findProgramAddress(
  [Buffer.from("seed"), user.publicKey.toBuffer()],
  program.programId
);
```

## Useful Links

- **Anchor Docs**: https://www.anchor-lang.com/
- **Solana Docs**: https://docs.solana.com/
- **Solana Cookbook**: https://solanacookbook.com/
- **Anchor Examples**: https://github.com/coral-xyz/anchor/tree/master/tests
- **Solana Explorer**: https://explorer.solana.com/
- **Solana Beach**: https://solanabeach.io/

## Keyboard Shortcuts (if using Solana Playground)

- `Ctrl+S` - Save file
- `Ctrl+B` - Build program
- `Ctrl+D` - Deploy program
- `Ctrl+T` - Run tests

## Environment Variables

```bash
# Set in .env or export
export ANCHOR_PROVIDER_URL=http://localhost:8899
export ANCHOR_WALLET=~/.config/solana/id.json
```

## Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| "Account not found" | Deploy the program first |
| "Insufficient funds" | `solana airdrop 2` |
| "Transaction timeout" | Validator might be down |
| "Program ID mismatch" | Run `anchor keys list` and update `declare_id!()` |
| "Type errors" | Run `anchor build` to regenerate types |

## Pro Tips

1. **Always `anchor build` after changing Rust code** - This regenerates TypeScript types
2. **Use `msg!()` liberally** - Helps debug on-chain behavior
3. **Check logs with `solana logs`** - See what's happening on-chain
4. **Start simple** - Get one instruction working before adding more
5. **Test locally first** - Devnet can be slow and costs (test) SOL

---

Keep this handy while developing! 📋
