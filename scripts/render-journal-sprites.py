"""Orthographic, face-lit pixel render of repository voxel boxes; invoked by .mjs."""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageColor

WIDTH, HEIGHT = 96, 72
ELEVATION = 0.48

def render(model, angle, scale):
    ca, sa = math.cos(angle), math.sin(angle)
    ce, se = math.cos(ELEVATION), math.sin(ELEVATION)
    def project(point):
        x, y, z = point
        rx, rz = x * ca + z * sa, z * ca - x * sa
        return (WIDTH / 2 + rx * scale, 59 - (y * ce - rz * se) * scale, rz * ce + y * se)
    faces = []
    for box in model:
        x, y, z = box['at']
        sx, sy, sz = [n / 2 for n in box['size']]
        vertices = [(x+dx*sx,y+dy*sy,z+dz*sz) for dx,dy,dz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
        rgb = ImageColor.getrgb(box['color'])
        for indices, normal in [([0,1,2,3],(0,0,-1)),([4,7,6,5],(0,0,1)),([0,3,7,4],(-1,0,0)),([1,5,6,2],(1,0,0)),([3,2,6,7],(0,1,0)),([0,4,5,1],(0,-1,0))]:
            nx, ny, nz = normal
            rotated_normal = (nx*ca+nz*sa, ny, nz*ca-nx*sa)
            if rotated_normal[2]*ce+ny*se <= 0: continue
            brightness = .69 + .26*ny + .14*rotated_normal[0] + .05*rotated_normal[2]
            color = tuple(min(255, max(0, round(c*brightness))) for c in rgb)
            points = [project(vertices[i]) for i in indices]
            faces.append((sum(p[2] for p in points)/4, [(round(p[0]),round(p[1])) for p in points], color))
    image = Image.new('RGBA', (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(image)
    # Restrained ground shadow keeps the asset grounded on the journal paper.
    draw.ellipse((23,55,73,64), fill=(64,71,48,22))
    for _, points, color in sorted(faces, key=lambda face: face[0]):
        draw.polygon(points, fill=color)
    return image

for name, model in json.load(sys.stdin).items():
    frames = [render(model, math.pi/4 + i*2*math.pi/48, 15.3 if name != 'investments' else 16) for i in range(48)]
    frames.append(frames[0].copy())
    atlas = Image.new('RGBA', (WIDTH*49, HEIGHT))
    for index, frame in enumerate(frames): atlas.paste(frame, (index*WIDTH, 0))
    destination = Path('assets/textures') / f'journal-{name}.png'
    atlas.save(destination, optimize=True)
    print(f'{destination}: {atlas.width}×{atlas.height}, 49 columns')
