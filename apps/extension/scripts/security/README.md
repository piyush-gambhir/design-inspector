# node-forge security regression suite

The Firefox development runner uses `web-ext -> @devicefarmer/adbkit -> node-forge`. Its RSA verifier is reachable when authenticating ADB keys. Keep this functionality available.

Until node-forge 1.4.4 this repo carried a local backport of `lib/rsa.js` from [upstream contributor PR 1160](https://github.com/digitalbazaar/forge/pull/1160) (exact head `9842c3d3cf6f560270b4f42ab3c0c28c68e6f78e`) as `patches/node-forge@1.4.0.patch`. node-forge 1.4.4 is a maintainer release that reconstructs canonical DER DigestInfo before accepting RSA PKCS#1 v1.5 signatures, which is equivalent hardening, and it also fixes the other advisories reported against 1.4.0. The local patch was removed and the upstream release is used unmodified. The reviewed version is now 1.4.5, which keeps that check and adds limits on RSA public exponents and modulus sizes.

Verification intentionally rejects legacy BER/noncanonical DigestInfo encodings. Standard DER signatures with valid NULL or absent-NULL parameters, OpenSSL interoperability, RSA exponents 3 and 65537, SHA-1/256/384/512, PSS and NONE remain covered by regression tests.

Run `pnpm test:security`. Its 36 tests resolve the actual installed consumer, verify the installed version and the SHA-256 of its `lib/rsa.js` against the reviewed release, and exercise malformed OID/length/NULL/structure cases and real adbkit key parsing/authentication. CI runs this command after frozen installation. A node-forge version change therefore fails this suite until the new release is reviewed and `node-forge-security-provenance.json` is updated.

Provenance and SHA-256 values, including those of the retired backport, are recorded in `node-forge-security-provenance.json`. `LICENSE.node-forge` preserves upstream licensing.
