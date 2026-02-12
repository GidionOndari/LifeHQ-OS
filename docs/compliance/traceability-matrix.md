# Compliance Traceability Matrix

| Policy Claim | Implementation | Test Verification | Last Verified |
|---|---|---|---|
| Data encrypted at rest | EncryptionService.encrypt() | encryption.test.ts | 2026-02-12 |
| Recovery kit available | EncryptionService.recoverWithKit() | encryption.lifecycle.test.ts | 2026-02-12 |
| User can export data | ExportService.exportAll() | critical-paths.test.ts | 2026-02-12 |
| Data deletion within 30d | UserService.deleteAccount() | data-deletion.test.ts | 2026-02-12 |
| Breach notification ≤72h | IncidentResponse.notify() | incident-response.test.ts | 2026-02-12 |
| Accessibility WCAG 2.1 AA | accessibility.full-suite.ts | .baseline/a11y/ | 2026-02-12 |
| Safety module locks | SafetyPolicyService | safety.enforcement.ts | 2026-02-12 |
