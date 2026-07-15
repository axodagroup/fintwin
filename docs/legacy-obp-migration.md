# OBP migration boundary

The repository previously tracked Open Bank Project API commit `a1c30b36a`. That application exposed hundreds of versioned, dynamic, administrative, and regional-standard endpoints and owned its own persistence model. Those concerns are not FinPilot product modules and were removed from the active build.

What remains useful is the external provider capability: accounts, balances, transactions, recipients, authorization, payment submission, and status. These are represented by the FinPilot-owned `OpenBankingProvider` port. `provider-adapters/obp` may call a separately deployed, pinned OBP instance over its northbound API after it passes the same contract tests as `MockProvider`.

No FinPilot module may:

- import OBP Scala classes or connector DTOs;
- read or join the OBP database;
- expose OBP dynamic/admin endpoints to clients;
- branch on raw OBP error strings;
- treat OBP entitlement or view state as FinPilot payment approval.

The upstream AGPL license, notice, credits, and Git history are retained. Product licensing and distribution obligations require legal review before release.
