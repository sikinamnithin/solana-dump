import { Connection, PublicKey } from '@solana/web3.js';
import { Program, AnchorProvider } from '@coral-xyz/anchor';
import idl from './token_vesting.json';

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
const vestingScheduleAddress = new PublicKey('CQ1ACbFXmpb6NNMBKXS2irwfyea7iYhja4xPSGgAK7UE');

// Mock wallet for read-only access
const mockWallet = {
  publicKey: new PublicKey('11111111111111111111111111111111'),
  signTransaction: async () => { throw new Error('Not implemented'); },
  signAllTransactions: async () => { throw new Error('Not implemented'); },
};

const provider = new AnchorProvider(connection, mockWallet as any, {});
const program = new Program(idl as any, provider);

(async () => {
  // @ts-ignore - IDL types are correct at runtime
  const schedule = await program.account.vestingSchedule.fetch(vestingScheduleAddress);
  const now = Math.floor(Date.now() / 1000);

  console.log('\n' + '='.repeat(70));
  console.log('VESTING SCHEDULE DEBUG');
  console.log('='.repeat(70));
  console.log('Start Time (Unix):', schedule.startTime.toString());
  console.log('Start Time (UTC): ', new Date(schedule.startTime.toNumber() * 1000).toUTCString());
  console.log('Start Time (Local):', new Date(schedule.startTime.toNumber() * 1000).toString());
  console.log('');
  console.log('Current Time (Unix):', now);
  console.log('Current Time (UTC): ', new Date(now * 1000).toUTCString());
  console.log('Current Time (Local):', new Date(now * 1000).toString());
  console.log('');
  console.log('Time Elapsed:', now - schedule.startTime.toNumber(), 'seconds');
  console.log('Cliff Duration:', schedule.cliffDuration.toNumber(), 'seconds');
  console.log('Vesting Duration:', schedule.vestingDuration.toNumber(), 'seconds');
  console.log('');
  console.log('Has cliff passed?', now >= schedule.startTime.toNumber() + schedule.cliffDuration.toNumber());
  console.log('');

  const totalAmount = schedule.totalAmount.toNumber() / 1e9;
  const startTime = schedule.startTime.toNumber();
  const cliffDuration = schedule.cliffDuration.toNumber();
  const vestingDuration = schedule.vestingDuration.toNumber();

  let unlocked = 0;
  if (now >= startTime + cliffDuration) {
    if (now >= startTime + vestingDuration) {
      unlocked = totalAmount;
    } else {
      const elapsed = now - startTime;
      unlocked = (totalAmount * elapsed) / vestingDuration;
    }
  }

  console.log('Calculated Unlocked:', unlocked.toFixed(2), 'tokens');
  console.log('='.repeat(70) + '\n');
})();
