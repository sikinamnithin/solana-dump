/**
 * NFT STAKING PLATFORM - COMPREHENSIVE TESTS
 *
 * These tests demonstrate how to interact with the NFT staking program.
 * They serve both as tests and as examples for learning.
 *
 * Test Flow:
 * 1. Initialize the staking pool
 * 2. Create a mock NFT
 * 3. Stake the NFT
 * 4. Wait some time and claim rewards
 * 5. Unstake the NFT
 * 6. Update reward rate (admin function)
 */

import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { NftStaking } from "../target/types/nft_staking";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount,
} from "@solana/spl-token";
import { assert } from "chai";

describe("nft-staking", () => {
  // Configure the client to use the local cluster
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.NftStaking as Program<NftStaking>;

  // Test accounts
  const authority = provider.wallet; // Pool admin
  const user = anchor.web3.Keypair.generate(); // NFT staker

  // Account addresses (will be set during tests)
  let poolPda: anchor.web3.PublicKey;
  let poolBump: number;
  let rewardMint: anchor.web3.PublicKey;
  let nftMint: anchor.web3.PublicKey;
  let userNftAccount: anchor.web3.PublicKey;
  let userRewardAccount: anchor.web3.PublicKey;
  let vaultNftAccount: anchor.web3.PublicKey;
  let userStakePda: anchor.web3.PublicKey;

  // Test parameters
  const REWARD_RATE_PER_SECOND = new anchor.BN(1_000_000); // 1 token/second (assuming 6 decimals)
  const DECIMALS = 6;

  /**
   * HELPER FUNCTION: Wait for a specified number of seconds
   * Used to simulate time passing for reward accumulation
   */
  async function sleep(seconds: number) {
    return new Promise(resolve => setTimeout(resolve, seconds * 1000));
  }

  /**
   * STEP 0: Setup
   * Airdrop SOL to test accounts
   */
  before(async () => {
    // Airdrop SOL to user for transaction fees
    const airdropSig = await provider.connection.requestAirdrop(
      user.publicKey,
      2 * anchor.web3.LAMPORTS_PER_SOL
    );

    await provider.connection.confirmTransaction(airdropSig);

    console.log("\n🎯 Test Setup Complete");
    console.log("   Authority:", authority.publicKey.toBase58());
    console.log("   User:", user.publicKey.toBase58());
  });

  /**
   * TEST 1: Initialize the Staking Pool
   *
   * Creates:
   * - Pool PDA (configuration account)
   * - Reward token mint
   *
   * The pool authority becomes the mint authority for rewards
   */
  it("Initializes the staking pool", async () => {
    // Derive the pool PDA
    [poolPda, poolBump] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("pool"), authority.publicKey.toBuffer()],
      program.programId
    );

    // Create reward token mint
    // The pool PDA will be the mint authority (can mint rewards)
    rewardMint = await createMint(
      provider.connection,
      authority.payer,
      poolPda, // Pool is mint authority!
      null,
      DECIMALS
    );

    console.log("\n📦 Creating staking pool...");
    console.log("   Pool PDA:", poolPda.toBase58());
    console.log("   Reward Mint:", rewardMint.toBase58());

    // Initialize the pool
    const tx = await program.methods
      .initializePool(REWARD_RATE_PER_SECOND, poolBump)
      .accounts({
        pool: poolPda,
        rewardMint: rewardMint,
        authority: authority.publicKey,
      })
      .rpc();

    console.log("   Transaction:", tx);

    // Verify pool was created correctly
    const poolAccount = await program.account.stakingPool.fetch(poolPda);
    assert.equal(poolAccount.authority.toBase58(), authority.publicKey.toBase58());
    assert.equal(poolAccount.rewardMint.toBase58(), rewardMint.toBase58());
    assert.equal(poolAccount.rewardRatePerSecond.toNumber(), REWARD_RATE_PER_SECOND.toNumber());
    assert.equal(poolAccount.totalStaked.toNumber(), 0);

    console.log("   ✅ Pool initialized successfully!");
  });

  /**
   * TEST 2: Create a Mock NFT
   *
   * In a real scenario, this would be an existing NFT from a collection.
   * For testing, we create a simple SPL token with supply of 1 (NFT standard).
   */
  it("Creates a mock NFT for testing", async () => {
    // Create NFT mint (supply = 1)
    nftMint = await createMint(
      provider.connection,
      user, // User creates their own NFT
      user.publicKey, // User is mint authority
      null,
      0 // 0 decimals for NFT
    );

    // Create user's NFT token account
    const userNftAccountInfo = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      user,
      nftMint,
      user.publicKey
    );
    userNftAccount = userNftAccountInfo.address;

    // Mint 1 NFT to user
    await mintTo(
      provider.connection,
      user,
      nftMint,
      userNftAccount,
      user.publicKey,
      1 // Mint exactly 1 (NFT standard)
    );

    console.log("\n🎨 Mock NFT Created");
    console.log("   NFT Mint:", nftMint.toBase58());
    console.log("   User NFT Account:", userNftAccount.toBase58());

    // Verify user owns the NFT
    const nftAccountInfo = await getAccount(provider.connection, userNftAccount);
    assert.equal(nftAccountInfo.amount.toString(), "1");

    console.log("   ✅ User owns 1 NFT");
  });

  /**
   * TEST 3: Stake the NFT
   *
   * Process:
   * 1. Derive PDAs (user stake account, vault)
   * 2. Create user's reward token account
   * 3. Call stake_nft instruction
   * 4. Verify NFT is in vault and stake is recorded
   */
  it("Stakes the NFT", async () => {
    // Derive user stake PDA
    [userStakePda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("user-stake"),
        user.publicKey.toBuffer(),
        poolPda.toBuffer(),
        nftMint.toBuffer(),
      ],
      program.programId
    );

    // Get vault address (associated token account owned by pool)
    const [vaultPdaAddress] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("vault"),
        poolPda.toBuffer(),
        nftMint.toBuffer(),
      ],
      program.programId
    );

    // Create user's reward token account
    const userRewardAccountInfo = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      user,
      rewardMint,
      user.publicKey
    );
    userRewardAccount = userRewardAccountInfo.address;

    console.log("\n🔒 Staking NFT...");
    console.log("   User Stake PDA:", userStakePda.toBase58());

    // Stake the NFT
    const tx = await program.methods
      .stakeNft()
      .accounts({
        pool: poolPda,
        userStake: userStakePda,
        nftMint: nftMint,
        userNftAccount: userNftAccount,
        vaultNftAccount: vaultPdaAddress,
        user: user.publicKey,
      })
      .signers([user])
      .rpc();

    console.log("   Transaction:", tx);

    // Verify NFT is in vault
    const vaultAccount = await getAccount(provider.connection, vaultPdaAddress);
    assert.equal(vaultAccount.amount.toString(), "1");
    vaultNftAccount = vaultPdaAddress;

    // Verify user no longer has the NFT
    const userNftAccountInfo = await getAccount(provider.connection, userNftAccount);
    assert.equal(userNftAccountInfo.amount.toString(), "0");

    // Verify stake record was created
    const userStakeAccount = await program.account.userStake.fetch(userStakePda);
    assert.equal(userStakeAccount.user.toBase58(), user.publicKey.toBase58());
    assert.equal(userStakeAccount.nftMint.toBase58(), nftMint.toBase58());
    assert.equal(userStakeAccount.stakeCount.toNumber(), 1);

    console.log("   ✅ NFT staked successfully!");
    console.log("   Stake time:", new Date(userStakeAccount.stakeTime.toNumber() * 1000).toISOString());
  });

  /**
   * TEST 4: Claim Rewards (without unstaking)
   *
   * Process:
   * 1. Wait some time
   * 2. Call claim_rewards
   * 3. Verify reward tokens were minted to user
   */
  it("Claims rewards after some time", async () => {
    console.log("\n⏳ Waiting 5 seconds for rewards to accumulate...");
    await sleep(5);

    const userRewardBalanceBefore = await getAccount(provider.connection, userRewardAccount);
    console.log("   Reward balance before:", userRewardBalanceBefore.amount.toString());

    // Claim rewards
    const tx = await program.methods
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

    console.log("   Transaction:", tx);

    // Verify rewards were received
    const userRewardBalanceAfter = await getAccount(provider.connection, userRewardAccount);
    const rewardsClaimed = userRewardBalanceAfter.amount - userRewardBalanceBefore.amount;

    console.log("   Reward balance after:", userRewardBalanceAfter.amount.toString());
    console.log("   Rewards claimed:", rewardsClaimed.toString());

    // Should have received approximately 5 seconds worth of rewards
    // (5 seconds * 1_000_000 tokens/second = 5_000_000 tokens)
    assert.isAtLeast(Number(rewardsClaimed), 4_000_000, "Should have earned ~5 seconds of rewards");

    console.log("   ✅ Rewards claimed successfully!");
  });

  /**
   * TEST 5: Unstake NFT and Claim Final Rewards
   *
   * Process:
   * 1. Wait some more time
   * 2. Call unstake_nft
   * 3. Verify NFT returned to user
   * 4. Verify final rewards claimed
   * 5. Verify stake count updated
   */
  it("Unstakes the NFT and claims final rewards", async () => {
    console.log("\n⏳ Waiting 3 more seconds...");
    await sleep(3);

    const userRewardBalanceBefore = await getAccount(provider.connection, userRewardAccount);
    const userNftBalanceBefore = await getAccount(provider.connection, userNftAccount);

    console.log("\n🔓 Unstaking NFT...");
    console.log("   NFT balance before:", userNftBalanceBefore.amount.toString());
    console.log("   Reward balance before:", userRewardBalanceBefore.amount.toString());

    // Unstake
    const tx = await program.methods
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

    console.log("   Transaction:", tx);

    // Verify NFT returned to user
    const userNftBalanceAfter = await getAccount(provider.connection, userNftAccount);
    assert.equal(userNftBalanceAfter.amount.toString(), "1");

    // Verify vault is empty
    const vaultBalanceAfter = await getAccount(provider.connection, vaultNftAccount);
    assert.equal(vaultBalanceAfter.amount.toString(), "0");

    // Verify final rewards received
    const userRewardBalanceAfter = await getAccount(provider.connection, userRewardAccount);
    const finalRewards = userRewardBalanceAfter.amount - userRewardBalanceBefore.amount;

    console.log("   NFT balance after:", userNftBalanceAfter.amount.toString());
    console.log("   Reward balance after:", userRewardBalanceAfter.amount.toString());
    console.log("   Final rewards:", finalRewards.toString());

    // Verify stake count updated
    const userStakeAccount = await program.account.userStake.fetch(userStakePda);
    assert.equal(userStakeAccount.stakeCount.toNumber(), 0);

    // Verify pool stats updated
    const poolAccount = await program.account.stakingPool.fetch(poolPda);
    assert.equal(poolAccount.totalStaked.toNumber(), 0);

    console.log("   ✅ NFT unstaked successfully!");
    console.log("   Total time staked: ~8 seconds");
    console.log("   Total rewards earned:", userRewardBalanceAfter.amount.toString());
  });

  /**
   * TEST 6: Update Reward Rate (Admin Only)
   *
   * Demonstrates that only the pool authority can update the reward rate
   */
  it("Updates the reward rate (admin only)", async () => {
    const newRate = new anchor.BN(2_000_000); // Double the rate

    console.log("\n⚙️  Updating reward rate...");
    console.log("   New rate:", newRate.toString(), "tokens/second");

    const tx = await program.methods
      .updateRewardRate(newRate)
      .accounts({
        pool: poolPda,
        authority: authority.publicKey,
      })
      .rpc();

    console.log("   Transaction:", tx);

    // Verify rate was updated
    const poolAccount = await program.account.stakingPool.fetch(poolPda);
    assert.equal(poolAccount.rewardRatePerSecond.toNumber(), newRate.toNumber());

    console.log("   ✅ Reward rate updated!");
  });

  /**
   * TEST 7: Unauthorized Update Attempt (Should Fail)
   *
   * Verifies that non-authority users cannot update the reward rate
   */
  it("Fails to update reward rate with non-authority", async () => {
    const newRate = new anchor.BN(3_000_000);

    console.log("\n❌ Attempting unauthorized rate update...");

    try {
      await program.methods
        .updateRewardRate(newRate)
        .accounts({
          pool: poolPda,
          authority: user.publicKey, // User is NOT the authority
        })
        .signers([user])
        .rpc();

      // Should not reach here
      assert.fail("Should have thrown an error");
    } catch (error) {
      console.log("   ✅ Correctly rejected unauthorized update");
      assert.include(error.toString(), "A seeds constraint was violated");
    }
  });
});
