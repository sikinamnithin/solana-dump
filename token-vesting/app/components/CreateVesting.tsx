'use client';

import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, Keypair } from '@solana/web3.js';
import { Program, AnchorProvider, BN, web3 } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddress, createAssociatedTokenAccountInstruction } from '@solana/spl-token';
import { useState } from 'react';
import idl from '../token_vesting.json';

const PROGRAM_ID = new PublicKey('YX7NekYqBdajibeV4uvToKjsNtgxCPQxJpPX2dJyS9X');
const TOKEN_MINT = new PublicKey('AfLDWnWoBoXepiwkeDPq5jb7psUHT2zepHFA9MSS5Q31');

export function CreateVesting() {
  const { connection } = useConnection();
  const wallet = useWallet();

  const [beneficiary, setBeneficiary] = useState('');
  const [amount, setAmount] = useState('');
  const [startTime, setStartTime] = useState('');
  const [cliffDuration, setCliffDuration] = useState('');
  const [vestingDuration, setVestingDuration] = useState('');
  const [revocable, setRevocable] = useState(true);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const createVestingSchedule = async () => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      setStatus('Please connect your wallet');
      return;
    }

    try {
      setLoading(true);
      setStatus('Creating vesting schedule...');

      const provider = new AnchorProvider(
        connection,
        wallet as any,
        { commitment: 'confirmed' }
      );

      const program = new Program(idl as any, provider);

      const vestingScheduleKeypair = Keypair.generate();
      const beneficiaryPubkey = new PublicKey(beneficiary);

      const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('vault'), vestingScheduleKeypair.publicKey.toBuffer()],
        PROGRAM_ID
      );

      const companyTokenAccount = await getAssociatedTokenAddress(
        TOKEN_MINT,
        wallet.publicKey
      );

      const beneficiaryTokenAccount = await getAssociatedTokenAddress(
        TOKEN_MINT,
        beneficiaryPubkey
      );

      const currentTime = Math.floor(Date.now() / 1000);
      const startTimestamp = startTime ? new Date(startTime).getTime() / 1000 : currentTime + 60;

      const tx = await program.methods
        .createVesting(
          new BN(parseFloat(amount) * 1e9),
          new BN(Math.floor(startTimestamp)),
          new BN(parseInt(cliffDuration)),
          new BN(parseInt(vestingDuration)),
          revocable
        )
        .accounts({
          company: wallet.publicKey,
          beneficiary: beneficiaryPubkey,
          vestingSchedule: vestingScheduleKeypair.publicKey,
          vault: vaultPda,
          mint: TOKEN_MINT,
          companyTokenAccount,
          beneficiaryTokenAccount,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([vestingScheduleKeypair])
        .rpc();

      setStatus(`Success! Vesting schedule created. TX: ${tx}`);
      console.log('Vesting Schedule:', vestingScheduleKeypair.publicKey.toString());
      console.log('Transaction:', tx);

      setBeneficiary('');
      setAmount('');
      setStartTime('');
      setCliffDuration('');
      setVestingDuration('');
    } catch (error: any) {
      console.error('Error:', error);
      setStatus(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: '#1f2937' }}>
        Create Vesting Schedule
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
            Beneficiary Address
          </label>
          <input
            type="text"
            value={beneficiary}
            onChange={(e) => setBeneficiary(e.target.value)}
            placeholder="Beneficiary wallet address"
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '1rem'
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Amount (tokens)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1000"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '2px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Start Time
            </label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '2px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem'
              }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Cliff Duration (seconds)
            </label>
            <input
              type="number"
              value={cliffDuration}
              onChange={(e) => setCliffDuration(e.target.value)}
              placeholder="86400 (1 day)"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '2px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Vesting Duration (seconds)
            </label>
            <input
              type="number"
              value={vestingDuration}
              onChange={(e) => setVestingDuration(e.target.value)}
              placeholder="2592000 (30 days)"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '2px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem'
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            id="revocable"
            checked={revocable}
            onChange={(e) => setRevocable(e.target.checked)}
            style={{ width: '1.25rem', height: '1.25rem' }}
          />
          <label htmlFor="revocable" style={{ fontWeight: '500' }}>
            Revocable (company can revoke vesting)
          </label>
        </div>

        <button
          onClick={createVestingSchedule}
          disabled={loading || !wallet.connected}
          style={{
            width: '100%',
            padding: '1rem',
            background: loading || !wallet.connected ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '1.1rem',
            fontWeight: 'bold',
            cursor: loading || !wallet.connected ? 'not-allowed' : 'pointer',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => {
            if (!loading && wallet.connected) {
              e.currentTarget.style.transform = 'translateY(-2px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          {loading ? 'Creating...' : 'Create Vesting Schedule'}
        </button>

        {status && (
          <div style={{
            padding: '1rem',
            background: status.includes('Error') ? '#fee2e2' : '#d1fae5',
            border: `2px solid ${status.includes('Error') ? '#ef4444' : '#10b981'}`,
            borderRadius: '8px',
            color: status.includes('Error') ? '#991b1b' : '#065f46',
            wordBreak: 'break-all'
          }}>
            {status}
          </div>
        )}
      </div>
    </div>
  );
}
