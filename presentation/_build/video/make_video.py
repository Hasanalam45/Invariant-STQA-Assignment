# Builds Invariant-Explainer-Video.mp4: frames from HTML (printed by Edge), narration from the
# offline Windows voice, joined by ffmpeg (imageio-ffmpeg).
# Needs on PYTHONPATH: pymupdf, imageio-ffmpeg. Needs NODE_PATH with pptxgenjs + jszip (to redraw the slides).
import html, json, os, subprocess, sys, wave
import fitz, imageio_ffmpeg
sys.path.insert(0, os.path.dirname(__file__))
from script import SCENES

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
BUILD = os.path.join(ROOT, 'presentation', '_build')
SHOTS = os.path.join(ROOT, 'screenshots')
WORK = os.environ.get('VIDEO_WORK', r'D:\Claude-Temp\video-work')
OUT = os.path.join(ROOT, 'presentation', 'Invariant-Explainer-Video.mp4')
EDGE = os.path.join(os.environ['ProgramFiles(x86)'], r'Microsoft\Edge\Application\msedge.exe')
os.makedirs(WORK, exist_ok=True)
url = lambda p: 'file:///' + p.replace('\\', '/')


def edge_pdf(src, pdf):
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--user-data-dir=' + os.path.join(WORK, 'edge'),
                    '--no-pdf-header-footer', '--virtual-time-budget=6000', '--print-to-pdf=' + pdf, url(src)], check=True)


def pdf_pngs(pdf, prefix):
    d = fitz.open(pdf)
    out = []
    for i, page in enumerate(d):
        p = os.path.join(WORK, f'{prefix}{i + 1:03d}.png')
        page.get_pixmap(matrix=fitz.Matrix(1920 / page.rect.width, 1920 / page.rect.width)).save(p)
        out.append(p)
    return out


# 1. slide images from the deck's layout preview
subprocess.run(['node', os.path.join(BUILD, 'build-pptx.js')], check=True, cwd=BUILD)
edge_pdf(os.path.join(BUILD, 'preview.html'), os.path.join(WORK, 'slides.pdf'))
SLIDES = pdf_pngs(os.path.join(WORK, 'slides.pdf'), 'slide-')
os.remove(os.path.join(BUILD, 'preview.html'))

# 2. frames
VX, VY, VW, VH = 80, 84, 1760, 772


def place(W, H, focus, zoom):
    fit = min(VW / W, VH / H)
    if not focus or not zoom:
        s = fit
        cx, cy = W / 2, H / 2
    else:
        x, y, w, h = focus
        s = max(fit, min(VW / (w + 140), VH / (h + 140), 1.9))
        cx, cy = x + w / 2, y + h / 2
    ox, oy = VW / 2 - cx * s, VH / 2 - cy * s
    ox = (VW - W * s) / 2 if W * s <= VW else min(0, max(VW - W * s, ox))
    oy = (VH - H * s) / 2 if H * s <= VH else min(0, max(VH - H * s, oy))
    return s, ox, oy


def frame(scene, line):
    cap, focus = line[0], line[1]
    v = scene['visual']
    inner = ''
    if v[0] == 'card':
        inner = (f'<div class="card"><div class="ct">{html.escape(v[1])}</div>'
                 f'<div class="cs">{html.escape(v[2])}</div></div>')
    else:
        if v[0] == 'shot':
            src, W, H, zoom = os.path.join(SHOTS, v[1]), v[2], v[3], True
        else:
            src, W, H, zoom = SLIDES[v[1] - 1], 1920, 1080, False
        s, ox, oy = place(W, H, focus, zoom)
        inner = (f'<div class="vp"><img src="{url(src)}" style="left:{ox:.1f}px;top:{oy:.1f}px;'
                 f'width:{W * s:.1f}px;height:{H * s:.1f}px">')
        if focus:
            x, y, w, h = focus
            inner += (f'<div class="hl" style="left:{x * s + ox - 8:.1f}px;top:{y * s + oy - 8:.1f}px;'
                      f'width:{w * s + 16:.1f}px;height:{h * s + 16:.1f}px"></div>')
        inner += '</div>'
    chapter = f'<div class="ch">{html.escape(scene["chapter"])}</div>' if scene['chapter'] else ''
    return f'<section>{chapter}{inner}<div class="cap"><span>{html.escape(cap)}</span></div></section>'


lines = [(si, li, sc, ln) for si, sc in enumerate(SCENES) for li, ln in enumerate(sc['lines'])]
css = '''@page{size:1920px 1080px;margin:0}body{margin:0;background:#08090B}
section{position:relative;width:1920px;height:1080px;overflow:hidden;break-after:page;background:radial-gradient(1200px 600px at 50% 0%,#1a1640 0%,#08090B 60%);
-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:'Segoe UI',sans-serif}
.ch{position:absolute;left:80px;top:30px;font:500 20px Consolas,monospace;letter-spacing:4px;color:#B4A9FF}
.vp{position:absolute;left:80px;top:84px;width:1760px;height:772px;overflow:hidden;border-radius:20px;background:#0E0F14;box-shadow:0 0 0 2px #262732}
.vp img{position:absolute}
.hl{position:absolute;border:5px solid #8B7BFF;border-radius:14px;box-shadow:0 0 0 4000px rgba(4,4,10,.58),0 0 36px 6px rgba(124,104,255,.75)}
.cap{position:absolute;left:100px;right:100px;top:876px;height:184px;display:flex;align-items:center;justify-content:center;text-align:center}
.cap span{font:400 40px/1.32 'Segoe UI',sans-serif;color:#F4F4F7}
.card{position:absolute;left:80px;top:84px;width:1760px;height:772px;display:flex;flex-direction:column;align-items:center;justify-content:center;
background:radial-gradient(700px 420px at 50% 45%,rgba(124,104,255,.30),transparent 70%)}
.ct{font:600 104px/1.1 'Segoe UI Semibold','Segoe UI',sans-serif;color:#F7F7FA;letter-spacing:-2px;text-align:center}
.cs{margin-top:28px;font:italic 52px Georgia,serif;color:#B4A9FF;text-align:center}'''
frames_html = os.path.join(WORK, 'frames.html')
with open(frames_html, 'w', encoding='utf-8') as f:
    f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css}</style></head><body>'
            + '\n'.join(frame(sc, ln) for _, _, sc, ln in lines) + '</body></html>')
edge_pdf(frames_html, os.path.join(WORK, 'frames.pdf'))
FRAMES = pdf_pngs(os.path.join(WORK, 'frames.pdf'), 'frame-')
assert len(FRAMES) == len(lines), (len(FRAMES), len(lines))

# 3. narration (offline Windows voice)
spoken = [ln[2] if len(ln) > 2 else ln[0] for _, _, _, ln in lines]
with open(os.path.join(WORK, 'lines.json'), 'w', encoding='utf-8') as f:
    json.dump(spoken, f)
ps = os.path.join(WORK, 'tts.ps1')
with open(ps, 'w', encoding='utf-8-sig') as f:
    f.write('''Add-Type -AssemblyName System.Speech
$w = "%s"
$lines = Get-Content -Raw -Encoding UTF8 "$w\\lines.json" | ConvertFrom-Json
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('Microsoft Zira Desktop'); $s.Rate = -1
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo 24000, ([System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen), ([System.Speech.AudioFormat.AudioChannel]::Mono)
for ($i = 0; $i -lt $lines.Count; $i++) {
  $s.SetOutputToWaveFile(("$w\\line-{0:D3}.wav" -f $i), $fmt)
  $s.Speak(($lines[$i] -replace '"', ''))
}
$s.SetOutputToNull()
''' % WORK)
subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps], check=True)

# 4. join audio with pauses, and time each frame to its sentence
RATE, LEAD = 24000, 0.6
silence = lambda sec: b'\x00\x00' * int(RATE * sec)
audio, durations = [silence(LEAD)], []
for i, (si, li, sc, ln) in enumerate(lines):
    with wave.open(os.path.join(WORK, f'line-{i:03d}.wav')) as w:
        data = w.readframes(w.getnframes())
    last_in_scene = li == len(sc['lines']) - 1
    gap = 1.0 if last_in_scene else 0.45
    audio += [data, silence(gap)]
    durations.append(len(data) / 2 / RATE + gap + (LEAD if i == 0 else 0))
narration = os.path.join(WORK, 'narration.wav')
with wave.open(narration, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(b''.join(audio))
with open(os.path.join(WORK, 'frames.txt'), 'w') as f:
    for p, d in zip(FRAMES, durations):
        f.write(f"file '{p}'\nduration {d:.3f}\n")
    f.write(f"file '{FRAMES[-1]}'\n")

# 5. encode
ff = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', os.path.join(WORK, 'frames.txt'),
                '-i', narration, '-vf', 'fps=25,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast',
                '-tune', 'stillimage', '-crf', '20', '-c:a', 'aac', '-b:a', '128k', '-shortest',
                '-movflags', '+faststart', OUT], check=True)
total = sum(durations)
print(f'ok: {OUT}  {len(lines)} sentences, {int(total // 60)} min {int(total % 60)} s')
