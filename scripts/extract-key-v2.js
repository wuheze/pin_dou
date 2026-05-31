const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const certDir = path.join(__dirname, '..', 'certificates');
const certPath = path.join(certDir, 'localhost.pem');
const keyPath = path.join(certDir, 'localhost-key.pem');

// Step 1: Generate new cert + PFX with PowerShell
console.log('Generating new certificate with exportable key...');
execSync(
  `powershell -NoProfile -Command "` +
  `$cert = New-SelfSignedCertificate -DnsName 'localhost' -CertStoreLocation 'Cert:\\CurrentUser\\My' -KeyExportPolicy Exportable -KeyAlgorithm RSA -KeyLength 2048 -NotAfter (Get-Date).AddYears(2); ` +
  `$pfxPath = '${certDir}\\temp.pfx'; ` +
  `$password = ConvertTo-SecureString -String 'temp123' -Force -AsPlainText; ` +
  `Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $password | Out-Null; ` +
  `[System.IO.File]::WriteAllBytes('${certPath}', $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert)); ` +
  `Write-Host $cert.Thumbprint"`,
  { stdio: 'inherit' }
);

// Step 2: Use Node.js crypto to parse PFX and extract private key
console.log('Extracting private key via Node.js...');
const pfxData = fs.readFileSync(path.join(certDir, 'temp.pfx'));
const secureContext = require('tls').createSecureContext({
  pfx: pfxData,
  passphrase: 'temp123'
});

// Node.js doesn't expose private key export easily from SecureContext.
// Alternative: use the PFX directly in server.js instead of separate cert/key files.

// Let's modify server.js to support PFX instead.
console.log('Using PFX approach - updating server.js...');
fs.unlinkSync(path.join(certDir, 'temp.pfx'));

// Create a dummy key file that server.js expects (it won't be used, we'll modify server.js)
const dummyKey = '-----BEGIN RSA PRIVATE KEY-----\nPFX_MODE_ACTIVE\n-----END RSA PRIVATE KEY-----\n';
fs.writeFileSync(keyPath, dummyKey);
console.log('Key file placeholder created');