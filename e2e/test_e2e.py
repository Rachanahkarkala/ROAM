"""Browser walkthrough. Needs the API on :8000 and the web app on :3000.
    pip install playwright && playwright install chromium && python e2e/test_e2e.py
"""
import os, re, sys, uuid
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
SHOTS = os.environ.get("SHOTS_DIR", "e2e/screenshots")

def main() -> int:
    os.makedirs(SHOTS, exist_ok=True)
    errors: list[str] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        page.set_default_timeout(30000)
        page.on("pageerror", lambda e: errors.append(f"{page.url}: {e}"))
        def shot(name):
            page.wait_for_timeout(1200)
            page.screenshot(path=f"{SHOTS}/{name}.png")

        page.goto(BASE); expect(page.get_by_role("heading", level=1)).to_contain_text("The world is vast"); page.wait_for_timeout(5000); shot("01-home")

        page.goto(f"{BASE}/explore"); page.locator('[data-ready="true"]').wait_for()
        search = page.get_by_label("Search states, cities, parks and landmarks")
        search.fill("Califor"); page.get_by_role("button", name=re.compile("^California")).click()
        expect(page.get_by_role("complementary", name="Destination panel")).to_contain_text("Featured places"); page.wait_for_timeout(2500); shot("02-explore-state")
        for control in ("Zoom in", "Zoom out", "Terrain", "Satellite imagery", "Satellite imagery", "National parks", "National parks", "Reset camera"):
            page.get_by_role("button", name=control, exact=True).click()
        search.fill("Chicago"); page.get_by_role("button", name=re.compile("^Chicago Illinois")).click()
        expect(page.get_by_role("complementary", name="Destination panel")).to_contain_text("Nearby destinations")

        page.goto(f"{BASE}/states/AZ"); expect(page.get_by_role("heading", level=1, name="Arizona")).to_be_visible(); shot("03-state")
        page.goto(f"{BASE}/cities/new-york"); expect(page.get_by_role("heading", level=1)).to_contain_text("New York"); shot("04-city")
        page.goto(f"{BASE}/discover"); expect(page.get_by_role("heading", name="Compare two cities")).to_be_visible()

        page.goto(f"{BASE}/plan")
        days = page.get_by_label("Days", exact=True)
        days.click(); days.press("ControlOrMeta+a"); days.press("Backspace"); expect(days).to_have_value("")
        days.press_sequentially("12", delay=80)
        expect(days).to_have_value("12"); expect(days).to_be_focused()
        days.press("ControlOrMeta+a"); days.press_sequentially("6"); expect(days).to_have_value("6")
        budget = page.get_by_label("Total budget in USD (optional)")
        budget.press_sequentially("4500", delay=80); expect(budget).to_have_value("4500"); expect(budget).to_be_focused(); budget.fill("")
        for chip in ("National Parks", "Food"):
            page.get_by_role("button", name=chip, exact=True).click()
        shot("05-plan")
        page.get_by_role("button", name="Generate itinerary").click()
        page.wait_for_url("**/itinerary"); expect(page.get_by_role("button", name=re.compile("^Day 6 ·")).first).to_be_visible()
        page.get_by_role("button", name=re.compile("^Day 1 ·")).first.click()
        removes = page.get_by_role("button", name=re.compile("^Remove "))
        before = removes.count(); assert before > 0
        removes.first.click(); expect(removes).to_have_count(before - 1)
        page.get_by_role("button", name="Undo").click(); expect(removes).to_have_count(before)
        page.get_by_label("Trip length").select_option("5"); expect(page.get_by_role("button", name=re.compile("^Day 6 ·"))).to_have_count(0)
        page.wait_for_timeout(3000); shot("06-itinerary")
        with page.expect_download() as dl:
            page.get_by_role("button", name="PDF", exact=True).click()
        assert dl.value.suggested_filename.endswith(".pdf")

        page.goto(f"{BASE}/account")
        page.get_by_role("button", name="New here? Create an account").click()
        page.get_by_label("Name").fill("Asha"); page.get_by_label("Email").fill(f"{uuid.uuid4().hex[:8]}@example.com")
        page.get_by_label(re.compile("^Password")).fill("correct-horse"); page.get_by_role("button", name="Create account").click()
        expect(page.get_by_role("heading", name="Travel journal")).to_be_visible()
        page.get_by_label("Title").fill("Rim sunset"); page.get_by_label("Place visited").fill("Grand Canyon"); page.get_by_role("button", name="Add entry").click()
        expect(page.get_by_role("heading", name=re.compile("Rim sunset"))).to_be_visible()

        page.goto(f"{BASE}/itinerary"); page.get_by_role("button", name="Share", exact=True).click()
        link = page.get_by_role("status").filter(has_text="Read-only link").inner_text().split()[-1]
        page.goto(f"{BASE}/account"); expect(page.get_by_role("button", name="Open").first).to_be_visible(); shot("07-dashboard")
        page.goto(link); expect(page.get_by_role("button", name="Make my own copy")).to_be_visible()

        page.goto(f"{BASE}/concierge"); page.evaluate("localStorage.clear()"); page.reload()
        box = page.get_by_label("Message the concierge")
        box.fill("14 days: New York, Washington DC, Boston and Niagara Falls. History and food. $3,500"); box.press("Enter")
        expect(page.get_by_role("log")).to_contain_text("14 days through")
        box.fill("Remove Boston and add Chicago"); box.press("Enter")
        expect(page.get_by_role("log")).to_contain_text("Updated: I removed Boston"); page.wait_for_timeout(3000); shot("08-concierge")

        page.set_viewport_size({"width": 390, "height": 844})
        for path, name in (("/", "09-mobile-home"), ("/explore", "10-mobile-explore"), ("/itinerary", "11-mobile-itinerary"), ("/plan", "12-mobile-plan")):
            page.goto(BASE + path); page.wait_for_timeout(3000)
            overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert overflow <= 1, f"{path} scrolls sideways by {overflow}px on mobile"
            shot(name)
        browser.close()
    if errors:
        print("Page errors:", *errors, sep="\n  ")
        return 1
    print("E2E walkthrough passed")
    return 0

if __name__ == "__main__":
    sys.exit(main())
