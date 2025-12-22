// Import the Anchor framework prelude
// This gives us access to all the macros and types we need
use anchor_lang::prelude::*;

// This is your program's on-chain address
// It uniquely identifies your program on the Solana blockchain
// You can generate a new one with: anchor keys list
declare_id!("2wDfpTTE35CggFG1x8reDnSS9Ct7vy6tsskKzagYpcbj");

/// MAIN PROGRAM MODULE
/// The #[program] macro marks this as the main module containing your program's instructions
/// Think of instructions as the "functions" that users can call on your smart contract
#[program]
pub mod counter {
    use super::*;

    /// INSTRUCTION 1: Initialize a new counter
    ///
    /// In Solana, you must explicitly create and initialize accounts before using them
    /// This is different from Ethereum where storage is implicit
    ///
    /// Parameters:
    /// - ctx: Context containing all the accounts needed for this instruction
    ///
    /// Returns: Result<()> - Ok if successful, Error if something went wrong
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        // Get a mutable reference to the counter account
        let counter = &mut ctx.accounts.counter;

        // Set the initial count to 0
        counter.count = 0;

        // Store who created this counter (the authority)
        // In Solana, accounts don't have built-in "owners" in the Ethereum sense
        // We manually track this for access control
        counter.authority = ctx.accounts.user.key();

        // Log a message (visible in transaction logs)
        msg!("Counter initialized with count: {}", counter.count);
        msg!("Authority set to: {}", counter.authority);

        Ok(())
    }

    /// INSTRUCTION 2: Increment the counter
    ///
    /// This demonstrates:
    /// - Reading and modifying account data
    /// - Access control (checking the signer)
    pub fn increment(ctx: Context<Increment>) -> Result<()> {
        let counter = &mut ctx.accounts.counter;

        // Access control: only the authority can increment
        // This is like a "require" statement in Solidity
        require!(
            counter.authority == ctx.accounts.user.key(),
            CounterError::Unauthorized
        );

        // Increment the counter
        counter.count += 1;

        msg!("Counter incremented to: {}", counter.count);

        Ok(())
    }

    /// INSTRUCTION 3: Decrement the counter
    pub fn decrement(ctx: Context<Decrement>) -> Result<()> {
        let counter = &mut ctx.accounts.counter;

        // Access control check
        require!(
            counter.authority == ctx.accounts.user.key(),
            CounterError::Unauthorized
        );

        // Prevent underflow (going below 0)
        require!(
            counter.count > 0,
            CounterError::Underflow
        );

        counter.count -= 1;

        msg!("Counter decremented to: {}", counter.count);

        Ok(())
    }

    /// INSTRUCTION 4: Set counter to a specific value
    pub fn set_count(ctx: Context<SetCount>, new_count: u64) -> Result<()> {
        let counter = &mut ctx.accounts.counter;

        require!(
            counter.authority == ctx.accounts.user.key(),
            CounterError::Unauthorized
        );

        counter.count = new_count;

        msg!("Counter set to: {}", counter.count);

        Ok(())
    }

    /// INSTRUCTION 5: Transfer authority to a new user
    pub fn transfer_authority(ctx: Context<TransferAuthority>, new_authority: Pubkey) -> Result<()> {
        let counter = &mut ctx.accounts.counter;

        // Only current authority can transfer
        require!(
            counter.authority == ctx.accounts.user.key(),
            CounterError::Unauthorized
        );

        let old_authority = counter.authority;
        counter.authority = new_authority;

        msg!("Authority transferred from {} to {}", old_authority, new_authority);

        Ok(())
    }
}

// ============================================================================
// ACCOUNT VALIDATION STRUCTS
// ============================================================================
// These structs define what accounts are needed for each instruction
// Anchor automatically validates these accounts before your instruction runs

/// Accounts needed for the Initialize instruction
#[derive(Accounts)]
pub struct Initialize<'info> {
    /// The counter account we're creating
    /// - init: Anchor will create this account
    /// - payer: The user pays for the account creation (rent)
    /// - space: How much storage space to allocate (8 bytes discriminator + Counter size)
    #[account(
        init,
        payer = user,
        space = 8 + Counter::INIT_SPACE
    )]
    pub counter: Account<'info, Counter>,

    /// The user initializing the counter
    /// - mut: This account will be modified (pays for rent)
    /// - Signer: This account must sign the transaction
    #[account(mut)]
    pub user: Signer<'info>,

    /// The System Program is needed for creating new accounts
    /// This is a built-in Solana program
    pub system_program: Program<'info, System>,
}

/// Accounts for Increment instruction
#[derive(Accounts)]
pub struct Increment<'info> {
    /// The counter to increment
    /// - mut: We'll modify this account's data
    #[account(mut)]
    pub counter: Account<'info, Counter>,

    /// The user calling increment (must be the authority)
    pub user: Signer<'info>,
}

/// Accounts for Decrement instruction
#[derive(Accounts)]
pub struct Decrement<'info> {
    #[account(mut)]
    pub counter: Account<'info, Counter>,

    pub user: Signer<'info>,
}

/// Accounts for SetCount instruction
#[derive(Accounts)]
pub struct SetCount<'info> {
    #[account(mut)]
    pub counter: Account<'info, Counter>,

    pub user: Signer<'info>,
}

/// Accounts for TransferAuthority instruction
#[derive(Accounts)]
pub struct TransferAuthority<'info> {
    #[account(mut)]
    pub counter: Account<'info, Counter>,

    pub user: Signer<'info>,
}

// ============================================================================
// DATA STRUCTURES
// ============================================================================

/// The Counter account structure
/// This defines what data is stored in the counter account on-chain
///
/// In Solana, all data must be explicitly defined in accounts
/// Unlike Ethereum's storage slots, Solana accounts are like files with structured data
#[account]
#[derive(InitSpace)] // Automatically calculate the space needed
pub struct Counter {
    /// The current count value
    /// u64 = unsigned 64-bit integer (0 to 18,446,744,073,709,551,615)
    pub count: u64,

    /// The public key of the authority (owner) of this counter
    /// Pubkey is 32 bytes - it's a Solana account address
    pub authority: Pubkey,
}

// ============================================================================
// ERROR CODES
// ============================================================================

/// Custom error codes for our program
/// These provide better error messages than generic errors
#[error_code]
pub enum CounterError {
    /// 6000 - Unauthorized: Only the authority can perform this action
    #[msg("You are not authorized to perform this action")]
    Unauthorized,

    /// 6001 - Underflow: Cannot decrement below zero
    #[msg("Cannot decrement counter below zero")]
    Underflow,
}

// ============================================================================
// KEY SOLANA CONCEPTS DEMONSTRATED IN THIS PROGRAM:
// ============================================================================
//
// 1. ACCOUNTS: Everything in Solana is an account
//    - Programs are accounts (executable)
//    - Data is stored in accounts (like Counter)
//    - Users are accounts (keypairs)
//
// 2. RENT: Accounts require SOL to be stored on-chain
//    - You pay rent to keep data on Solana
//    - If you deposit enough (2 years of rent), the account is "rent-exempt"
//
// 3. INSTRUCTIONS: Programs expose instructions (like functions)
//    - Each instruction specifies which accounts it needs
//    - Instructions can only modify accounts they receive
//
// 4. SIGNERS: Transactions must be signed
//    - The user signing proves they authorize the transaction
//    - Only the private key holder can sign
//
// 5. PROGRAM DERIVED ADDRESSES (PDAs): Not used here, but important
//    - Accounts that are controlled by programs, not users
//    - Derived deterministically from seeds
//
// 6. SERIALIZATION: Data is serialized to binary format
//    - Anchor uses Borsh serialization by default
//    - The first 8 bytes are a "discriminator" (account type identifier)
//
// 7. CROSS-PROGRAM INVOCATIONS (CPIs): Not used here
//    - Programs can call other programs
//    - Like contract calls in Ethereum
//
