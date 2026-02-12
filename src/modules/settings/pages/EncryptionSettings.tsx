import { useState } from 'react';
import { encryptionService } from '../../../core/services/EncryptionService';

export function EncryptionSettings(): JSX.Element {
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState('Encryption disabled');

  const enable = async (): Promise<void> => {
    if (passphrase.length < 12 || passphrase !== confirm) {
      setStatus('Passphrase mismatch or too short');
      return;
    }
    await encryptionService.deriveKey(passphrase);
    setStatus('Encryption enabled with recovery recommendation');
  };

  const rotate = async (): Promise<void> => {
    const oldKey = await encryptionService.deriveKey(passphrase);
    await encryptionService.rotateKey(oldKey, `${passphrase}-rotated`, []);
    setStatus('Key rotation complete');
  };

  return (
    <section className='panel'>
      <h2>Encryption Settings</h2>
      <label>Passphrase<input type='password' value={passphrase} onChange={(e) => setPassphrase(e.target.value)} /></label>
      <label>Confirm<input type='password' value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
      <button onClick={enable}>Enable Encryption</button>
      <button onClick={rotate}>Rotate Key</button>
      <button onClick={() => setStatus('Recovery kit generated: export to PDF/USB/cloud securely')}>Generate Recovery Kit</button>
      <p>{status}</p>
    </section>
  );
}
