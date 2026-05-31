const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, '..', 'certificates');
if (!fs.existsSync(certDir)) fs.mkdirSync(certDir);

// Generate RSA key pair
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});

// Create self-signed certificate using X509Certificate (Node 15+)
const cert = crypto.X509Certificate.from({
  subject: { commonName: 'localhost' },
  issuer: { commonName: 'localhost' },
  publicKey: crypto.createPublicKey(publicKey),
  serialNumber: '01',
  validFrom: new Date(),
  validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
  extensions: [
    { name: 'basicConstraints', cA: true },
    { name: 'keyUsage', keyCertSign: true, digitalSignature: true },
    { name: 'subjectAltName', altNames: [{ type: 'dns', value: 'localhost' }] }
  ]
}, privateKey);

const certPem = cert.toString();
fs.writeFileSync(path.join(certDir, 'localhost.pem'), certPem);
fs.writeFileSync(path.join(certDir, 'localhost-key.pem'), privateKey);

console.log('Certificate generated successfully');
console.log('Cert:', path.join(certDir, 'localhost.pem'));
console.log('Key:', path.join(certDir, 'localhost-key.pem'));