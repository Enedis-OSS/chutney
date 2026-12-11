#
# SPDX-FileCopyrightText: 2017-2026 Enedis
#
# SPDX-License-Identifier: Apache-2.0
#
#


#!/usr/bin/env bash

# One shot script
# To be manually executed
set -euo pipefail
umask 077
: "${OUT_DIR:=.}"
: "${DAYS_CA:=7300}"
: "${DAYS_LEAF:=3650}"
: "${SERVER_PASS:=server}"
: "${TRUST_PASS:=truststore}"
: "${CLIENT_PASS:=client}"
: "${CLIENT_KEY_PASS:=key_pwd}"
: "${ALT_SERVER_PASS:=server}"
: "${ALT_SERVER_KEY_PASS:=key_pwd}"
: "${C:=FR}"; : "${ST:=France}"; : "${L:=Paris}"; : "${O:=CHUTNEY TEST}"; : "${OU:=CHUTNEY TEST}"
for cmd in openssl keytool mktemp cp mv rm grep awk; do command -v "$cmd" >/dev/null || { echo "Missing: $cmd" >&2; exit 1; }; done
mkdir -p "$OUT_DIR"
OUT_DIR=$(cd "$OUT_DIR" && pwd)
work=$(mktemp -d "$OUT_DIR/certs.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
cd "$work"
dn() { printf '/C=%s/ST=%s/L=%s/O=%s/OU=%s/CN=%s' "$C" "$ST" "$L" "$O" "$OU" "$1"; }
cat > root.ext <<'EOF'
basicConstraints=critical,CA:TRUE,pathlen:1
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
EOF
cat > intermediate.ext <<'EOF'
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
EOF
cat > server.ext <<'EOF'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:localhost,IP:127.0.0.1
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
EOF
cat > client.ext <<'EOF'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=clientAuth
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
EOF
# Root and intermediate CA; signing keys exist only in temporary work directory.
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -out root.key 2>/dev/null
openssl req -new -x509 -sha256 -days "$DAYS_CA" -key root.key -out root.pem \
  -subj "$(dn 'ROOT AC CHUTNEY TEST')" -extensions v3_ca \
  -config <(printf '[req]\ndistinguished_name=dn\n[dn]\n[v3_ca]\n'; cat root.ext)
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -out intermediate.key 2>/dev/null
openssl req -new -sha256 -key intermediate.key -out intermediate.csr -subj "$(dn 'INTERMEDIATE AC CHUTNEY TEST')"
openssl x509 -req -in intermediate.csr -CA root.pem -CAkey root.key -CAcreateserial \
  -days "$DAYS_CA" -sha256 -out intermediate.pem -extfile intermediate.ext 2>/dev/null
# ca.pem retains its historical meaning: intermediate CA certificate.
cp intermediate.pem ca.pem
# Generate a server leaf and a JKS PrivateKeyEntry with a three-certificate chain.
make_server() {
  local prefix="$1" store="$2" storepass="$3" keypass="$4"
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -out "$prefix.key" 2>/dev/null
  openssl req -new -sha256 -key "$prefix.key" -out "$prefix.csr" -subj "$(dn server)"
  openssl x509 -req -in "$prefix.csr" -CA intermediate.pem -CAkey intermediate.key \
    -CAcreateserial -days "$DAYS_LEAF" -sha256 -out "$prefix.crt" -extfile server.ext 2>/dev/null
  openssl pkcs12 -export -name server -inkey "$prefix.key" -in "$prefix.crt" \
    -certfile <(cat intermediate.pem root.pem) -out "$prefix.p12" -passout "pass:$storepass"
  keytool -importkeystore -noprompt -srckeystore "$prefix.p12" -srcstoretype PKCS12 \
    -srcstorepass "$storepass" -srcalias server -destkeystore "$store" \
    -deststoretype JKS -deststorepass "$storepass" -destkeypass "$keypass" >/dev/null
}
make_server server server.jks "$SERVER_PASS" "$SERVER_PASS"
make_server server-alt keystore-with-keypwd.jks "$ALT_SERVER_PASS" "$ALT_SERVER_KEY_PASS"
# server.pem is the leaf certificate, not a private key.
cp server.crt server.pem
# Two independent self-signed client identities, as expected by broker client.jks trust entries.
make_client() {
  local prefix="$1" subject="$2" store="$3" keypass="$4"
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$prefix.key" 2>/dev/null
  openssl req -new -x509 -sha256 -days "$DAYS_CA" -key "$prefix.key" \
    -subj "$(dn "$subject")" -out "$prefix.crt" -extensions v3_client \
    -config <(printf '[req]\ndistinguished_name=dn\n[dn]\n[v3_client]\n'; cat client.ext | grep -v authorityKeyIdentifier)
  openssl pkcs12 -export -name client -inkey "$prefix.key" -in "$prefix.crt" \
    -out "$prefix.p12" -passout "pass:$CLIENT_PASS"
  keytool -importkeystore -noprompt -srckeystore "$prefix.p12" -srcstoretype PKCS12 \
    -srcstorepass "$CLIENT_PASS" -srcalias client -destkeystore "$store" \
    -deststoretype JKS -deststorepass "$CLIENT_PASS" -destkeypass "$keypass" >/dev/null
}
make_client client 'client' client.jks "$CLIENT_PASS"
make_client client-alt 'client with key password' client-with-keypwd.jks "$CLIENT_KEY_PASS"
keytool -importcert -noprompt -alias client-cert -file client.crt -keystore client.jks -storepass "$CLIENT_PASS" >/dev/null
keytool -importcert -noprompt -alias client-with-keypwd-cert -file client-alt.crt -keystore client.jks -storepass "$CLIENT_PASS" >/dev/null
# Client truststore: same aliases as original fixtures.
keytool -importcert -noprompt -alias rootca -file root.pem -keystore truststore.jks -storetype JKS -storepass "$TRUST_PASS" >/dev/null
keytool -importcert -noprompt -alias intermediateca -file intermediate.pem -keystore truststore.jks -storepass "$TRUST_PASS" >/dev/null
# Empty-password fixture: PKCS12 supports an empty store password; JKS does not.
openssl pkcs12 -export \
  -nokeys \
  -in root.pem \
  -out truststore_empty_pass.jks \
  -passout pass:

# Standalone RSA/ECDSA keys (SSH fixtures). These are private keys and must not be deleted.
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out client_rsa.key 2>/dev/null
openssl pkey -in client_rsa.key -pubout -out client_rsa.pub
openssl ecparam -name prime256v1 -genkey -noout -out client_ecdsa.key
openssl pkey -in client_ecdsa.key -pubout -out client_ecdsa.pub
# Validation before publishing any new files.
openssl verify -CAfile root.pem -untrusted intermediate.pem -verify_hostname localhost server.crt
openssl verify -CAfile root.pem -untrusted intermediate.pem -verify_hostname localhost server-alt.crt
for store in server.jks keystore-with-keypwd.jks client.jks client-with-keypwd.jks truststore.jks truststore_empty_pass.jks; do test -s "$store"; done
# Generate SSH keys
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out client_rsa.key
openssl pkey -in client_rsa.key -pubout -out client_rsa.pub

openssl ecparam -name secp521r1 -genkey -noout -out client_ecdsa.key
openssl pkey -in client_ecdsa.key -pubout -out client_ecdsa.pub

# Generate authorized_keys from the private keys
ssh-keygen -y -f client_rsa.key > authorized_keys
ssh-keygen -y -f client_ecdsa.key >> authorized_keys
# Publish only requested generated fixtures; temporary signing keys/CSRs/P12s disappear with trap.
for f in ca.pem server.pem server.jks keystore-with-keypwd.jks client.jks client-with-keypwd.jks \
         truststore.jks truststore_empty_pass.jks client_rsa.key client_rsa.pub client_ecdsa.key client_ecdsa.pub authorized_keys; do
  mv -f "$f" "$OUT_DIR/$f"
done
printf '\nGenerated certs test fixtures in %s\n' "$OUT_DIR"
