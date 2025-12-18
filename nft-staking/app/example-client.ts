/**
 * EXAMPLE CLIENT - HOW TO USE THE NFT STAKING PROGRAM
 *
 * This file shows real-world usage examples of the staking program.
 * Use this as a reference for building your own frontend or CLI.
 */

import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { NftStaking } from "../target/types/nft_staking";
import {
  getOrCreateAssociatedTokenAccount,
  getAccount,
} from "@solana/spl-token";

// ============================================================================
// CONFIGURATION
// ============================================================================

const PROGRAM_ID = "StakeNFT111111111111111111111111111111111111";
const RPC_URL = "https://api.devnet.solana.com"; // or localhost

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Initialize connection to Solana
 */
function getProvider(wallet: anchor.Wallet) {
  const connection = new anchor.web3.Connection(RPC_URL, "confirmed");
  return new anchor.AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });
}

/**
 * Derive the pool PDA for a given authority
 */
function getPoolPda(authority: anchor.web3.PublicKey, programId: anchor.web3.PublicKey) {
  return anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("pool"), authority.toBuffer()],
    programId
  );
}

/**
 * Derive the user stake PDA
 */
function getUserStakePda(
  user: anchor.web3.PublicKey,
  pool: anchor.web3.PublicKey,
  nftMint: anchor.web3.PublicKey,
  programId: anchor.web3.PublicKey
) {
  return anchor.web3.PublicKey.findProgramAddressSync(
    [
      Buffer.from("user-stake"),
      user.toBuffer(),
      pool.toBuffer(),
      nftMint.toBuffer(),
    ],
    programId
  );
}

/**
 * Get the vault PDA (associated token account for the pool)
 */
function getVaultPda(
  pool: anchor.web3.PublicKey,
  nftMint: anchor.web3.PublicKey,
  programId: anchor.web3.PublicKey
) {
  return anchor.web3.PublicKey.findProgramAddressSync(
    [
      Buffer.from("vault"),
      pool.toBuffer(),
      nftMint.toBuffer(),
    ],
    programId
  );
}

// ============================================================================
// MAIN FUNCTIONS
// ============================================================================

/**
 * EXAMPLE 1: Initialize a staking pool
 *
 * Call this once to create a new staking pool.
 * Only the pool authority (admin) needs to do this.
 */
export async function initializePool(
  program: Program<NftStaking>,
  authority: anchor.web3.Keypair,
  rewardMint: anchor.web3.PublicKey,
  rewardRatePerSecond: number // e.g., 1_000_000 = 1 token/sec with 6 decimals
) {
  console.log("Initializing staking pool...");

  // Derive pool PDA
  const [poolPda, bump] = getPoolPda(authority.publicKey, program.programId);

  // Call the program
  const tx = await program.methods
    .initializePool(new anchor.BN(rewardRatePerSecond), bump)
    .accounts({
      pool: poolPda,
      rewardMint: rewardMint,
      authority: authority.publicKey,
    })
    .signers([authority])
    .rpc();

  console.log("✅ Pool initialized!");
  console.log("   Pool address:", poolPda.toBase58());
  console.log("   Transaction:", tx);

  return poolPda;
}

/**
 * EXAMPLE 2: Stake an NFT
 *
 * Call this when a user wants to stake their NFT.
 */
export async function stakeNft(
  program: Program<NftStaking>,
  user: anchor.web3.Keypair,
  poolAddress: anchor.web3.PublicKey,
  nftMint: anchor.web3.PublicKey,
  userNftAccount: anchor.web3.PublicKey
) {
  console.log("Staking NFT...");

  const provider = program.provider as anchor.AnchorProvider;

  // Derive PDAs
  const [userStakePda] = getUserStakePda(
    user.publicKey,
    poolAddress,
    nftMint,
    program.programId
  );

  const [vaultNftAccount] = getVaultPda(
    poolAddress,
    nftMint,
    program.programId
  );

  // Call the program
  const tx = await program.methods
    .stakeNft()
    .accounts({
      pool: poolAddress,
      userStake: userStakePda,
      nftMint: nftMint,
      userNftAccount: userNftAccount,
      vaultNftAccount: vaultNftAccount,
      user: user.publicKey,
    })
    .signers([user])
    .rpc();

  console.log("✅ NFT staked!");
  console.log("   Transaction:", tx);

  // Fetch and display stake info
  const stakeInfo = await program.account.userStake.fetch(userStakePda);
  console.log("   Stake time:", new Date(stakeInfo.stakeTime.toNumber() * 1000));
}

/**
 * EXAMPLE 3: Claim rewards
 *
 * Call this to claim accumulated rewards without unstaking.
 */
export async function claimRewards(
  program: Program<NftStaking>,
  user: anchor.web3.Keypair,
  poolAddress: anchor.web3.PublicKey,
  nftMint: anchor.web3.PublicKey,
  userRewardAccount: anchor.web3.PublicKey
) {
  console.log("Claiming rewards...");

  const provider = program.provider as anchor.AnchorProvider;

  // Get pool info to find reward mint
  const poolInfo = await program.account.stakingPool.fetch(poolAddress);

  // Derive user stake PDA
  const [userStakePda] = getUserStakePda(
    user.publicKey,
    poolAddress,
    nftMint,
    program.programId
  );

  // Get balance before
  const balanceBefore = await getAccount(provider.connection, userRewardAccount);

  // Call the program
  const tx = await program.methods
    .claimRewards()
    .accounts({
      pool: poolAddress,
      userStake: userStakePda,
      rewardMint: poolInfo.rewardMint,
      userRewardAccount: userRewardAccount,
      user: user.publicKey,
    })
    .signers([user])
    .rpc();

  // Get balance after
  const balanceAfter = await getAccount(provider.connection, userRewardAccount);
  const rewardsClaimed = balanceAfter.amount - balanceBefore.amount;

  console.log("✅ Rewards claimed!");
  console.log("   Amount:", rewardsClaimed.toString(), "tokens");
  console.log("   Transaction:", tx);
}

/**
 * EXAMPLE 4: Unstake NFT
 *
 * Call this to unstake the NFT and claim final rewards.
 */
export async function unstakeNft(
  program: Program<NftStaking>,
  user: anchor.web3.Keypair,
  poolAddress: anchor.web3.PublicKey,
  nftMint: anchor.web3.PublicKey,
  userNftAccount: anchor.web3.PublicKey,
  userRewardAccount: anchor.web3.PublicKey
) {
  console.log("Unstaking NFT...");

  const provider = program.provider as anchor.AnchorProvider;

  // Get pool info
  const poolInfo = await program.account.stakingPool.fetch(poolAddress);

  // Derive PDAs
  const [userStakePda] = getUserStakePda(
    user.publicKey,
    poolAddress,
    nftMint,
    program.programId
  );

  const [vaultNftAccount] = getVaultPda(
    poolAddress,
    nftMint,
    program.programId
  );

  // Call the program
  const tx = await program.methods
    .unstakeNft()
    .accounts({
      pool: poolAddress,
      userStake: userStakePda,
      nftMint: nftMint,
      userNftAccount: userNftAccount,
      vaultNftAccount: vaultNftAccount,
      rewardMint: poolInfo.rewardMint,
      userRewardAccount: userRewardAccount,
      user: user.publicKey,
    })
    .signers([user])
    .rpc();

  console.log("✅ NFT unstaked!");
  console.log("   Transaction:", tx);
}

/**
 * EXAMPLE 5: Calculate pending rewards (VIEW ONLY)
 *
 * This doesn't make a transaction - just calculates what rewards
 * would be claimable right now.
 */
export async function getPendingRewards(
  program: Program<NftStaking>,
  poolAddress: anchor.web3.PublicKey,
  userStakePda: anchor.web3.PublicKey
): Promise<number> {
  // Fetch pool and stake info
  const poolInfo = await program.account.stakingPool.fetch(poolAddress);
  const stakeInfo = await program.account.userStake.fetch(userStakePda);

  // Get current time
  const currentTime = Math.floor(Date.now() / 1000);

  // Calculate time elapsed since last claim
  const timeElapsed = currentTime - stakeInfo.lastClaimTime.toNumber();

  // Calculate rewards
  const rewards = timeElapsed * poolInfo.rewardRatePerSecond.toNumber();

  return rewards;
}

/**
 * EXAMPLE 6: Update reward rate (ADMIN ONLY)
 *
 * Only the pool authority can call this.
 */
export async function updateRewardRate(
  program: Program<NftStaking>,
  authority: anchor.web3.Keypair,
  poolAddress: anchor.web3.PublicKey,
  newRate: number
) {
  console.log("Updating reward rate...");

  const tx = await program.methods
    .updateRewardRate(new anchor.BN(newRate))
    .accounts({
      pool: poolAddress,
      authority: authority.publicKey,
    })
    .signers([authority])
    .rpc();

  console.log("✅ Reward rate updated!");
  console.log("   New rate:", newRate, "tokens/second");
  console.log("   Transaction:", tx);
}

// ============================================================================
// USAGE EXAMPLE (PSEUDO-CODE)
// ============================================================================

/*

// 1. Set up connection
const wallet = // ... your wallet
const provider = getProvider(wallet);
const program = // ... load program

// 2. Admin: Initialize pool
const poolAddress = await initializePool(
  program,
  adminKeypair,
  rewardMintAddress,
  1_000_000 // 1 token per second
);

// 3. User: Stake NFT
await stakeNft(
  program,
  userKeypair,
  poolAddress,
  nftMintAddress,
  userNftAccountAddress
);

// 4. Wait some time...
// setTimeout(() => { ... }, 10000);

// 5. User: Claim rewards
await claimRewards(
  program,
  userKeypair,
  poolAddress,
  nftMintAddress,
  userRewardAccountAddress
);

// 6. User: Check pending rewards (before claiming)
const pending = await getPendingRewards(
  program,
  poolAddress,
  userStakePdaAddress
);
console.log("Pending rewards:", pending);

// 7. User: Unstake NFT
await unstakeNft(
  program,
  userKeypair,
  poolAddress,
  nftMintAddress,
  userNftAccountAddress,
  userRewardAccountAddress
);

*/

// ============================================================================
// REACT EXAMPLE (Pseudo-code for a web frontend)
// ============================================================================

/*

import { useWallet } from '@solana/wallet-adapter-react';
import { useAnchorWallet } from '@solana/wallet-adapter-react';

function StakingComponent() {
  const wallet = useAnchorWallet();
  const [program, setProgram] = useState(null);
  const [pendingRewards, setPendingRewards] = useState(0);

  // Initialize program
  useEffect(() => {
    if (wallet) {
      const provider = getProvider(wallet);
      const program = new Program(IDL, PROGRAM_ID, provider);
      setProgram(program);
    }
  }, [wallet]);

  // Update pending rewards every 5 seconds
  useEffect(() => {
    if (!program) return;

    const interval = setInterval(async () => {
      const rewards = await getPendingRewards(
        program,
        poolAddress,
        userStakePda
      );
      setPendingRewards(rewards);
    }, 5000);

    return () => clearInterval(interval);
  }, [program]);

  // Handler for staking
  const handleStake = async () => {
    await stakeNft(program, wallet, poolAddress, nftMint, userNftAccount);
    alert("NFT staked successfully!");
  };

  // Handler for claiming
  const handleClaim = async () => {
    await claimRewards(program, wallet, poolAddress, nftMint, userRewardAccount);
    alert("Rewards claimed!");
  };

  return (
    <div>
      <h2>NFT Staking</h2>
      <p>Pending Rewards: {pendingRewards / 1_000_000} tokens</p>
      <button onClick={handleStake}>Stake NFT</button>
      <button onClick={handleClaim}>Claim Rewards</button>
    </div>
  );
}

*/

export {};
