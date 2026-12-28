"""Prepare the supplied OC Deluxe revision. No Scratch code is executed."""
import hashlib
import io
import json
import re
import sys
import wave
import zipfile
from pathlib import Path
from xml.etree import ElementTree

if not __debug__:
    sys.exit("Run without Python optimisation so all archive checks are active.")

source = Path(sys.argv[1])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
if digest != '3dec9750c9ca97f1c3beafc07f293cae89b552f67c4e53080892a8caa03bdcbf':
    sys.exit("Unknown SB3 revision. Review its slots, costume order and timing first.")
out = Path(__file__).resolve().parents[1] / '.local-packs' / 'oc-deluxe'
out.mkdir(parents=True, exist_ok=True)
archive = zipfile.ZipFile(source)
project = json.loads(archive.read('project.json'))
targets = project['targets']
assets = {}
credits = []
for n in archive.namelist():
    if n == 'project.json':
        continue
    assert re.fullmatch(r'[0-9a-f]{32}\.(wav|mp3|svg|png)', n)
    raw = archive.read(n)
    assert hashlib.md5(raw).hexdigest() == n.split('.')[0]
    assets[n] = dict(sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw))
    if n.endswith('.wav'):
        with wave.open(io.BytesIO(raw)) as f:
            assets[n].update(frames=f.getnframes(), hz=f.getframerate())
    if n.endswith('.svg'):
        assert not re.search(rb'<!DOCTYPE|<!ENTITY|<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=\s*["\x27](?!data:|#)|@import', raw, re.I)

# Sprite order is different from the icon order. Read the Character comparison
# that each Start Polo handler uses, including the phase switch at 20.
slots = {}
for t in targets:
    for b in t['blocks'].values():
        if not isinstance(b, dict) or b['opcode'] != 'operator_equals':
            continue
        args = [v[1] for v in b['inputs'].values() if isinstance(v[1], list)]
        if any(a[:2] == [12, 'Character'] for a in args):
            number = int(next(a[1] for a in args if a[0] == 10))
            assert slots.setdefault(number, t) is t
    if t['name'] in ('Stage', 'Gallery'):
        for c in t['costumes']:
            if c['dataFormat'] == 'svg':
                svg = ElementTree.fromstring(archive.read(c['md5ext']))
                text = ' '.join(''.join(e.itertext()).strip() for e in svg.iter() if e.tag.split('}')[-1]=='text')
                if re.search('credit|@MarioSwitcherMan|pnl|cocrea|remix|creator', text, re.I):
                    credits.append([t['name'], c['name'], text])

assert sorted(slots) == list(range(1, 46))
icons = {c['name']: c for t in targets if t['name']=='Icons' for c in t['costumes']}
def emit(asset):
    name = asset['md5ext']
    (out / name).write_bytes(archive.read(name))
    return name

# Only these slots have distinct, referenced performance frames in this
# revision. Read the literal waits in their "play loop" blocks. Never run
# the project or infer a sequence from the order of the costume library.
def motion(sprite, costumes, phase):
    blocks = sprite['blocks']
    definitions = {
        blocks[b['inputs']['custom_block'][1]]['mutation']['proccode']: b['next']
        for b in blocks.values() if isinstance(b, dict) and b['opcode'] == 'procedures_definition'
    }
    frames = []
    def phrase(loop):
        cues = []
        elapsed = 0
        def change(name):
            c = costumes[name]
            assert c['dataFormat'] == 'svg' and c['bitmapResolution'] == 1
            frame = dict(file=c['md5ext'], x=c['rotationCenterX'], y=c['rotationCenterY'])
            if frame not in frames:
                emit(c)
                frames.append(frame)
            if cues and cues[-1][0] == elapsed:
                cues.pop()
            cues.append([elapsed, frames.index(frame)])

        def read(key, argument):
            nonlocal elapsed
            while key:
                block = blocks[key]
                op, inputs = block['opcode'], block['inputs']
                if op == 'procedures_call':
                    code = block['mutation']['proccode']
                    if code != 'Stuff %s':  # sound and mute settings
                        arg = next(iter(inputs.values()))[1][1] if inputs else None
                        if code == 'Switch Costume %s':
                            change(arg)
                        else:
                            read(definitions[code], arg)
                elif op == 'looks_switchcostumeto':
                    change(blocks[inputs['COSTUME'][1]]['fields']['COSTUME'][0])
                elif op == 'control_wait':
                    elapsed += round(1000 * float(inputs['DURATION'][1][1]))
                elif op == 'control_repeat':
                    for _ in range(int(inputs['TIMES'][1][1])):
                        read(inputs['SUBSTACK'][1], argument)
                elif op == 'control_if':
                    test = blocks[inputs['CONDITION'][1]]
                    assert test['opcode'] in ('operator_equals', 'operator_gt')
                    value = int(test['inputs']['OPERAND2'][1][1])
                    if (int(argument) == value if test['opcode'] == 'operator_equals' else int(argument) > value):
                        read(inputs['SUBSTACK'][1], argument)
                else:
                    raise ValueError(op)
                key = block['next']

        change('idle2' if phase else 'idle')
        read(definitions['play loop %s'], loop)
        return cues
    a, b = [phrase(1 + phase * 2 + i) for i in range(2)]
    assert len(frames) > 1
    return dict(frames=frames, cues=[a] if a == b else [a, b])

motion_slots = ({22, 27, 29, 33, 42}, {22, 27, 42, 43})
cards = []
for k, sprite in sorted(slots.items()):
    costumes = {c['name']: c for c in sprite['costumes']}
    sounds = sprite['sounds']
    day = costumes['idle']
    night = day if k == 20 else costumes['idle2']
    icon = icons.get(f'{k:02}-a')
    color = '#292239'
    if icon:
        match = re.search(rb'fill="(#[0-9a-fA-F]{6})"', archive.read(icon['md5ext']))
        color = match[1].decode() if match else '#a4ddff'
    # Sound 2 or 4 can be a single frame. Its preceding take spans both phrases.
    pairs = []
    takes = []
    for start in ([0] if k == 20 else [0, 2]):
        first, second = sounds[start:start+2]
        pair = [emit(first)]
        if assets[second['md5ext']].get('frames') != 1:
            pair.append(emit(second))
        pairs.append(pair)
        labels = []
        for clip, file in zip((first, second), pair):
            details = assets[file]
            duration = details.get('frames', clip['sampleCount']) / details.get('hz', clip['rate'])
            labels.append(dict(name=clip['name'], seconds=round(duration, 2)))
        takes.append(labels)
    # Keep the original sprite names in the inventory and use the pack name on stage.
    display_name = 'Real' if k == 29 else sprite['name']
    cards.append(dict(number=k, name=display_name, color=color,
                      icon=emit(icon) if icon else None, poses=[emit(day), emit(night)],
                      motion=[motion(sprite, costumes, phase) if k in allowed else None
                              for phase, allowed in enumerate(motion_slots)],
                      tracks=pairs, takes=takes, part=sounds[0]['name']))

inventory = dict(file=source.name, sha256=digest, credits=credits, assets=assets,
                 targets=[{key:t[key] for key in ['name','costumes','sounds']} for t in targets])
(out / 'inventory.json').write_text(json.dumps(inventory, indent=2))
(out / 'pack.json').write_text(json.dumps(cards, indent=2))

print(f'{len(cards)} slots, {len(assets)} assets inventoried. Local review only at {out}')
