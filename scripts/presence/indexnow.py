"""Tell IndexNow search engines (Bing and others) about every page in the live sitemap.

Run after a deploy that adds or changes pages: python3 scripts/presence/indexnow.py
The key is public by design; IndexNow checks it at https://kushrishi.com/<key>.txt.
"""
import json
import re
import sys
import urllib.request

HOST = "kushrishi.com"
KEY = "9681e35def86134fc1d939b63f9aeac5"


def main() -> int:
    with urllib.request.urlopen(f"https://{HOST}/sitemap.xml", timeout=30) as r:
        urls = re.findall(r"<loc>([^<]+)</loc>", r.read().decode())
    if not urls:
        print("sitemap has no URLs; nothing sent")
        return 1
    with urllib.request.urlopen(f"https://{HOST}/{KEY}.txt", timeout=30) as r:
        if r.read().decode().strip() != KEY:
            print("key file on the live site does not match; nothing sent")
            return 1
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"https://{HOST}/{KEY}.txt", "urlList": urls}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"IndexNow answered {r.status} for {len(urls)} URLs")
        return 0 if r.status in (200, 202) else 1


if __name__ == "__main__":
    sys.exit(main())
