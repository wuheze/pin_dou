const { createServer } = require('https');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = 3001;

const app = next({ dev });
const handle = app.getRequestHandler();

// 检查证书是否存在，不存在则自动生成
const certDir = path.join(__dirname, 'certificates');
const certPath = path.join(certDir, 'localhost.pem');
const keyPath = path.join(certDir, 'localhost-key.pem');

if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
  console.log('证书不存在，正在自动生成自签名证书...');
  if (!fs.existsSync(certDir)) fs.mkdirSync(certDir);
  const forge = require('node-forge');
  const pki = forge.pki;
  const keys = pki.rsa.generateKeyPair(2048);
  const cert = pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{ name: 'commonName', value: 'localhost' }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([{ name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }] }]);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  fs.writeFileSync(certPath, pki.certificateToPem(cert));
  fs.writeFileSync(keyPath, pki.privateKeyToPem(keys.privateKey));
  console.log('自签名证书已生成');
}

const httpsOptions = {
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath),
};

app.prepare().then(() => {
  createServer(httpsOptions, async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  }).listen(port, hostname, (err) => {
    if (err) throw err;
    console.log(`> HTTPS Server ready on https://${hostname}:${port}`);
    console.log('> 使用自签名证书，浏览器可能会显示安全警告');
    console.log('> 在手机上访问时，请使用电脑的局域网 IP 地址');
    console.log(`> 例如: https://YOUR_COMPUTER_IP:${port}`);
  });
});