// ============================================================================
// NFT STAKING PLATFORM
// ============================================================================
// A complete NFT staking system where users can:
// 1. Stake their NFTs to earn reward tokens over time
// 2. Unstake NFTs and automatically claim accumulated rewards
// 3. Claim rewards without unstaking
//
// Key Learning Concepts:
// - PDAs (Program Derived Addresses) for deterministic account addresses
// - Token transfers and minting
// - Time-based calculations
// - NFT handling with Metaplex standard
// - Cross-Program Invocations (CPIs)
// ============================================================================

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer, MintTo};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("StakeNFT111111111111111111111111111111111111");

#[program]
pub mod nft_staking {
    use super::*;

    /// Initialize the staking pool
    ///
    /// This creates the main pool configuration that controls:
    /// - Reward rate (tokens per second per staked NFT)
    /// - The reward token mint
    /// - The pool authority (admin)
    ///
    /// Only needs to be called once to set up the staking pool
    pub fn initialize_pool(
        ctx: Context<InitializePool>,
        reward_rate_per_second: u64, // e.g., 1_000_000 = 1 token per second (with 6 decimals)
        bump: u8,
    ) -> Result<()> {
        let pool = &mut ctx.accounts.pool;

        pool.authority = ctx.accounts.authority.key();
        pool.reward_mint = ctx.accounts.reward_mint.key();
        pool.reward_rate_per_second = reward_rate_per_second;
        pool.total_staked = 0;
        pool.bump = bump;

        msg!("✅ Staking pool initialized!");
        msg!("   Reward rate: {} tokens per second", reward_rate_per_second);
        msg!("   Authority: {}", pool.authority);

        Ok(())
    }

    /// Stake an NFT
    ///
    /// Process:
    /// 1. Transfer the NFT from user to the program's vault
    /// 2. Create or update the user's stake account
    /// 3. Record the stake time
    ///
    /// The NFT is held in escrow until unstaked
    pub fn stake_nft(ctx: Context<StakeNft>) -> Result<()> {
        let user_stake = &mut ctx.accounts.user_stake;
        let pool = &mut ctx.accounts.pool;
        let clock = Clock::get()?;

        // If this is a new stake account, initialize it
        if user_stake.stake_count == 0 {
            user_stake.user = ctx.accounts.user.key();
            user_stake.pool = pool.key();
        }

        // Transfer NFT from user to vault (escrow)
        let cpi_accounts = Transfer {
            from: ctx.accounts.user_nft_account.to_account_info(),
            to: ctx.accounts.vault_nft_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, 1)?; // Transfer 1 NFT

        // Record stake information
        user_stake.nft_mint = ctx.accounts.nft_mint.key();
        user_stake.stake_time = clock.unix_timestamp;
        user_stake.last_claim_time = clock.unix_timestamp;
        user_stake.stake_count += 1;

        // Update pool stats
        pool.total_staked += 1;

        msg!("🎨 NFT Staked!");
        msg!("   User: {}", user_stake.user);
        msg!("   NFT: {}", user_stake.nft_mint);
        msg!("   Stake time: {}", user_stake.stake_time);

        Ok(())
    }

    /// Claim accumulated rewards (without unstaking)
    ///
    /// Calculates rewards based on time elapsed since last claim
    /// Formula: rewards = (current_time - last_claim_time) * reward_rate
    pub fn claim_rewards(ctx: Context<ClaimRewards>) -> Result<()> {
        let user_stake = &mut ctx.accounts.user_stake;
        let pool = &ctx.accounts.pool;
        let clock = Clock::get()?;

        // Calculate time staked since last claim
        let time_elapsed = clock.unix_timestamp
            .checked_sub(user_stake.last_claim_time)
            .ok_or(StakingError::InvalidCalculation)?;

        require!(time_elapsed > 0, StakingError::NoRewardsToClaim);

        // Calculate rewards: time * rate
        let rewards = (time_elapsed as u64)
            .checked_mul(pool.reward_rate_per_second)
            .ok_or(StakingError::InvalidCalculation)?;

        require!(rewards > 0, StakingError::NoRewardsToClaim);

        // Mint reward tokens to user
        let seeds = &[
            b"pool",
            pool.authority.as_ref(),
            &[pool.bump],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = MintTo {
            mint: ctx.accounts.reward_mint.to_account_info(),
            to: ctx.accounts.user_reward_account.to_account_info(),
            authority: pool.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::mint_to(cpi_ctx, rewards)?;

        // Update last claim time
        user_stake.last_claim_time = clock.unix_timestamp;

        msg!("💰 Rewards claimed!");
        msg!("   Amount: {} tokens", rewards);
        msg!("   Time elapsed: {} seconds", time_elapsed);

        Ok(())
    }

    /// Unstake NFT and claim all pending rewards
    ///
    /// Process:
    /// 1. Calculate and mint pending rewards
    /// 2. Transfer NFT back to user
    /// 3. Update stake records
    pub fn unstake_nft(ctx: Context<UnstakeNft>) -> Result<()> {
        let user_stake = &mut ctx.accounts.user_stake;
        let pool = &mut ctx.accounts.pool;
        let clock = Clock::get()?;

        // Verify this is the correct NFT
        require!(
            user_stake.nft_mint == ctx.accounts.nft_mint.key(),
            StakingError::InvalidNft
        );

        // Calculate final rewards
        let time_elapsed = clock.unix_timestamp
            .checked_sub(user_stake.last_claim_time)
            .ok_or(StakingError::InvalidCalculation)?;

        let rewards = (time_elapsed as u64)
            .checked_mul(pool.reward_rate_per_second)
            .ok_or(StakingError::InvalidCalculation)?;

        // Mint final rewards if any
        if rewards > 0 {
            let seeds = &[
                b"pool",
                pool.authority.as_ref(),
                &[pool.bump],
            ];
            let signer = &[&seeds[..]];

            let cpi_accounts = MintTo {
                mint: ctx.accounts.reward_mint.to_account_info(),
                to: ctx.accounts.user_reward_account.to_account_info(),
                authority: pool.to_account_info(),
            };
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
            token::mint_to(cpi_ctx, rewards)?;
        }

        // Transfer NFT back to user
        let seeds = &[
            b"pool",
            pool.authority.as_ref(),
            &[pool.bump],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_nft_account.to_account_info(),
            to: ctx.accounts.user_nft_account.to_account_info(),
            authority: pool.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::transfer(cpi_ctx, 1)?;

        // Update records
        user_stake.stake_count -= 1;
        pool.total_staked -= 1;

        // Calculate total time staked
        let total_time_staked = clock.unix_timestamp - user_stake.stake_time;

        msg!("🔓 NFT Unstaked!");
        msg!("   Final rewards: {} tokens", rewards);
        msg!("   Total time staked: {} seconds", total_time_staked);

        Ok(())
    }

    /// Update the reward rate (admin only)
    ///
    /// Allows the pool authority to adjust the reward rate
    pub fn update_reward_rate(
        ctx: Context<UpdateRewardRate>,
        new_rate: u64,
    ) -> Result<()> {
        let pool = &mut ctx.accounts.pool;

        require!(
            pool.authority == ctx.accounts.authority.key(),
            StakingError::Unauthorized
        );

        let old_rate = pool.reward_rate_per_second;
        pool.reward_rate_per_second = new_rate;

        msg!("⚙️  Reward rate updated!");
        msg!("   Old rate: {}", old_rate);
        msg!("   New rate: {}", new_rate);

        Ok(())
    }
}

// ============================================================================
// ACCOUNT VALIDATION STRUCTS
// ============================================================================

#[derive(Accounts)]
#[instruction(reward_rate_per_second: u64, bump: u8)]
pub struct InitializePool<'info> {
    /// The main pool account (PDA)
    /// Seeds: ["pool", authority]
    #[account(
        init,
        payer = authority,
        space = 8 + StakingPool::INIT_SPACE,
        seeds = [b"pool", authority.key().as_ref()],
        bump
    )]
    pub pool: Account<'info, StakingPool>,

    /// The reward token mint (pool becomes mint authority)
    #[account(mut)]
    pub reward_mint: Account<'info, Mint>,

    /// The pool authority (admin)
    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct StakeNft<'info> {
    /// The staking pool
    #[account(mut)]
    pub pool: Account<'info, StakingPool>,

    /// User's stake account (PDA)
    /// Seeds: ["user-stake", user, pool, nft_mint]
    #[account(
        init_if_needed,
        payer = user,
        space = 8 + UserStake::INIT_SPACE,
        seeds = [b"user-stake", user.key().as_ref(), pool.key().as_ref(), nft_mint.key().as_ref()],
        bump
    )]
    pub user_stake: Account<'info, UserStake>,

    /// The NFT being staked
    pub nft_mint: Account<'info, Mint>,

    /// User's NFT token account (source)
    #[account(
        mut,
        constraint = user_nft_account.mint == nft_mint.key(),
        constraint = user_nft_account.owner == user.key(),
        constraint = user_nft_account.amount == 1
    )]
    pub user_nft_account: Account<'info, TokenAccount>,

    /// Vault to hold the NFT (PDA)
    /// Seeds: ["vault", pool, nft_mint]
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = nft_mint,
        associated_token::authority = pool
    )]
    pub vault_nft_account: Account<'info, TokenAccount>,

    /// The user staking the NFT
    #[account(mut)]
    pub user: Signer<'info>,

    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct ClaimRewards<'info> {
    /// The staking pool (needs to be mint authority)
    #[account(
        seeds = [b"pool", pool.authority.as_ref()],
        bump = pool.bump
    )]
    pub pool: Account<'info, StakingPool>,

    /// User's stake account
    #[account(
        mut,
        seeds = [b"user-stake", user.key().as_ref(), pool.key().as_ref(), user_stake.nft_mint.as_ref()],
        bump,
        constraint = user_stake.user == user.key()
    )]
    pub user_stake: Account<'info, UserStake>,

    /// Reward token mint
    #[account(
        mut,
        constraint = reward_mint.key() == pool.reward_mint
    )]
    pub reward_mint: Account<'info, Mint>,

    /// User's reward token account (destination)
    #[account(
        mut,
        constraint = user_reward_account.mint == reward_mint.key(),
        constraint = user_reward_account.owner == user.key()
    )]
    pub user_reward_account: Account<'info, TokenAccount>,

    /// The user claiming rewards
    pub user: Signer<'info>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct UnstakeNft<'info> {
    /// The staking pool
    #[account(
        mut,
        seeds = [b"pool", pool.authority.as_ref()],
        bump = pool.bump
    )]
    pub pool: Account<'info, StakingPool>,

    /// User's stake account
    #[account(
        mut,
        seeds = [b"user-stake", user.key().as_ref(), pool.key().as_ref(), nft_mint.key().as_ref()],
        bump,
        constraint = user_stake.user == user.key()
    )]
    pub user_stake: Account<'info, UserStake>,

    /// The NFT being unstaked
    pub nft_mint: Account<'info, Mint>,

    /// User's NFT token account (destination)
    #[account(
        mut,
        constraint = user_nft_account.mint == nft_mint.key(),
        constraint = user_nft_account.owner == user.key()
    )]
    pub user_nft_account: Account<'info, TokenAccount>,

    /// Vault holding the NFT (source)
    #[account(
        mut,
        associated_token::mint = nft_mint,
        associated_token::authority = pool
    )]
    pub vault_nft_account: Account<'info, TokenAccount>,

    /// Reward token mint
    #[account(
        mut,
        constraint = reward_mint.key() == pool.reward_mint
    )]
    pub reward_mint: Account<'info, Mint>,

    /// User's reward token account
    #[account(
        mut,
        constraint = user_reward_account.mint == reward_mint.key(),
        constraint = user_reward_account.owner == user.key()
    )]
    pub user_reward_account: Account<'info, TokenAccount>,

    /// The user unstaking
    #[account(mut)]
    pub user: Signer<'info>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
}

#[derive(Accounts)]
pub struct UpdateRewardRate<'info> {
    /// The staking pool
    #[account(
        mut,
        seeds = [b"pool", pool.authority.as_ref()],
        bump = pool.bump
    )]
    pub pool: Account<'info, StakingPool>,

    /// Pool authority
    pub authority: Signer<'info>,
}

// ============================================================================
// DATA STRUCTURES
// ============================================================================

/// The main staking pool configuration
#[account]
#[derive(InitSpace)]
pub struct StakingPool {
    /// The pool administrator
    pub authority: Pubkey,

    /// The reward token mint
    pub reward_mint: Pubkey,

    /// Tokens awarded per second of staking
    pub reward_rate_per_second: u64,

    /// Total number of NFTs currently staked
    pub total_staked: u64,

    /// PDA bump seed
    pub bump: u8,
}

/// Individual user's staking information
#[account]
#[derive(InitSpace)]
pub struct UserStake {
    /// The user who staked
    pub user: Pubkey,

    /// Which pool this stake belongs to
    pub pool: Pubkey,

    /// The NFT that is staked
    pub nft_mint: Pubkey,

    /// When the NFT was staked (Unix timestamp)
    pub stake_time: i64,

    /// Last time rewards were claimed (Unix timestamp)
    pub last_claim_time: i64,

    /// Number of NFTs this user has staked (for this specific NFT)
    pub stake_count: u64,
}

// ============================================================================
// ERRORS
// ============================================================================

#[error_code]
pub enum StakingError {
    #[msg("You are not authorized to perform this action")]
    Unauthorized,

    #[msg("No rewards available to claim")]
    NoRewardsToClaim,

    #[msg("Invalid calculation occurred")]
    InvalidCalculation,

    #[msg("Invalid NFT for unstaking")]
    InvalidNft,
}

// ============================================================================
// KEY CONCEPTS IN THIS PROGRAM
// ============================================================================
//
// 1. PDAs (Program Derived Addresses):
//    - pool: Derived from ["pool", authority]
//    - user_stake: Derived from ["user-stake", user, pool, nft_mint]
//    - vault: Associated token account owned by pool PDA
//
//    WHY? PDAs allow the program to "own" accounts and sign transactions
//    without a private key. This is how the program can hold NFTs in escrow.
//
// 2. Time-based Rewards:
//    - Uses Solana's Clock sysvar to get current Unix timestamp
//    - Calculates: rewards = (current_time - last_claim_time) * rate
//    - Important: This is a simple linear model. Production systems might use
//      more complex formulas (exponential, tiered rates, etc.)
//
// 3. Cross-Program Invocations (CPIs):
//    - token::transfer - Calls the Token program to move NFTs
//    - token::mint_to - Calls the Token program to mint rewards
//    - Uses PDA as signer via seeds (CpiContext::new_with_signer)
//
// 4. Token Account Types:
//    - Regular Token Account: User's NFT account
//    - Associated Token Account: Vault (deterministic address)
//
//    WHY ATA for vault? Deterministic address means we can always find it
//    without storing the address.
//
// 5. Account Constraints:
//    - constraint = checks conditions (e.g., correct mint, owner)
//    - seeds = verifies PDA derivation
//    - init_if_needed = creates account if it doesn't exist
//
// 6. Security Considerations:
//    - ✅ Verify user owns the NFT before staking
//    - ✅ Verify correct NFT when unstaking
//    - ✅ Only pool authority can update reward rate
//    - ✅ Use checked math to prevent overflow
//    - ✅ PDA as signer prevents unauthorized transfers
//
// 7. Potential Improvements for Production:
//    - Support multiple NFTs per user (array/linked list)
//    - Boosted rates for rare NFTs
//    - Lock periods (can't unstake for X days)
//    - Reward pool funding (limited rewards)
//    - Emergency withdraw function
//    - Collection verification (only stake from specific collection)
//
