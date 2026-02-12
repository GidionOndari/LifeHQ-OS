# Encryption Lifecycle

## Threat Model
- Local device compromise
- Backup file exposure
- Shoulder surfing during sensitive entry

## Key Derivation
LifeHQ derives keys using PBKDF2-HMAC-SHA256 with 600,000 iterations and per-operation salt.

## Recovery
1. Generate recovery kit from Encryption Settings.
2. Store copy on printed code + encrypted USB.
3. Recover with recovery passphrase and rotate immediately.

## What is Encrypted
- Wellness notes and check-ins
- Addiction context and reflections
- Weekly review free-text
- Sensitive idea content
- Finance notes

## What is Not Encrypted
- Operational metadata required for sync indexes.

## Performance
Encrypted writes are batched and measured; large datasets use incremental re-encryption during key rotation.

## Key Wipe Limitations

The `wipeKey()` function overwrites exported key material in JavaScript memory
and clears references. However:

- JavaScript garbage collection is non-deterministic
- Memory may persist in internal V8 heaps
- Compressed pointers may retain fragments
- Snapshots/debuggers may preserve state

**Recommendation:** Close the browser tab or restart the application
after sensitive operations for complete memory clearing.
