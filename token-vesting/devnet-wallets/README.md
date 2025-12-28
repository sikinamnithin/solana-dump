# Devnet Test Wallets

⚠️ **WARNING: These are DEVNET-ONLY test wallets with no real value!**

## Wallets

### Company Wallet
- **File**: `devnet-wallet.json`
- **Address**: `GQvYpnH1JKZ6P7SKQSSxh2i5151BYMSP9sy8z6MQTmQZ`
- **Purpose**: Creates vesting schedules (company/employer role)
- **Balance**: ~1,000,000 test tokens + some devnet SOL

### Beneficiary Wallet
- **File**: `beneficiary-wallet.json`
- **Address**: `DYBytQCXVwDZmHi1kAe3t3D8kBWvZZypacJa8YBZmMbe`
- **Purpose**: Receives and claims vested tokens (employee/investor role)
- **Seed Phrase**: `rural thrive climb model foil motor car rose clap online gossip mistake`

## Configuration

### Test Config
- **File**: `devnet-test-config.json`
- **Contains**: Complete setup information including:
  - Token mint address
  - Program ID
  - Token account addresses
  - Testing instructions

## Token Details

- **Token Mint**: `AfLDWnWoBoXepiwkeDPq5jb7psUHT2zepHFA9MSS5Q31`
- **Program ID**: `YX7NekYqBdajibeV4uvToKjsNtgxCPQxJpPX2dJyS9X`
- **Network**: Solana Devnet

## How to Use

1. **Import Company Wallet** to Phantom:
   ```bash
   # Private key (base58):
   53qXAdU6V8gTXAiDVwpvaLz8dhpJtUNAzu71aE1kHGMkg4J9rWAnjFRhGpiiGvxfA3YtjGBivtpmgbwwYzGsRqj3
   ```

2. **Import Beneficiary Wallet** to Phantom:
   - Use seed phrase: `rural thrive climb model foil motor car rose clap online gossip mistake`

3. **Switch Phantom to Devnet**

4. **Test the vesting flow**:
   - Connect with company wallet
   - Create vesting schedule for beneficiary
   - Switch to beneficiary wallet
   - Claim vested tokens

## Security Note

🔒 **NEVER use these wallets on mainnet or store real funds in them!**

These keys are publicly available in this repository and are for testing purposes only.
