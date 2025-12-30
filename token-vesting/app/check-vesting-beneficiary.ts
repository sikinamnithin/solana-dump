import { Connection, PublicKey } from '@solana/web3.js';
import { Program, AnchorProvider } from '@coral-xyz/anchor';
import idl from './token_vesting.json';

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
const vestingScheduleAddress = new PublicKey('CQ1ACbFXmpb6NNMBKXS2irwfyea7iYhja4xPSGgAK7UE');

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

  console.log('\n' + '='.repeat(70));
  console.log('VESTING SCHEDULE INFO');
  console.log('='.repeat(70));
  console.log('Company:     ', schedule.company.toString());
  console.log('Beneficiary: ', schedule.beneficiary.toString());
  console.log('Mint:        ', schedule.mint.toString());
  console.log('Total Amount:', schedule.totalAmount.toNumber() / 1e9, 'tokens');
  console.log('='.repeat(70));
  console.log('\n⚠️  Make sure you connect with this beneficiary wallet!');
  console.log('Beneficiary: ' + schedule.beneficiary.toString() + '\n');
})();
