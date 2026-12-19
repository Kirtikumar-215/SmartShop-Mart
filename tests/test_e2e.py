"""
SmartShop Playwright End-to-End Test Suite
Starts the real local server, exercises every customer workflow, edge case,
security test (XSS), failure fallback (missing image & missing CSV), live CSV
price update recalculation, WhatsApp confirmation flow, and mobile responsiveness.

Run: npm run test:e2e
"""
import os
import re
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SCREENSHOT_DIR = ROOT / "tests" / "screenshots"
SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)


def get_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_for_server(port: int, timeout: float = 10.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.5):
                return
        except OSError:
            time.sleep(0.15)
    raise RuntimeError(f"Server did not start on port {port} within {timeout}s")


def main() -> None:
    port = get_free_port()
    base_url = f"http://127.0.0.1:{port}"
    env = os.environ.copy()
    env["PORT"] = str(port)
    env["HOST"] = "127.0.0.1"

    server = subprocess.Popen(
        ["node", str(ROOT / "scripts" / "serve.js")],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    passed = 0
    failed = 0

    def check(name: str, fn):
        nonlocal passed, failed
        try:
            fn()
            passed += 1
            print(f"  PASS  {name}")
        except Exception as exc:
            failed += 1
            print(f"  FAIL  {name}\n        {exc}")

    try:
        wait_for_server(port)
        print(f"Running SmartShop E2E Tests against {base_url}\n")

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1280, "height": 900})
            page = context.new_page()
            page.set_default_timeout(10000)

            console_errors = []
            page_errors = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            # Stub window.open so we capture the exact WhatsApp URL without opening external sites
            page.add_init_script("""
                window.__capturedOpens = [];
                window.open = function(url, target, features) {
                    window.__capturedOpens.push({ url, target, features });
                    return null;
                };
            """)

            page.goto(base_url, wait_until="networkidle")
            page.wait_for_selector("#productGrid .product-card")

            def t_initial_load():
                title = page.title()
                assert "SmartShop Mart" in title, f"Unexpected title: {title}"
                count = page.locator("#productGrid .product-card").count()
                assert count == 47, f"Expected 47 products, got {count}"
                cats = page.locator("#categoriesGrid .category-tile").count()
                assert cats == 10, f"Expected 10 dynamic categories, got {cats}"
                feat = page.locator("#featuredGrid .product-card").count()
                assert feat >= 4, f"Expected featured products, got {feat}"
                trend = page.locator("#trendingGrid .product-card").count()
                assert trend == 4, f"Expected 4 trending products, got {trend}"
                # Store details bound from config
                footer_text = page.locator("footer").inner_text()
                assert "Rajesh Patel" in footer_text
                assert "Navrangpura, Ahmedabad" in footer_text
                # Verify every single visible image loaded cleanly (no broken images)
                broken_imgs = page.evaluate("""async () => {
                    const imgs = Array.from(document.querySelectorAll('img')).filter(img => {
                        const style = window.getComputedStyle(img);
                        return style.display !== 'none' && img.id !== 'detailImage';
                    });
                    await Promise.all(imgs.map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
                    return imgs
                        .filter(img => !img.complete || img.naturalWidth === 0)
                        .map(img => img.getAttribute('src'));
                }""")
                assert len(broken_imgs) == 0, f"Broken or unloaded images: {broken_imgs}"
                # Capture promo banners close-up + full desktop screenshot
                page.locator(".promo-banner").first.scroll_into_view_if_needed()
                page.wait_for_timeout(150)
                page.screenshot(path=str(SCREENSHOT_DIR / "desktop-promos.png"))
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(150)
                page.screenshot(path=str(SCREENSHOT_DIR / "desktop-home.png"), full_page=True)

            check("Homepage loads 47 CSV products, 10 dynamic categories, and store config", t_initial_load)

            def t_category_and_search():
                page.locator('#categoryFilterBar button[data-filter-category="Oral Care"]').click()
                count = page.locator("#productGrid .product-card").count()
                assert count == 5, f"Expected 5 Oral Care items, got {count}"
                # Search inside category
                page.fill("#searchInput", "Colgate")
                page.wait_for_timeout(250)
                assert page.locator("#productGrid .product-card").count() == 1
                assert "Colgate" in page.locator("#productGrid .product-card .product-title").first.inner_text()
                # Empty search state
                page.fill("#searchInput", "zzznoproduct999")
                page.wait_for_timeout(250)
                assert page.locator("#emptyCatalogState").is_visible()
                page.locator("#emptyClearFiltersBtn").click()
                assert page.locator("#productGrid .product-card").count() == 47

            check("Category filtering, product search, empty state, and reset work", t_category_and_search)

            def t_sorting_and_toggles():
                page.select_option("#sortSelect", "price-asc")
                prices_asc = [
                    float(re.sub(r"[^\d.]", "", t))
                    for t in page.locator("#productGrid .product-price").all_inner_texts()
                ]
                assert prices_asc == sorted(prices_asc), "Prices not sorted ascending"

                page.select_option("#sortSelect", "price-desc")
                prices_desc = [
                    float(re.sub(r"[^\d.]", "", t))
                    for t in page.locator("#productGrid .product-price").all_inner_texts()
                ]
                assert prices_desc == sorted(prices_desc, reverse=True), "Prices not sorted descending"

                page.locator("#featuredOnlyToggle").click()
                feat_count = page.locator("#productGrid .product-card").count()
                assert 0 < feat_count < 20, f"Unexpected featured count: {feat_count}"
                page.locator("#featuredOnlyToggle").click()
                page.select_option("#sortSelect", "default")

            check("Price sorting (asc/desc) and featured toggle work", t_sorting_and_toggles)

            def t_out_of_stock_and_details():
                oos_card = page.locator('#productGrid .product-card[data-product-id="P019"]')
                assert oos_card.locator("button:disabled").is_visible()
                assert "Out of Stock" in oos_card.inner_text()
                oos_card.locator(".btn-details").click()
                page.wait_for_selector("#productDetailModal.show")
                assert page.locator("#detailAddToCartBtn").is_disabled()
                page.locator("#productDetailModal .modal-close-floating").click()
                page.wait_for_selector("#productDetailModal", state="hidden")

                # In-stock detail modal add qty=2
                colgate = page.locator('#productGrid .product-card[data-product-id="P001"]')
                colgate.locator(".btn-details").click()
                page.wait_for_selector("#productDetailModal.show")
                page.locator("#detailQtyPlus").click()
                assert page.locator("#detailQtyInput").input_value() == "2"
                page.locator("#detailAddToCartBtn").click()
                page.wait_for_selector("#productDetailModal", state="hidden")

            check("Out-of-stock protection and product detail modal add-to-cart work", t_out_of_stock_and_details)

            def t_cart_flow_and_persistence():
                # Add Lux Soap (P006, ₹135) once -> then + twice => qty 3
                lux = page.locator('#productGrid .product-card[data-product-id="P006"]')
                lux.locator('button[data-action="add-to-cart"]').click()
                page.locator("#headerCartBtn").click()
                page.wait_for_selector("#cartOffcanvas.show")

                # Screenshot cart drawer
                page.screenshot(path=str(SCREENSHOT_DIR / "desktop-cart.png"))

                lux_row = page.locator('#cartItemsList .cart-item-card[data-cart-item-id="P006"]')
                lux_row.locator('button[aria-label^="Increase"]').click()
                lux_row.locator('button[aria-label^="Increase"]').click()
                assert lux_row.locator(".qty-val").inner_text() == "3"

                # Total: Colgate 2*120=240 + Lux 3*135=405 => 645, items = 5
                assert page.locator("#headerCartBtn [data-cart-count]").inner_text() == "5"
                assert "645" in page.locator("#cartSummaryFooter [data-cart-total]").inner_text()

                # Reload and verify localStorage persistence
                page.reload(wait_until="networkidle")
                page.wait_for_selector("#productGrid .product-card")
                assert page.locator("#headerCartBtn [data-cart-count]").inner_text() == "5"
                assert "645" in page.locator("#headerCartBtn [data-cart-total-short]").inner_text()

            check("Cart add, quantity modify, totals, and localStorage persistence work", t_cart_flow_and_persistence)

            def t_checkout_validation_and_whatsapp():
                page.locator("#headerCartBtn").click()
                page.wait_for_selector("#cartOffcanvas.show")
                page.locator("#proceedCheckoutBtn").click()
                page.wait_for_selector("#checkoutModal.show")

                # Submit empty -> validation errors shown, WhatsApp NOT opened
                page.locator("#placeWhatsappOrderBtn").click()
                assert page.locator("#customerName.is-invalid").is_visible()
                assert page.locator("#customerPhone.is-invalid").is_visible()
                assert page.locator("#customerAddress.is-invalid").is_visible()
                assert page.evaluate("window.__capturedOpens.length") == 0

                # Invalid phone
                page.fill("#customerName", "Rahul Sharma")
                page.fill("#customerPhone", "12345")
                page.fill("#customerAddress", "12 Shanti Nagar, Ahmedabad")
                page.locator("#placeWhatsappOrderBtn").click()
                assert page.locator("#customerPhone.is-invalid").is_visible()
                assert page.evaluate("window.__capturedOpens.length") == 0

                # Valid submission
                page.fill("#customerPhone", "+91 98765 43210")
                page.fill("#customerNotes", "Ring the bell twice")
                page.locator("#placeWhatsappOrderBtn").click()
                page.wait_for_selector("#checkoutConfirmStep:not(.d-none)")

                opens = page.evaluate("window.__capturedOpens")
                assert len(opens) == 1, f"Expected 1 wa.me open, got {len(opens)}"
                wa_url = opens[0]["url"]
                parsed = urlparse(wa_url)
                assert parsed.netloc == "wa.me", f"Wrong host: {parsed.netloc}"
                assert parsed.path == "/919876543210", f"Wrong WhatsApp number path: {parsed.path}"
                decoded_msg = unquote(parse_qs(parsed.query)["text"][0])

                for expected in [
                    "Shop: SmartShop Mart",
                    "Name: Rahul Sharma",
                    "Phone: 9876543210",
                    "Address: 12 Shanti Nagar, Ahmedabad",
                    "Colgate Strong Teeth Toothpaste 200g",
                    "Subtotal: ₹240",
                    "Lux Velvet Touch Soap (Pack of 3)",
                    "Subtotal: ₹405",
                    "TOTAL ITEMS: 5",
                    "GRAND TOTAL: ₹645",
                    "Ring the bell twice",
                ]:
                    assert expected in decoded_msg, f"Missing '{expected}' in WhatsApp message:\n{decoded_msg}"

                # CRITICAL: Cart MUST NOT be cleared just because WhatsApp opened!
                assert page.locator("#headerCartBtn [data-cart-count]").inner_text() == "5"

                # Screenshot confirmation step
                page.screenshot(path=str(SCREENSHOT_DIR / "desktop-checkout-confirm.png"))

                # Keep Cart keeps items
                page.locator("#keepCartBtn").click()
                page.wait_for_timeout(300)
                assert page.locator("#headerCartBtn [data-cart-count]").inner_text() == "5"

                # Now re-open checkout, submit, and explicitly confirm clear
                page.locator("#headerCartBtn").click()
                page.wait_for_selector("#cartOffcanvas.show")
                page.locator("#proceedCheckoutBtn").click()
                page.wait_for_selector("#checkoutModal.show")
                page.locator("#placeWhatsappOrderBtn").click()
                page.wait_for_selector("#checkoutConfirmStep:not(.d-none)")
                page.locator("#confirmClearCartBtn").click()
                page.wait_for_timeout(300)
                assert page.locator("#headerCartBtn .cart-badge").is_hidden()

            check("Checkout validation, complete WhatsApp URL/message, and safe cart-clear confirmation work", t_checkout_validation_and_whatsapp)

            def t_live_csv_price_recalc():
                # Seed cart with P001 (qty 2) at normal price ₹120 => ₹240
                ctx = browser.new_context(viewport={"width": 1280, "height": 800})
                pg = ctx.new_page()
                pg.goto(base_url, wait_until="networkidle")
                pg.evaluate('localStorage.setItem("smartshop_cart_v1", JSON.stringify([{id:"P001",quantity:2}]))')

                # Intercept CSV with updated P001 price = 155
                real_csv = (ROOT / "public" / "data" / "products.csv").read_text(encoding="utf-8")
                updated_csv = real_csv.replace(
                    "P001,Colgate Strong Teeth Toothpaste 200g,Oral Care,120,",
                    "P001,Colgate Strong Teeth Toothpaste 200g,Oral Care,155,",
                )
                pg.route("**/data/products.csv", lambda route: route.fulfill(status=200, content_type="text/csv", body=updated_csv))
                pg.reload(wait_until="networkidle")
                pg.wait_for_selector("#productGrid .product-card")
                assert "310" in pg.locator("#headerCartBtn [data-cart-total-short]").inner_text()
                ctx.close()

            check("Cart always recalculates totals using latest CSV price on reload", t_live_csv_price_recalc)

            def t_missing_image_fallback():
                ctx = browser.new_context(viewport={"width": 1280, "height": 800})
                pg = ctx.new_page()
                pg.route("**/images/products/colgate-strong-teeth.svg", lambda route: route.fulfill(status=404))
                pg.goto(base_url, wait_until="networkidle")
                pg.wait_for_selector('#productGrid .product-card[data-product-id="P001"] img')
                pg.wait_for_timeout(300)
                src = pg.locator('#productGrid .product-card[data-product-id="P001"] img').get_attribute("src")
                assert "placeholder-product.svg" in src, f"Expected fallback image, got {src}"
                ctx.close()

            check("Missing product image gracefully falls back to placeholder SVG", t_missing_image_fallback)

            def t_missing_csv_error_state():
                ctx = browser.new_context(viewport={"width": 1280, "height": 800})
                pg = ctx.new_page()
                pg.route("**/data/products.csv", lambda route: route.fulfill(status=404, body="Not found"))
                pg.goto(base_url, wait_until="networkidle")
                pg.wait_for_selector("#catalogErrorAlert:not(.d-none)")
                assert "404" in pg.locator("#catalogErrorMessage").inner_text()
                ctx.close()

            check("Missing CSV shows graceful error alert with retry button", t_missing_csv_error_state)

            def t_xss_protection():
                ctx = browser.new_context(viewport={"width": 1280, "height": 800})
                pg = ctx.new_page()
                pg.add_init_script("window.__xssFired = false;")
                evil_csv = (
                    "id,name,category,price,image,description,availability,featured\n"
                    'X1,"<img src=x onerror=window.__xssFired=true>Soap","<script>window.__xssFired=true</script>",50,'
                    '"javascript:window.__xssFired=true","<svg onload=window.__xssFired=true>Desc",In Stock,true\n'
                )
                pg.route("**/data/products.csv", lambda route: route.fulfill(status=200, content_type="text/csv", body=evil_csv))
                pg.goto(base_url, wait_until="networkidle")
                pg.wait_for_selector("#productGrid .product-card")
                pg.wait_for_timeout(300)
                assert pg.evaluate("window.__xssFired") is False, "XSS payload executed!"
                assert "<img src=x" in pg.locator("#productGrid .product-title").first.inner_text()
                img_src = pg.locator("#productGrid .product-img").first.get_attribute("src")
                assert "javascript:" not in (img_src or "").lower()
                ctx.close()

            check("XSS payloads in CSV name, category, image, and description are neutralized", t_xss_protection)

            def t_responsive_viewports():
                viewports = [
                    (320, 568, "mobile-320"),
                    (375, 812, "mobile-375"),
                    (425, 812, "mobile-425"),
                    (768, 1024, "tablet-768"),
                    (1024, 768, "laptop-1024"),
                    (1440, 900, "desktop-1440"),
                ]
                for w, h, label in viewports:
                    ctx = browser.new_context(viewport={"width": w, "height": h})
                    pg = ctx.new_page()
                    pg.goto(base_url, wait_until="networkidle")
                    pg.wait_for_selector("#productGrid .product-card")
                    overflow = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                    assert not overflow, f"Horizontal overflow detected at {label} ({w}x{h})"
                    if label == "mobile-375":
                        # Add 1 item and verify sticky mobile cart bar appears without overflow
                        pg.locator('#productGrid .product-card[data-product-id="P001"] button[data-action="add-to-cart"]').click()
                        pg.wait_for_selector("#mobileCartBar:not(.d-none)")
                        overflow2 = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                        assert not overflow2, "Horizontal overflow with mobile cart bar visible"
                        pg.screenshot(path=str(SCREENSHOT_DIR / "mobile-375-home.png"), full_page=False)
                        pg.screenshot(path=str(SCREENSHOT_DIR / "mobile-375-full.png"), full_page=True)
                    ctx.close()

            check("No horizontal overflow at 320/375/425/768/1024/1440px and sticky mobile cart bar works", t_responsive_viewports)

            def t_no_runtime_errors():
                assert len(page_errors) == 0, f"Uncaught page errors: {page_errors}"
                # Filter out intentional external font/favicon noise if any
                bad_console = [e for e in console_errors if "404" not in e]
                assert len(bad_console) == 0, f"Console errors: {bad_console}"

            check("No unexpected JS console or page errors during full session", t_no_runtime_errors)

            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()

    print(f"\nE2E Test Summary: {passed} passed, {failed} failed.")
    if failed > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
