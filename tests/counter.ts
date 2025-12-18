/**
 * SOLANA COUNTER PROGRAM - TEST FILE
 *
 * This file demonstrates how to interact with a Solana program using TypeScript
 * It serves both as a test suite and as a learning resource
 */

import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair } from "@solana/web3.js";
import { Counter } from "../target/types/counter";
import { assert } from "chai";

describe("counter", () => {
  // ============================================================================
  // SETUP
  // ============================================================================

  // Configure the client to use the local cluster (validator running on your machine)
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  // Get a reference to the deployed Counter program
  // This is type-safe thanks to the generated TypeScript types
  const program = anchor.workspace.Counter as Program<Counter>;

  // Generate a new keypair for the counter account
  // In Solana, you typically generate keypairs for new accounts client-side
  const counterKeypair = Keypair.generate();

  console.log("Program ID:", program.programId.toString());
  console.log("Counter Account:", counterKeypair.publicKey.toString());
  console.log("User (Authority):", provider.wallet.publicKey.toString());

  // ============================================================================
  // TEST 1: Initialize Counter
  // ============================================================================

  it("Initializes the counter", async () => {
    console.log("\n=== TEST 1: Initialize Counter ===");

    // Call the initialize instruction
    // The tx() method creates and sends a transaction
    const tx = await program.methods
      .initialize()                    // Call the 'initialize' instruction
      .accounts({
        counter: counterKeypair.publicKey,  // The counter account to create
        user: provider.wallet.publicKey,    // The user (pays for account creation)
        systemProgram: anchor.web3.SystemProgram.programId, // System program
      })
      .signers([counterKeypair])       // Sign with the counter keypair (required for new account)
      .rpc();                          // Send the transaction via RPC

    console.log("Transaction signature:", tx);

    // Fetch the counter account data from the blockchain
    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    // Verify the counter was initialized correctly
    assert.equal(counterAccount.count.toNumber(), 0, "Count should be 0");
    assert.equal(
      counterAccount.authority.toString(),
      provider.wallet.publicKey.toString(),
      "Authority should be the user"
    );

    console.log("Counter initialized with count:", counterAccount.count.toNumber());
    console.log("Authority:", counterAccount.authority.toString());
  });

  // ============================================================================
  // TEST 2: Increment Counter
  // ============================================================================

  it("Increments the counter", async () => {
    console.log("\n=== TEST 2: Increment Counter ===");

    // Increment the counter
    const tx = await program.methods
      .increment()
      .accounts({
        counter: counterKeypair.publicKey,
        user: provider.wallet.publicKey,
      })
      .rpc();

    console.log("Transaction signature:", tx);

    // Fetch updated account data
    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(counterAccount.count.toNumber(), 1, "Count should be 1");
    console.log("Counter incremented to:", counterAccount.count.toNumber());
  });

  // ============================================================================
  // TEST 3: Increment Multiple Times
  // ============================================================================

  it("Increments the counter multiple times", async () => {
    console.log("\n=== TEST 3: Multiple Increments ===");

    // Increment 5 times
    for (let i = 0; i < 5; i++) {
      await program.methods
        .increment()
        .accounts({
          counter: counterKeypair.publicKey,
          user: provider.wallet.publicKey,
        })
        .rpc();
    }

    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(counterAccount.count.toNumber(), 6, "Count should be 6");
    console.log("Counter after 5 more increments:", counterAccount.count.toNumber());
  });

  // ============================================================================
  // TEST 4: Decrement Counter
  // ============================================================================

  it("Decrements the counter", async () => {
    console.log("\n=== TEST 4: Decrement Counter ===");

    const tx = await program.methods
      .decrement()
      .accounts({
        counter: counterKeypair.publicKey,
        user: provider.wallet.publicKey,
      })
      .rpc();

    console.log("Transaction signature:", tx);

    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(counterAccount.count.toNumber(), 5, "Count should be 5");
    console.log("Counter decremented to:", counterAccount.count.toNumber());
  });

  // ============================================================================
  // TEST 5: Set Counter to Specific Value
  // ============================================================================

  it("Sets the counter to a specific value", async () => {
    console.log("\n=== TEST 5: Set Counter Value ===");

    const newValue = 42;

    const tx = await program.methods
      .setCount(new anchor.BN(newValue))  // BN = Big Number (for u64)
      .accounts({
        counter: counterKeypair.publicKey,
        user: provider.wallet.publicKey,
      })
      .rpc();

    console.log("Transaction signature:", tx);

    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(counterAccount.count.toNumber(), newValue, `Count should be ${newValue}`);
    console.log("Counter set to:", counterAccount.count.toNumber());
  });

  // ============================================================================
  // TEST 6: Transfer Authority
  // ============================================================================

  it("Transfers authority to a new user", async () => {
    console.log("\n=== TEST 6: Transfer Authority ===");

    // Generate a new keypair to transfer authority to
    const newAuthority = Keypair.generate();

    const tx = await program.methods
      .transferAuthority(newAuthority.publicKey)
      .accounts({
        counter: counterKeypair.publicKey,
        user: provider.wallet.publicKey,
      })
      .rpc();

    console.log("Transaction signature:", tx);

    const counterAccount = await program.account.counter.fetch(
      counterKeypair.publicKey
    );

    assert.equal(
      counterAccount.authority.toString(),
      newAuthority.publicKey.toString(),
      "Authority should be the new user"
    );

    console.log("Authority transferred to:", counterAccount.authority.toString());
  });

  // ============================================================================
  // TEST 7: Unauthorized Access (Should Fail)
  // ============================================================================

  it("Fails when unauthorized user tries to increment", async () => {
    console.log("\n=== TEST 7: Unauthorized Access ===");

    // Try to increment with the old authority (should fail)
    try {
      await program.methods
        .increment()
        .accounts({
          counter: counterKeypair.publicKey,
          user: provider.wallet.publicKey, // Old authority
        })
        .rpc();

      // If we get here, the test should fail
      assert.fail("Should have thrown an error");
    } catch (error) {
      // Expected error
      console.log("✓ Correctly rejected unauthorized access");
      assert.include(
        error.toString(),
        "Unauthorized",
        "Should throw Unauthorized error"
      );
    }
  });
});

// ============================================================================
// KEY CONCEPTS DEMONSTRATED:
// ============================================================================
//
// 1. PROGRAM INTERACTION:
//    - program.methods.instructionName() to call instructions
//    - .accounts() to specify which accounts to use
//    - .signers() to add additional signers
//    - .rpc() to send the transaction
//
// 2. ACCOUNT CREATION:
//    - Generate keypair client-side
//    - Pass keypair.publicKey as account address
//    - Sign with keypair for new account creation
//
// 3. FETCHING DATA:
//    - program.account.accountType.fetch(address)
//    - Returns deserialized account data
//
// 4. TRANSACTIONS:
//    - Each instruction call creates a transaction
//    - Transactions have a unique signature
//    - Transactions can fail (and should be handled)
//
// 5. BIG NUMBERS:
//    - Solana uses u64 for numbers
//    - In JavaScript, use anchor.BN (Big Number)
//    - Convert with .toNumber() for small values
//
// 6. ACCESS CONTROL:
//    - Tested by trying unauthorized access
//    - Programs enforce rules on-chain
//
