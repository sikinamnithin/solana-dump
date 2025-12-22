# Token Vesting Platform

A complete token vesting solution on Solana that enables companies to create time-locked token schedules for employees, investors, and advisors.

## Features

- **Linear Vesting** - Tokens unlock gradually over time
- **Cliff Period** - Optional waiting period before any tokens unlock
- **Secure Escrow** - Tokens held safely in program-controlled vault
- **Revocable Schedules** - Companies can optionally revoke and reclaim unvested tokens
- **Multiple Schedules** - Support for many vesting schedules per company/beneficiary

## Use Cases

1. **Employee Compensation** - 4 year vesting with 1 year cliff
2. **Investor Allocations** - 2-3 year vesting schedules
3. **Advisor Payments** - 2 year vesting with 6 month cliff
4. **Community Rewards** - Gradual token distribution

## How It Works

### Vesting Timeline Example

```
Total: 1,000,000 tokens
Cliff: 1 year (365 days)
Duration: 4 years (1,461 days)

Timeline:
├─ Year 0: 0 tokens (cliff period)
├─ Year 1: 250,000 tokens (cliff reached)
├─ Year 2: 500,000 tokens
├─ Year 3: 750,000 tokens
└─ Year 4: 1,000,000 tokens (fully vested)
```

### Linear Unlock Formula

```
unlocked_amount = (time_elapsed / total_duration) × total_amount
claimable_amount = unlocked_amount - already_claimed
```

## Smart Contract Instructions

### 1. Create Vesting Schedule

Creates a new vesting schedule and escrows tokens.

**Parameters:**
- `total_amount` - Total tokens to vest
- `start_time` - Unix timestamp when vesting begins
- `cliff_duration` - Seconds before tokens start unlocking
- `vesting_duration` - Total vesting period in seconds
- `revocable` - Whether company can revoke schedule

**Example:**
```rust
// 1M tokens, 4 year vest, 1 year cliff
create_vesting(
    1_000_000_000_000, // 1M tokens (with 6 decimals)
    current_time,
    31_536_000,        // 1 year cliff
    126_144_000,       // 4 years total
    true               // revocable
)
```

### 2. Claim Tokens

Beneficiary claims unlocked tokens.

**Process:**
1. Calculate unlocked amount based on time
2. Transfer claimable tokens to beneficiary
3. Update claimed amount

### 3. Revoke Vesting

Company revokes vesting and reclaims unvested tokens (only if revocable).

**Process:**
1. Calculate vested amount (beneficiary keeps this)
2. Return unvested amount to company
3. Mark schedule as revoked

## Project Structure

```
token-vesting/
├── programs/
│   └── token-vesting/
│       ├── src/
│       │   └── lib.rs          # Smart contract
│       └── Cargo.toml
├── tests/                       # Integration tests
├── app/                         # Frontend (Next.js)
├── Anchor.toml                  # Anchor config
├── Cargo.toml                   # Workspace config
└── README.md
```

## Installation

### Prerequisites

- Rust 1.75+
- Solana CLI 1.18+
- Anchor 0.30+
- Node.js 18+

### Setup

```bash
# Install dependencies
npm install

# Build program
anchor build

# Run tests
anchor test

# Deploy to devnet
anchor deploy --provider.cluster devnet
```

## Security Features

- ✅ Tokens held in PDA-controlled escrow vault
- ✅ Only beneficiary can claim their tokens
- ✅ Only company can revoke (if schedule is revocable)
- ✅ Checked arithmetic prevents overflow
- ✅ Time calculations use Solana Clock sysvar
- ✅ Comprehensive validation on all inputs

## Common Time Periods

```rust
// Time constants (in seconds)
const MINUTE: i64 = 60;
const HOUR: i64 = 3_600;
const DAY: i64 = 86_400;
const MONTH: i64 = 2_592_000;    // 30 days
const YEAR: i64 = 31_536_000;    // 365 days

// Common vesting schedules
const EMPLOYEE_CLIFF: i64 = YEAR;           // 1 year
const EMPLOYEE_DURATION: i64 = 4 * YEAR;    // 4 years
const ADVISOR_CLIFF: i64 = 6 * MONTH;       // 6 months
const ADVISOR_DURATION: i64 = 2 * YEAR;     // 2 years
```

## Testing

Run the test suite:

```bash
anchor test
```

Tests cover:
- Creating vesting schedules
- Claiming tokens at different time periods
- Cliff period enforcement
- Revocation scenarios
- Edge cases and error conditions

## Frontend (Coming Soon)

- Company dashboard to create vesting schedules
- Beneficiary portal to view and claim tokens
- Vesting timeline visualization
- Multi-wallet support

## License

MIT

## Author

Built as a portfolio project demonstrating Solana/Anchor development skills.
