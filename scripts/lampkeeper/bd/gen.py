"""Painted backdrop layers for the lamp-keeper demo (approved 118 credits). usage: python3 gen.py [names...]"""
import json, os, subprocess, sys, time
PP = os.path.expanduser("~/.syfo-powerpack/current/bin/syfo-powerpack")
REFS = ("mention://resource/res_d97e70517d45f7e1d5ad886fd85bf517.jpg,mention://resource/res_f62523a1a4afb19b55c14d46597754d5.jpg,"
        "mention://resource/res_99067e41fd1d8cbafec46994f28352ff.jpg")
STYLE = ("Match the art style of the reference images exactly: French ligne-claire comic-book illustration with fine dark ink outlines, flat cel-shaded colour areas with a single soft shadow tone, "
         "subtle paper grain, towering sculptural clouds outlined in ink like the references. Constantinople, night of 28 May 1453. "
         "Palette: deep indigo night, moonlight lavender, peach-lit cloud edges, warm amber and orange firelight. No text, no letters, no UI, no watermark, no people in the foreground.")
JOBS = {
 "sky": ("4:1", "4K", "A seamless wide 360-degree panoramic NIGHT SKY painting for a game sky dome, nothing but sky: huge towering sculptural cumulus clouds with ink outlines, their edges lit lavender and soft peach, "
          "a partially eclipsed reddish moon (lunar eclipse of 22 May 1453) in the upper left third, scattered stars, faint smoke streaks. The bottom 20 percent fades smoothly into a uniform hazy lavender-indigo horizon band "
          "with no ground, no hills, no buildings, no trees. Left and right edges must match so it can wrap around."),
 "camp": ("4:1", "4K", "A wide panoramic background layer: the vast Ottoman siege camp on the plain outside Constantinople at night, seen from the top of the city walls far away: "
          "countless round and peaked tents in many colours, hundreds of small campfires glowing orange, thin smoke columns rising, red and green banners, distant low hills and the Sea of Marmara glint at the far left. "
          "Everything sits in the lower 45 percent of the image; the horizon is low. ABOVE THE HORIZON THE SKY IS A COMPLETELY FLAT SOLID PURE GREEN #00FF00 chroma key colour with no clouds, no gradient, no stars."),
 "city": ("4:1", "4K", "A wide panoramic background layer: the rooftops of Constantinople at night seen from the land walls: a sea of red-tiled roofs, small Byzantine church domes, cypress trees, warmly lit windows, "
          "the huge dome of Hagia Sophia with its buttresses far away in the right third, a glimpse of the Golden Horn water. Everything sits in the lower 50 percent; the horizon is low. "
          "ABOVE THE SKYLINE THE SKY IS A COMPLETELY FLAT SOLID PURE GREEN #00FF00 chroma key colour with no clouds, no gradient, no stars."),
 "stone": ("1:1", "2K", "A seamless tileable hand-painted game texture, flat front view, filling the whole square: pale cream limestone ashlar masonry of the Theodosian walls, rectangular blocks in staggered courses "
           "with thin dark ink joint lines, gentle flat colour variation between blocks, a few chips and cracks drawn in ink, subtle paper grain. No perspective, no shadows from outside, no red bricks, even lighting."),
}
def pp(*a):
    r = subprocess.run([PP, *a], capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except Exception: return {"ok": False, "raw": (r.stdout + r.stderr)[-400:]}
names = sys.argv[1:] or list(JOBS)
jobs = {}
for n in names:
    ar, res, prompt = JOBS[n]
    for _ in range(3):
        d = pp("image", "generate", "--model", "nano-banana-3", "--aspect-ratio", ar, "--resolution", res, "--reference-images", REFS, "--prompt", f"{prompt} {STYLE}")
        if d.get("ok"): jobs[n] = d["data"]["task_id"]; break
        time.sleep(5)
    else: print("SUBMIT FAILED", n, d, flush=True)
print("submitted", len(jobs), flush=True)
end = time.time() + 1200
while jobs and time.time() < end:
    for n, t in list(jobs.items()):
        d = pp("task", "status", "--task-id", t); st = d.get("data", {}).get("status")
        if st == "completed":
            rid = d["data"]["result"]["resource"]["resource_id"]; out = f"{n}.png"
            if os.path.exists(out): os.remove(out)
            pp("resource", "download", rid, "--output", out); print("done", n, rid, flush=True); jobs.pop(n)
        elif st in ("failed", "cancelled"):
            print("FAILED", n, d.get("data", {}).get("error"), flush=True); jobs.pop(n)
    time.sleep(8)
for n in jobs: print("TIMEOUT", n, flush=True)
print("ALLDONE", flush=True)
