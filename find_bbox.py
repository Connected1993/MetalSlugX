from PIL import Image
try:
    img = Image.open('sprites/Mission1.png').convert('RGBA')
    l, t, r, b = 1200, 480, 1700, 750
    mx, my, MX, MY = 10000, 10000, 0, 0
    found = False
    for x in range(l, r):
        for y in range(t, b):
            if img.getpixel((x, y))[3] > 0:
                mx, my, MX, MY = min(mx, x), min(my, y), max(MX, x), max(MY, y)
                found = True
    if found:
        print(f'Bounding Box: x={mx}, y={my}, w={MX-mx+1}, h={MY-my+1}')
        img.crop((mx, my, MX+1, MY+1)).save('sprites/sky_clouds_clean.png')
    else: print('Not found')
except Exception as e: print(f'Error: {e}')
