# Makes small copies of the Photo Album photos for the grid.
#
# The album grid shows little squares, so it doesn't need 10 MB camera
# files. This runs during the deploy (.github/workflows/static.yml) and
# writes a ~600px copy of every photo into photos/thumbs/ on the live
# site only. Nothing is saved back into the repo, and your full-size
# photos are untouched: clicking a photo still opens the original.
#
# js/gallery.js uses thumbs/<same file name> for the grid, and falls
# back to the original if a small copy is missing (e.g. on your computer).
import os
from PIL import Image, ImageOps

FOLDER = "coffee-table/photo-album/photos"
OUT = os.path.join(FOLDER, "thumbs")
SIZE = 600  # pixels on the SHORT side; the grid crops photos to squares
os.makedirs(OUT, exist_ok=True)

for name in os.listdir(FOLDER):
    if not name.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        continue
    im = ImageOps.exif_transpose(Image.open(os.path.join(FOLDER, name)))  # turn phone photos the right way up
    scale = SIZE / min(im.size)
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    if name.lower().endswith((".jpg", ".jpeg")):
        im.convert("RGB").save(os.path.join(OUT, name), "JPEG", quality=82, optimize=True, progressive=True)
    else:
        im.save(os.path.join(OUT, name))
    print("thumb:", name)
