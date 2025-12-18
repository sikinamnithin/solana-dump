/**
 * STANDALONE CLIENT FOR COUNTER PROGRAM
 *
 * This script demonstrates how to interact with a deployed Solana program
 * Run with: npm run client
 */

import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorProvider, Wallet } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import fs from "fs";
import path from "path";

// Import the IDL (Interface Definition Language) - describes your program's interface
// This is auto-generated from your Rust code by Anchor
const idl = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../target/idl/counter.json"), "utf8")
);

async function main() {
  console.log("=".repeat(80));
  console.log("SOLANA COUNTER PROGRAM - CLIENT INTERACTION");
  console.log("=".repeat(80));

  // ============================================================================
  // STEP 1: Set up connection to Solana cluster
  // ============================================================================

  // Connect to local validator (or change to devnet/mainnet)
  const connection = new Connection("http://localhost:8899", "confirmed");

  // Load your wallet keypair from the filesystem
  // This is your "account" - it has a public key (address) and private key (for signing)
  const walletKeypairPath = path.join(
    process.env.HOME!,
    ".config/solana/id.json"
  );

  let wallet: Wallet;
  if (fs.existsSync(walletKeypairPath)) {
    const walletKeypair = Keypair.fromSecretKey(
      new Uint8Array(JSON.parse(fs.readFileSync(walletKeypairPath, "utf8")))
    );
    wallet = new Wallet(walletKeypair);
  } else {
    console.log("Wallet not found. Generating a new one...");
    wallet = new Wallet(Keypair.generate());
  }

  console.log("\n[Connection Info]");
  console.log("Cluster:", connection.rpcEndpoint);
  console.log("Wallet:", wallet.publicKey.toString());

  // Check wallet balance
  const balance = await connection.getBalance(wallet.publicKey);
  console.log("Balance:", balance / anchor.web3.LAMPORTS_PER_SOL, "SOL");

  if (balance === 0) {
    console.log("\n⚠️  Warning: Wallet has no SOL!");
    console.log("To get SOL on localnet, run: solana airdrop 2");
    console.log("To get SOL on devnet, run: solana airdrop 2 --url devnet");
    return;
  }

  // ============================================================================
  // STEP 2: Set up the program
  // ============================================================================

  // Create a provider - combines connection and wallet
  const provider = new AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });

  // Get the program ID from the IDL or Anchor.toml
  const programId = new PublicKey(idl.address);

  // Create program instance
  const program = new Program(idl, provider);

  console.log("\n[Program Info]");
  console.log("Program ID:", programId.toString());

  // ============================================================================
  // STEP 3: Create a new counter account
  // ============================================================================

  console.log("\n" + "=".repeat(80));
  console.log("CREATING NEW COUNTER");
  console.log("=".repeat(80));

  // Generate a new keypair for the counter
  const counterKeypair = Keypair.generate();
  console.log("Counter Address:", counterKeypair.publicKey.toString());

  // Initialize the counter
  try {
    const tx = await program.methods
      .initialize()
      .accounts({
        counter: counterKeypair.publicKey,
        user: wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([counterKeypair])
      .rpc();

    console.log("✓ Counter initialized!");
    console.log("Transaction:", tx);

    // Wait for confirmation
    await connection.confirmTransaction(tx, "confirmed");
  } catch (error) {
    console.error("Error initializing counter:", error);
    return;
  }

  // ============================================================================
  // STEP 4: Fetch and display counter data
  // ============================================================================

  async function displayCounter() {
    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    console.log("\n[Counter State]");
    console.log("Count:", counterAccount.count.toString());
    console.log("Authority:", counterAccount.authority.toString());
  }

  await displayCounter();

  // ============================================================================
  // STEP 5: Increment the counter
  // ============================================================================

  console.log("\n" + "=".repeat(80));
  console.log("INCREMENTING COUNTER");
  console.log("=".repeat(80));

  for (let i = 1; i <= 3; i++) {
    const tx = await program.methods
      .increment()
      .accounts({
        counter: counterKeypair.publicKey,
        user: wallet.publicKey,
      })
      .rpc();

    console.log(`Increment ${i} - Transaction:`, tx);
    await connection.confirmTransaction(tx, "confirmed");
  }

  await displayCounter();

  // ============================================================================
  // STEP 6: Set counter to a specific value
  // ============================================================================

  console.log("\n" + "=".repeat(80));
  console.log("SETTING COUNTER VALUE");
  console.log("=".repeat(80));

  const newValue = 100;
  const tx = await program.methods
    .setCount(new anchor.BN(newValue))
    .accounts({
      counter: counterKeypair.publicKey,
      user: wallet.publicKey,
    })
    .rpc();

  console.log(`Set count to ${newValue} - Transaction:`, tx);
  await connection.confirmTransaction(tx, "confirmed");

  await displayCounter();

  // ============================================================================
  // STEP 7: Decrement the counter
  // ============================================================================

  console.log("\n" + "=".repeat(80));
  console.log("DECREMENTING COUNTER");
  console.log("=".repeat(80));

  const decrementTx = await program.methods
    .decrement()
    .accounts({
      counter: counterKeypair.publicKey,
      user: wallet.publicKey,
    })
    .rpc();

  console.log("Decrement - Transaction:", decrementTx);
  await connection.confirmTransaction(decrementTx, "confirmed");

  await displayCounter();

  // ============================================================================
  // STEP 8: Get transaction details
  // ============================================================================

  console.log("\n" + "=".repeat(80));
  console.log("TRANSACTION DETAILS");
  console.log("=".repeat(80));

  const txDetails = await connection.getTransaction(decrementTx, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });

  if (txDetails) {
    console.log("\nTransaction Slot:", txDetails.slot);
    console.log("Block Time:", new Date(txDetails.blockTime! * 1000).toISOString());
    console.log("Fee:", txDetails.meta?.fee, "lamports");

    // Show logs (including msg! from the program)
    console.log("\nProgram Logs:");
    txDetails.meta?.logMessages?.forEach((log) => {
      console.log(" ", log);
    });
  }

  // ============================================================================
  // STEP 9: Subscribe to account changes (Real-time updates)
  // ============================================================================

  console.log("\n" + "=".repeat(80));
  console.log("SUBSCRIBING TO ACCOUNT CHANGES");
  console.log("=".repeat(80));
  console.log("Watching for changes to the counter account...");
  console.log("(Press Ctrl+C to exit)");

  // Subscribe to account changes
  const subscriptionId = connection.onAccountChange(
    counterKeypair.publicKey,
    (accountInfo) => {
      // Deserialize the account data
      const counterData = program.coder.accounts.decode(
        "counter",
        accountInfo.data
      );

      console.log("\n🔔 Account updated!");
      console.log("New count:", counterData.count.toString());
      console.log("Authority:", counterData.authority.toString());
    },
    "confirmed"
  );

  // Make one more change to trigger the subscription
  setTimeout(async () => {
    console.log("\nMaking a change to trigger subscription...");
    await program.methods
      .increment()
      .accounts({
        counter: counterKeypair.publicKey,
        user: wallet.publicKey,
      })
      .rpc();
  }, 2000);

  // Keep the script running
  // In a real app, you'd unsubscribe when done: connection.removeAccountChangeListener(subscriptionId)
}

// ============================================================================
// KEY CONCEPTS DEMONSTRATED:
// ============================================================================
//
// 1. CONNECTION: Connect to Solana cluster (local/devnet/mainnet)
// 2. WALLET: Load keypair to sign transactions
// 3. PROVIDER: Combines connection + wallet
// 4. PROGRAM: Interact with deployed program via IDL
// 5. TRANSACTIONS: Create, send, and confirm transactions
// 6. ACCOUNT DATA: Fetch and deserialize account data
// 7. LOGS: Read program logs from transactions
// 8. SUBSCRIPTIONS: Listen for real-time account changes
//
// TRY MODIFYING THIS SCRIPT:
// - Change the RPC endpoint to devnet
// - Add error handling
// - Create multiple counter accounts
// - Try transferring authority
// - Add a CLI menu for user interaction
//

main().catch((error) => {
  console.error("Error:", error);
  process.exit(1);
});
