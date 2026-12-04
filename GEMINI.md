# Workspace Rules for Global Trades

## Source Backup and Production Deployment
- Whenever a feature, bug fix, or UI change is completed and verified with `npm run build`, stage, commit with a concise conventional commit message, and push to `origin main` so GitHub remains the source-code backup.
- Production is hosted at [globaltrades.store](https://globaltrades.store) on Hostinger. A GitHub Actions workflow deploys the built `dist/` files to Hostinger after pushes to `main` when the Hostinger FTP password secret is configured.
