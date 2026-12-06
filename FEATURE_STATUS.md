# Feature status (honest list for Section 7.3)
| Feature | Screens | Status | Notes |
|---|---|---|---|
| Login, validation, attempts, loading, offline | S-01 | Working | Choosing "customer" or "vendor" only selects the form; a correct number and password are always required |
| Create account (customer or vendor) | Sign-up | Working | Validation, duplicate-number check; stored in localStorage only |
| Forgot password (number, code, new password) | Forgot | Working | Demo code shown on screen; no real SMS |
| Log out button on every screen, Back button on inner screens | All | Working | S-11 has no Back by design |
| Onboarding, session expired, server error | App-wide | Working | Welcome shows after first login or sign-up; session ends after 30 min idle |
| Home with active order | S-02 | Working | Shows only the logged-in customer's orders |
| Choose product, templates, filters | S-03, S-04 | Working | |
| Upload with validation (type, 5 MB, 1200 px) | S-04 | Working | File is read in the browser, never sent anywhere |
| Preview: colour, size, undo/redo, rotate, zoom, loading/error/empty | S-05 | Partly | CSS-3D rotation of a flat drawing, not a real 3D model |
| Find a vendor: search, filters, sort, loading/error/empty | S-06 | Working | |
| Vendor profile, chat and quote, order summary | S-07 to S-09 | Working | Vendor replies are scripted |
| Payment with confirmation dialog and failure path | S-10 | Working | Payment is simulated |
| Order confirmed, My Orders, Tracking | S-11 to S-13 | Working | Statuses change when the vendor updates them |
| My Account: profile name edit, language, alerts toggle | S-14 | Partly | Name saves; address editing and saved designs do not open |
| Vendor: new orders, details, accept/reject, status, completed | S-15 to S-18 | Working | Reject needs a reason. Orders only reach the vendor chosen in T2 (use Print House Lahore for the demo) |
| Urdu | All | Partly | Navigation and main titles only; other text stays English |
| Back end, real database | | Not built | |
