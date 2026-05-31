const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, '..', 'certificates');
if (!fs.existsSync(certDir)) fs.mkdirSync(certDir);

console.log('使用 PowerShell 生成自签名证书...');

try {
  execSync(`powershell -Command "$cert = New-SelfSignedCertificate -DnsName 'localhost' -CertStoreLocation 'Cert:\\CurrentUser\\My' -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(2); $certPath = '${certDir}\\localhost.pem'; $keyPath = '${certDir}\\localhost-key.pem'; $password = ConvertTo-SecureString -String 'temp123' -Force -AsPlainText; $pfxPath = '${certDir}\\temp.pfx'; Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $password | Out-Null; $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert) | Set-Content -Path $certPath -Encoding Byte; Write-Host 'Certificate exported'"`, { stdio: 'inherit' });

  // Now use Node.js crypto to extract the private key from PFX
  const crypto = require('crypto');
  const forge = require('node-forge');

  // Read PFX and convert to PEM private key
  const pfxData = fs.readFileSync(path.join(certDir, 'temp.pfx'));
  
  // Use Node.js to extract key - actually let's try a workaround with powershell
  execSync(`powershell -Command "$cert = Get-ChildItem -Path 'Cert:\\CurrentUser\\My' | Where-Object { $_.Subject -like '*CN=localhost*' } | Select-Object -First 1; if ($cert.HasPrivateKey) { $keyBytes = $cert.PrivateKey.Key.Export([System.Security.Cryptography.CngKeyBlobFormat]::Pkcs8PrivateBlob); $pem = '-----BEGIN PRIVATE KEY-----`r`n' + [System.Convert]::ToBase64String($keyBytes, [System.Base64FormattingOptions]::InsertLineBreaks) + '`r`n-----END PRIVATE KEY-----'; Set-Content -Path '${certDir}\\localhost-key.pem' -Value $pem; Write-Host 'Private key exported' }"`, { stdio: 'inherit' });

  // Clean up temp pfx
  const pfxPath = path.join(certDir, 'temp.pfx');
  if (fs.existsSync(pfxPath)) fs.unlinkSync(pfxPath);

  console.log('证书生成成功！');
  console.log(`证书: ${certDir}/localhost.pem`);
  console.log(`私钥: ${certDir}/localhost-key.pem`);
} catch (error) {
  console.error('生成证书失败:', error.message);
  process.exit(1);
}