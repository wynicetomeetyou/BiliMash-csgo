"""Generate the Neon Range interface artwork and local device data."""

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw


EXTENSION = Path(__file__).resolve().parents[1] / 'extension'
ASSETS = EXTENSION / 'assets' / 'range'
MINT = '#81f5d4'
LILAC = '#c6aaed'
AMBER = '#ffc97a'
PINK = '#f5a9db'
DARK = '#242745'
PALE = '#f4efff'


def svg(file, body, view='0 0 48 48'):
    target = ASSETS / file
    target.parent.mkdir(parents=True, exist_ok=True)
    document = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">{body}</svg>\n'
    target.write_text(document, encoding='utf8', newline='\n')


def outline(geometry, color=MINT, width=2.6):
    return (
        f'<g fill="none" stroke="{color}" stroke-width="{width}" '
        f'stroke-linecap="round" stroke-linejoin="round">{geometry}</g>'
    )


def diamond(x, y, width, height, color):
    return (
        f'<path d="M{x} {y-height}l{width} {height} {-width} {height} '
        f'{-width} {-height}Z" fill="{color}"/>'
    )


def hud_icons():
    tile = f'<rect x="1" y="1" width="46" height="46" rx="11" fill="{DARK}"/>'
    range_mark = outline('<path d="M24 7l15 8v18l-15 8-15-8V15Z"/>') + diamond(24, 24, 9, 12, LILAC)
    svg('range-mark.svg', tile + range_mark)
    svg('ui/halo.svg', outline('<path d="M24 4 41 14v20L24 44 7 34V14Z"/>') + diamond(24,24,8,11,MINT))
    svg('ui/orb.svg', outline('<circle cx="24" cy="24" r="15"/><path d="M7 24a17 6 0 1 0 34 0 17 6 0 1 0-34 0Z"/>', AMBER))
    svg('ui/prism.svg', outline('<path d="M24 4 43 38H5Z"/><path d="M24 14 33 31H15Z"/>',LILAC) + diamond(24,27,3,5,PALE))
    svg('ui/probe.svg', outline('<path d="M18 7 8 16v17l10 8m12-34 10 9v17l-10 8"/>',PINK) + diamond(24,24,8,10,PINK))
    svg('ui/health.svg', outline('<path d="M4 24h10l6-11 9 22 5-11h10"/><circle cx="24" cy="24" r="20"/>',MINT))
    svg('ui/armor.svg', outline('<path d="M24 5 39 11v14q0 11-15 19Q9 36 9 25V11Z"/><path d="m17 25 5 5 9-12"/>', LILAC))
    svg('ui/veil.svg', outline('<ellipse cx="24" cy="24" rx="18" ry="8" transform="rotate(-35 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="8" transform="rotate(35 24 24)"/>',LILAC))
    svg('ui/escort.svg', outline('<path d="M9 23V13h10m20 10V13H29M9 28v9h10m20-9v9H29"/><circle cx="24" cy="21" r="5"/><path d="M17 31q7-8 14 0"/>'))
    svg('ui/hit-direction.svg', outline('<path d="m15 7 9-3 9 3m-16 5 7-2 7 2"/>',PINK))
    svg('ui/signal.svg', outline('<rect x="6" y="6" width="36" height="36" rx="8"/><path d="m15 24 6 6 12-12"/>',MINT))
    svg('ui/interference.svg', outline('<rect x="6" y="6" width="36" height="36" rx="8"/><path d="m16 16 16 16m0-16L16 32"/>',PINK))
    svg('ui/ring-pulse.svg', outline('<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="11"/>',AMBER) + diamond(24,24,4,4,PALE))
    svg('ui/cell.svg', outline('<rect x="14" y="10" width="20" height="31" rx="5"/><path d="M20 10V6h8v4m-8 15h8m-4-4v8"/>'))
    svg('ui/beacon.svg', outline('<path d="M24 5 41 14v20L24 43 7 34V14Z"/><circle cx="24" cy="24" r="9"/>',AMBER) + diamond(24,24,3,4,PALE))
    svg('ui/calibrator.svg', outline('<path d="M24 7v5m0 24v5M7 24h5m24 0h5"/><circle cx="24" cy="24" r="11"/>',MINT) + diamond(24,24,3,5,MINT))
    svg('ui/weak-point.svg', outline('<circle cx="24" cy="24" r="17"/><path d="M24 12v24M12 24h24"/>',AMBER) + diamond(24,24,4,4,PALE))
    svg('ui/scope-arc.svg', outline('<path d="M46 3A44 44 0 0 1 3 46"/><path d="M40 9A39 39 0 0 1 9 40" opacity=".36"/>',MINT,1.05))
    svg('ui/scope-line.svg', '<path d="M32 0v25m0 14v25" stroke="#a6f7e3" stroke-width="2"/>','0 0 64 64')
    svg('effects/contact.svg', outline('<path d="M7 36 17 20l7 5L41 9m-29 1 5 4m14 20 5 4M8 26h6m21-9 6 1"/>',PINK,2))
    svg('effects/field.svg', (
        '<defs><radialGradient id="g"><stop stop-color="#242443" stop-opacity=".85"/>'
        '<stop offset=".62" stop-color="#6b5da8" stop-opacity=".75"/>'
        '<stop offset="1" stop-color="#99e9e1" stop-opacity="0"/></radialGradient></defs>'
        '<circle cx="24" cy="24" r="24" fill="url(#g)"/>'
        + outline('<path d="M6 24c10-19 26-19 36 0M6 24c10 19 26 19 36 0"/>','#b6cff9',.5)
    ))


def app_icons():
    output = EXTENSION / 'icons'
    output.mkdir(parents=True, exist_ok=True)
    image = Image.new('RGBA', (256,256), (0,0,0,0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((4,4,251,251),radius=48,fill=DARK)
    corners = [
        (128+math.sin(i*math.pi/3)*91,128-math.cos(i*math.pi/3)*91)
        for i in range(6)
    ]
    draw.polygon(corners,fill='#2f385d')
    draw.line(corners+[corners[0]],fill=MINT,width=12,joint='curve')
    draw.polygon([(128,65),(174,128),(128,191),(82,128)],fill=LILAC)
    draw.line([(128,76),(128,180)],fill=PALE,width=6)
    for side in (16,32,48,128):
        image.resize((side,side),Image.Resampling.LANCZOS).save(output / f'icon{side}.png')


def sound(*notes):
    return {'duration': round(max(start + length for start,length,*_ in notes)+.015,3), 'notes': notes}


def device(shape,label,color,price,mag,reserve,cycle,damage,*,automatic=False):
    return {
        'shape':shape,'label':label,'color':color,'icon':f'ui/{shape}.svg','price':price,
        'stats':{'magSize':mag,'reserve':reserve,'cycleMs':cycle,'damage':damage,'automatic':automatic},
        'reloadCommitMs':590,
        'clips': {name:{'durationMs':ms} for name,ms in {
            'idle':1800,'draw':360,'fire':min(cycle,420),'reload':820,'inspect':1120,'stab':670
        }.items()},
        'sounds':{'fire':shape+'Pulse'},
        'soundEvents':{
            'draw':[{'sound':'deviceOn','atMs':0}],
            'reload':[{'sound':'deviceOn','atMs':0},{'sound':'charged','atMs':590}],
            'inspect':[{'sound':'check','atMs':110}],
            'fire':[]
        }
    }


def write_manifest():
    probe=device('probe','接触探头',PINK,0,0,0,520,40)
    probe['stats']['melee']=True
    manifest={
        'weapons': {
            'ak47':device('halo','折光环',MINT,2400,24,72,125,36,automatic=True),
            'deagle':device('orb','火花球',AMBER,0,8,32,235,44),
            'awp':device('prism','偏振镜',LILAC,4100,6,24,620,95),
            'knife':probe
        },
        'effects':{'knife':{'slash':'effects/contact.svg'},'smoke':{'sprite':'effects/field.svg'}},
        'sounds':{
            'haloPulse':sound((0,.16,360,-170,.43),(0,.045,1400,-600,.13)),
            'orbPulse':sound((0,.19,540,120,.40),(.045,.12,715,-170,.15)),
            'prismPulse':sound((0,.25,830,-620,.42),(0,.12,1530,-350,.12)),
            'probePulse':sound((0,.15,920,-540,.25)),
            'deviceOn':sound((0,.08,261,180,.26),(.09,.14,392,30,.23)),
            'charged':sound((0,.09,522,0,.26),(.1,.14,698,0,.23)),
            'check':sound((0,.06,880,60,.18),(.1,.08,1108,-35,.14)),
            'radioGo':sound((0,.12,392,0,.25),(.11,.14,523,0,.25),(.23,.28,659,0,.23)),
            'awpZoom':sound((0,.15,360,460,.19)),
            'radioSmoke':sound((0,.13,320,140,.23)),
            'smokeExplode':sound((0,.31,270,-170,.25)),
            'smokeEmit':sound((0,.62,215,-70,.15),(.04,.5,288,-90,.08)),
            'armorHit':sound((0,.17,760,-270,.22)),
            'playerHurt':sound((0,.24,245,-105,.35)),
            'fireInTheHole':sound((0,.11,610,-30,.24)),
            'heExplode':sound((0,.45,325,-245,.37),(.05,.28,496,-390,.18)),
            'knifeStab':sound((0,.17,950,-660,.34),(.075,.13,560,-120,.16)),
            'knifeHit':sound((0,.15,790,140,.30)),
            'defuseStart':sound((0,.12,510,100,.22),(.15,.16,637,110,.17)),
            'defuseFinish':sound((0,.19,669,145,.26),(.12,.19,891,200,.22)),
            'bombDefused':sound((0,.32,775,116,.24)),
            'hostageRescued':sound((0,.22,480,80,.23),(.18,.28,675,40,.21)),
            'rescueStart':sound((0,.12,590,54,.22),(.14,.16,679,58,.17)),
            'bombExplode':sound((0,.52,210,-145,.32),(.04,.31,333,-266,.12)),
            'bombBeep':sound((0,.115,764,0,.24)),
            'bombBeepFast':sound((0,.09,997,13,.25)),
            'bombPlanted':sound((0,.11,451,-90,.21),(.12,.15,580,12,.18)),
            'win':sound((0,.26,392,0,.24),(.123,.29,494,0,.22),(.25,.52,587,0,.23),(.4,.65,783,0,.15)),
            'lose':sound((0,.25,587,0,.20),(.16,.26,494,0,.21),(.34,.48,370,-30,.22))
        }
    }
    (ASSETS / 'manifest.json').write_text(
        json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n'
    )


if __name__ == '__main__':
    hud_icons()
    app_icons()
    write_manifest()
