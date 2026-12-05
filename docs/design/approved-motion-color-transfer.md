# Approved Motion & Color transfer

Source of truth: the connected Motion & Color review, version 72. Its shared artwork, layouts, navigation, animation, and editorial content are carried into the canonical routes. Contact labels its actual send action and Job Match discloses processing through the existing AI service. The JobPilot evidence is labeled synthetic.

The branch is based on the November 30 routing fix rather than the default Git branch. Existing Express endpoints, admin, CV generation, project publication checks, canonical URLs, share metadata, and sitemap remain. Unrecognized projects retain the CMS-driven React reader. The inline prototype code is externalized so the deployed CSP remains unchanged.

Checks: npm run typecheck; npm run lint; npm run build:vercel; node --test tests/approved-documents.test.mjs tests/share-document.test.mjs. Use npm run preview:content then npm run dev:motion for the read-only local review. With review_fixture=success or failure, Job Match, Ask Portfolio AI, and Contact are intercepted by local fixtures. Contact does not deliver a real message in that mode.

Before production, verify the protected Vercel Preview's commit, open public links in fresh tabs, exercise Profile media and PDF, and use a controlled test for AI and Contact without sending real enquiries. After promotion, use node scripts/check-deployed-share.mjs https://mahmoud-portfolio-omega.vercel.app --require-approved. If public routes or assets fail, roll back to the previous Vercel deployment.

## GitHub media transfer

The large, binary-only part of the approved design is kept in a split, hashed media pack. Both build commands and the motion preview restore it to the original paths and verify each asset's SHA-256; this does not change any bytes shown in the portfolio. Use node scripts/materialize-approved-assets.mjs to restore the ignored binary files before other local workflows.
