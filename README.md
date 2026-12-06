# DesignDrop

**Design it. Order it. Wear it.** A custom-product design and vendor-fulfilment web app. Customers design a T-shirt, hoodie, mug or tote bag, pick a print vendor, agree a quote and pay. Vendors accept the order and update its status.

Built for **CS3014 Applied Human Computer Science, Fall 2026, Phase 04** (high-fidelity Figma design and working application), FAST-NUCES.

| | |
|---|---|
| **Live demo** | [[paste GitHub Pages link]] |
| **Figma design** | [[paste view-only link]] |
| **Figma prototype** | [[paste view-only link]] |
| **Demo video** | [[paste link]] |

## Features

- **Customer:** choose a product, pick a template or upload your own image (type, size and resolution checks), preview it with colour and size options and undo/redo, find a vendor with search, filters and sorting, chat and accept a quote, pay online or on delivery, track the order, reorder, switch between English and Urdu.
- **Vendor:** see new orders, open the design file, accept or reject with a reason, update production status, view completed orders.
- **States designed and built:** loading, empty, error, offline, session expired, payment failed, validation errors and confirmation dialogs.

See [FEATURE_STATUS.md](FEATURE_STATUS.md) for an honest list of what is fully working, partly working and not built.

## Tech stack

Plain **HTML, CSS and JavaScript**. No build step, no dependencies and no back end. Mock data is in `js/data.js`; app state is kept in the browser's `localStorage`. Design tokens in `css/styles.css` come from the Design System page of the Figma file.

## Run it

1. Download or clone this repository.
2. Open `index.html` in Chrome, Edge or Firefox.
   Or serve the folder: `python -m http.server 8000`, then open http://localhost:8000.

To reset the demo data, clear site data for the page, or run `localStorage.clear()` in the browser console and reload.

## Test logins

Choose the role on the login screen first.

| Role | Mobile number | Password |
|---|---|---|
| Customer (Mahnoor Khan) | 03001234567 | password1 |
| Vendor (Print House Lahore) | 03111234567 | password1 |

## Accounts

- **Create an account** (customer or vendor) from the login screen. Passwords need 8+ characters with a letter and a number.
- **Forgot password:** enter your mobile number, then the 6-digit code (shown on screen in this demo, `482913`), then choose a new password.
- Accounts are stored in the browser's `localStorage` only. There is no server.
- A new vendor account starts with no orders, so it shows the empty states.

## Try the three core tasks

| Task | Steps |
|---|---|
| **T1 Design a product** | Log in as customer, Start a design, T-shirt, Team Spirit, change colour or size, Approve design |
| **T2 Choose a vendor and order** | Find a Vendor, View profile, Chat and get a quote, Accept quote, Continue to payment, Confirm order |
| **T3 Vendor accepts an order** | In T2 choose **Print House Lahore**. Then log out, log in as vendor, open the new order, Accept order, Update status |

## See the error and empty states

| State | How |
|---|---|
| Login validation | Type `0300` in the mobile field and leave it |
| Wrong password | Enter a wrong password; the attempts counter drops, and three failures lock the login |
| Upload errors | In Templates, upload a file over 5 MB, a non-PNG/JPG file, or an image under 1200 px wide |
| Empty vendor list | In Find a Vendor, set Price to "Up to Rs. 500" |
| Server error | Add `?fail=vendors`, `?fail=preview`, `?fail=orders`, `?fail=tracking` or `?fail=save` to the URL; "Try again" then works |
| Payment failed | Pay online with a wallet number ending in `0000` |
| Offline | Turn the network off in browser developer tools |
| Session expired | Wait 30 minutes without clicking, or open `#/session` |
| Navigation | Every inner screen has a **Back** button; **Log out** is in the top bar on every screen after login (the order-confirmed screen has no Back, so an order cannot be placed twice) |

## Project structure

```
index.html        page shell
css/styles.css    design tokens (colours, spacing, radius) and component styles
js/data.js        mock products, templates, vendors, orders and Urdu labels
js/app.js         router, screens S-01 to S-18, validation and states
FEATURE_STATUS.md what works, what is partly done, what is not built
```

## Who built what

| Member | Roll number | Contribution |
|---|---|---|
| Ghania Akhtar | 24F-0623 | [[contribution]] |
| Zoha Ashraf | 24F-3019 | [[contribution]] |
| Khadijah Asim | 24F-0544 | [[contribution]] |
| Wajeeha Sajid | 24F-0806 | [[contribution]] |

## Credits and AI declaration

- Fonts: Poppins, Inter and Noto Nastaliq Urdu from Google Fonts (SIL Open Font License). Product drawings are vector shapes made for this project. No UI kit or template was used.
- Generative AI: Anthropic Claude was used to help write and test the front-end code and to build the hi-fi Figma frames. The group reviewed and tested the output and can explain every screen and line of code. The full declaration is in Section 1 of the Phase 4 report.

## Licence

Coursework project for CS3014, FAST-NUCES. Not for commercial use.
