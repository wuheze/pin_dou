const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const certDir = path.join(__dirname, '..', 'certificates');
const pfxPath = path.join(certDir, 'temp.pfx');

try {
  const pfx = fs.readFileSync(pfxPath);
  
  // Node.js doesn't natively parse PFX into PEM key.
  // Use PowerShell to export the private key properly
  const { execSync } = require('child_process');
  
  const psScript = `
try {
  $pfxPath = '${pfxPath.replace(/\\/g, '\\\\')}';
  $certDir = '${certDir.replace(/\\/g, '\\\\')}';
  $cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($pfxPath, 'temp123', [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::Exportable);
  $rsa = [System.Security.Cryptography.RSA]::Create();
  $rsa.ImportParameters($cert.GetRSAPrivateKey().ExportParameters($true));
  $pem = $rsa.ExportRSAPrivateKeyPem();
  Set-Content -Path (Join-Path $certDir 'localhost-key.pem') -Value $pem -NoNewline;
  Write-Host 'Private key exported successfully';
} catch {
  Write-Host 'Error: ' + $_.Exception.Message;
}
`;
  
  execSync(`powershell -NoProfile -Command "${psScript.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
  
  // Cleanup
  fs.unlinkSync(pfxPath);
  console.log('Cleaned up temp.pfx');
} catch (error) {
  console.error('Failed:', error.message);
}