---
description: Verify Excel export functionality
---

This workflow MUST be executed whenever changes are made to `App.jsx`, `process_data.py`, or any data structure that affects the dashboard reports.

### Steps to Verify

1. **Launch Development Server**
   - Run `npm run dev` in the `dashboard` directory.
   - Wait for the Vite environment to be ready.

2. **Open Dashboard**
   - Use the browser tool to open `http://localhost:5173/`.
   - Navigate to the **"Reportes"** tab.

3. **Test Export Buttons**
   - Click each of the following export cards:
     - "Resumen KPIs"
     - "Inventario Completo"
     - "Sobre-Stock"
     - "Stock Muerto"
   - **Verification**: Check the browser console logs or use `capture_browser_screenshot` to ensure no alert/error messages appear.

4. **Verify Data Mapping**
   - Ensure that property names used in `.map()` calls in `App.jsx` match the actual keys in `data.json`.
   - Pay special attention to:
     - `stockAge` vs `daysOfInventory`
     - `price` vs `total`
     - Array methods like `.slice()` vs the incompatible `.with()`
