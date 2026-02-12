# Security
Threat model includes XSS, export poisoning, and service worker cache abuse. Input is sanitized via Zod transforms and HTML character stripping. Encryption uses PBKDF2 + AES-GCM. CSP headers should be set by host.
