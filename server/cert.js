const forge = require("node-forge");
const fs = require("fs");
const path = require("path");

const pki = forge.pki;

const caCertPath = path.join(__dirname, "ca.crt");
const caKeyPath = path.join(__dirname, "ca.key");

function generateRootCA() {
  if (fs.existsSync(caCertPath) && fs.existsSync(caKeyPath)) {
    return {
      cert: fs.readFileSync(caCertPath, "utf8"),
      key: fs.readFileSync(caKeyPath, "utf8"),
    };
  }

  const keys = pki.rsa.generateKeyPair(2048);
  const cert = pki.createCertificate();

  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 10);

  const attrs = [
    { name: "commonName", value: "BurpSuiteReplicaCA" },
    { name: "countryName", value: "US" },
    { shortName: "ST", value: "Virginia" },
    { name: "localityName", value: "Blacksburg" },
    { name: "organizationName", value: "BurpSuiteReplica" },
    { shortName: "OU", value: "Proxy" },
  ];

  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([
    {
      name: "basicConstraints",
      cA: true,
    },
    {
      name: "keyUsage",
      keyCertSign: true,
      digitalSignature: true,
      nonRepudiation: true,
      keyEncipherment: true,
      dataEncipherment: true,
    },
    {
      name: "extKeyUsage",
      serverAuth: true,
      clientAuth: true,
      codeSigning: true,
      emailProtection: true,
      timeStamping: true,
    },
    {
      name: "nsCertType",
      client: true,
      server: true,
      email: true,
      objsign: true,
      sslCA: true,
      emailCA: true,
      objCA: true,
    },
    {
      name: "subjectKeyIdentifier",
    },
  ]);

  cert.sign(keys.privateKey, forge.md.sha256.create());

  const certPem = pki.certificateToPem(cert);
  const keyPem = pki.privateKeyToPem(keys.privateKey);

  fs.writeFileSync(caCertPath, certPem);
  fs.writeFileSync(caKeyPath, keyPem);

  return {
    cert: certPem,
    key: keyPem,
  };
}

function generateHostCertificate(hostname, rootCA) {
  const caCert = pki.certificateFromPem(rootCA.cert);
  const caKey = pki.privateKeyFromPem(rootCA.key);

  const keys = pki.rsa.generateKeyPair(2048);
  const cert = pki.createCertificate();

  cert.publicKey = keys.publicKey;
  cert.serialNumber = new Date().getTime().toString();
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

  const attrs = [
    { name: "commonName", value: hostname },
    { name: "countryName", value: "US" },
    { shortName: "ST", value: "Virginia" },
    { name: "localityName", value: "Blacksburg" },
    { name: "organizationName", value: "BurpSuiteReplica" },
    { shortName: "OU", value: "Proxy" },
  ];

  cert.setSubject(attrs);
  cert.setIssuer(caCert.subject.attributes);

  cert.setExtensions([
    {
      name: "basicConstraints",
      cA: false,
    },
    {
      name: "keyUsage",
      digitalSignature: true,
      keyEncipherment: true,
    },
    {
      name: "extKeyUsage",
      serverAuth: true,
    },
    {
      name: "subjectAltName",
      altNames: [
        {
          type: 2, // DNS
          value: hostname,
        },
      ],
    },
    {
      name: "subjectKeyIdentifier",
    },
  ]);

  cert.sign(caKey, forge.md.sha256.create());

  return {
    cert: pki.certificateToPem(cert),
    key: pki.privateKeyToPem(keys.privateKey),
  };
}

module.exports = {
  generateRootCA,
  generateHostCertificate,
};
