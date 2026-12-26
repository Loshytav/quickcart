import subprocess, time, re, os
P = "store.quickcartzw.app"
log = open("out/try.log", "w")
def adb(*a, raw=False):
    r = subprocess.run(["adb", *a], capture_output=True); return r.stdout if raw else (r.stdout + r.stderr).decode(errors="replace")
def say(*a): print(*a, flush=True); print(*a, file=log, flush=True)
n = 0
def shot(name):
    global n; n += 1
    open(f"out/{n:02d}-{name}.png", "wb").write(adb("exec-out", "screencap", "-p", raw=True))
def tree():
    adb("shell", "uiautomator", "dump", "/sdcard/u.xml"); return adb("shell", "cat", "/sdcard/u.xml")
def tap(text, last=False, wait=2.5):
    m = [x for x in re.findall(r'<node[^>]*>', tree()) if f'text="{text}"' in x or f'content-desc="{text}"' in x]
    if not m: say("NOT FOUND:", text); return False
    a = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]+)"', m[-1 if last else 0]).group(1))))
    adb("shell", "input", "tap", str((a[0]+a[2])//2), str((a[1]+a[3])//2)); time.sleep(wait); say("tapped", text); return True
def swipe(up=1100): adb("shell", "input", "swipe", "540", "1750", "540", str(1750-up), "350"); time.sleep(1.5)
def front(): return re.sub(r"\s+", " ", (re.findall(r"(?:mCurrentFocus|topResumedActivity).*", adb("shell", "dumpsys", "activity", "activities") + adb("shell", "dumpsys", "window")) or ["?"])[0])

adb('shell','settings','put','global','hide_error_dialogs','1')
for i in range(8):
    if "1 received" in adb("shell", "ping", "-c1", "-W2", "quickcartzw.store"): break
    time.sleep(3)
say("network after", i, "tries"); say(adb("install", "-r", "/tmp/test.apk")); adb("logcat", "-c")
say(adb("shell", "am", "start", "-W", "-n", P + "/.MainActivity")); time.sleep(8); shot("home")
swipe(); shot("home2"); swipe(); swipe(); shot("home3")
tap("Search"); shot("search")
if tap("Search products and shops"):
    adb("shell", "input", "text", "chicken"); time.sleep(1.5); adb("shell", "input", "keyevent", "111"); time.sleep(1); shot("search-chicken")
tap("Save"); 
tap("Chicken Spice"); shot("product")
tap("Ask on WhatsApp", wait=5); say("after WhatsApp:", front()); shot("whatsapp"); adb("shell", "am", "start", "-n", P + "/.MainActivity"); time.sleep(2)
adb("shell", "input", "keyevent", "4"); time.sleep(1.5)
tap("Stores"); shot("stores"); tap("Saved"); shot("saved"); tap("Sell"); shot("sell")
say(adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "'https://quickcartzw.store/store?slug=leonas-kitchen'", P)); time.sleep(4); shot("store-link")
adb("shell", "svc", "wifi", "disable"); adb("shell", "svc", "data", "disable"); time.sleep(2)
adb("shell", "am", "force-stop", P); adb("shell", "am", "start", "-W", "-n", P + "/.MainActivity"); time.sleep(8); shot("offline")
# Sample delivery details, on this emulator only, to see how they look
import json
say(adb("root")); time.sleep(4); F = f"/data/data/{P}/files/catalogue/stores"
rows = json.loads(adb("shell", "cat", F))
for r, v in zip(rows, [("free", None, None, "Anywhere in Harare"), ("paid", 3, "USD", "CBD only, Monday to Saturday")]):
    r["delivery"], r["delivery_fee"], r["delivery_currency"], r["delivery_note"] = v
open("/tmp/stores", "w").write(json.dumps(rows)); adb("push", "/tmp/stores", "/data/local/tmp/stores"); adb("shell", f"cat /data/local/tmp/stores > {F}")
adb("shell", "am", "force-stop", P); adb("shell", "am", "start", "-W", "-n", P + "/.MainActivity"); time.sleep(7)
tap("Stores"); shot("delivery-stores"); tap("Leona's Kitchen"); shot("delivery-store"); tap("Chicken Spice") or (swipe(500), tap("Chicken Spice")); swipe(900); shot("delivery-product")
adb("shell", "svc", "wifi", "enable"); adb("shell", "svc", "data", "enable")
adb("shell", "svc", "wifi", "disable"); adb("shell", "svc", "data", "disable"); time.sleep(2)
adb("shell", "pm", "clear", P); adb("shell", "am", "start", "-W", "-n", P + "/.MainActivity"); time.sleep(5); shot("first-start-offline")
adb("shell", "svc", "wifi", "enable"); adb("shell", "svc", "data", "enable"); time.sleep(35); shot("recovered-alone")
adb("shell", "settings", "put", "system", "font_scale", "1.3"); time.sleep(6); adb("shell", "am", "force-stop", P); adb("shell", "am", "start", "-n", P + "/.MainActivity"); time.sleep(7); shot("large-text")
say("LOG:", adb("logcat", "-d", "-s", "QuickCart:W")[-1800:])
say("CRASHES:", adb("logcat", "-d", "-b", "crash")[-6000:] or "none")
say(adb("shell", "dumpsys", "meminfo", P)[:1200])
