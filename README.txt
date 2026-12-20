# Zeal Student & Member Registration Portal

## Included files
- `index.html` — registration portal interface
- `style.css` — responsive styling
- `main.js` — registration, photo handling, local saving, search, record details and PDF download
- `logo.jpg` — portal logo

## Photo options
On supported mobile browsers, **Take photo** opens the device camera using the browser's camera-capture hint. **Choose from gallery** opens the device's image picker. Desktop browsers show the file picker, which may also offer connected cameras.

## Run locally
Open `index.html` in a modern browser, or serve the folder with a local web server.

## Important publication and privacy notes
This is a static front-end version. Registration records are saved in the browser's `localStorage` on the device where they were entered. They do not automatically sync to another phone or computer, and clearing browser data can remove them. The current version does not include server-side admin authentication, a shared database, backups, or role-based access control.

Before using this with real student/member personal information or publishing it for public school use, connect a secure backend/database, add authenticated admin access, configure backups, and obtain the appropriate permission for collecting and storing profile photographs. Do not use browser-only storage as the sole official record system.

## PDF download
The portal uses jsPDF from a CDN when internet access is available. If the library cannot load, the record opens a print-ready page so the browser can use **Save as PDF**. Allow pop-ups for the site if the fallback is used.
