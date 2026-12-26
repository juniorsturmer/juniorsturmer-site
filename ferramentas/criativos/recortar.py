#!/usr/bin/env python3
"""Prepara a foto de um fundador: tira o fundo, aplica o P&B quente e enquadra a cabeça.

Uso: python3 ferramentas/criativos/recortar.py foto.jpg fotos/nome.png [--rosto N] [--escala 1.0] [--x 0] [--modelo human|isnet|ambos] [--caixa x,y,largura]
Requer: pip install onnxruntime numpy pillow "opencv-python-headless<5"
O retrato não é redesenhado: só recorte, enquadramento e tom.
"""
import argparse, os, sys, urllib.request
import cv2, numpy as np, onnxruntime as ort
from PIL import Image, ImageOps

W, H, K = 200, 134, 4            # moldura do template, em 4x
ROSTO, TOPO = 54, 7              # largura do rosto e folga acima da cabeça
URL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/'
MOD = {'human': ('u2net_human_seg.onnx', 320, (.485, .456, .406), (.229, .224, .225)),
       'isnet': ('isnet-general-use.onnx', 1024, (.5, .5, .5), (1, 1, 1))}
# luminância -> cor, medido no criativo original
TOM = np.array([[0, 0, 0, 0], [5, 5, 5, 3], [30, 33, 30, 24], [80, 86, 78, 70], [130, 140, 128, 116], [180, 191, 177, 166], [230, 235, 229, 219], [255, 250, 246, 238]], float)

ap = argparse.ArgumentParser()
ap.add_argument('entrada'); ap.add_argument('saida')
ap.add_argument('--rosto', type=int, default=0, help='qual rosto usar, da esquerda para a direita (0, 1...)')
ap.add_argument('--escala', type=float, default=1); ap.add_argument('--x', type=float, default=0)
ap.add_argument('--brilho', type=float, default=1, help='acima de 1 clareia os meios-tons')
ap.add_argument('--modelo', choices=[*MOD, 'ambos'], default='human', help='ambos = soma dos dois recortes')
ap.add_argument('--caixa', help='x,y,largura do rosto na foto, para perfil ou chapéu, quando a detecção falha')
a = ap.parse_args()

rgb = np.asarray(ImageOps.exif_transpose(Image.open(a.entrada)).convert('RGB'))
gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
if a.caixa:
    fx, fy, fw = map(int, a.caixa.split(',')); fh = fw
else:
    det = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    faces = sorted(det.detectMultiScale(gray, 1.08, 8, minSize=(gray.shape[1] // 14,) * 2), key=lambda f: f[0])
    if a.rosto >= len(faces): sys.exit(f'Achei {len(faces)} rosto(s) em {a.entrada}; use outra foto, outro --rosto ou --caixa.')
    fx, fy, fw, fh = map(int, faces[a.rosto])
if fw < 150: print(f'Aviso: rosto com só {fw}px na foto, pode ficar sem nitidez.')

# recorta em volta do rosto escolhido antes de segmentar
x0, x1 = max(0, int(fx - 2 * fw)), min(rgb.shape[1], int(fx + 3 * fw))
y0, y1 = max(0, int(fy - .9 * fh)), min(rgb.shape[0], int(fy + 3.2 * fh))
rgb = rgb[y0:y1, x0:x1]; fx -= x0; fy -= y0

def silhueta(modelo):
    nome, lado, media, desvio = MOD[modelo]
    cache = os.path.expanduser('~/.cache/criativos'); os.makedirs(cache, exist_ok=True); mp = f'{cache}/{nome}'
    if not os.path.exists(mp):
        urllib.request.urlretrieve(URL + nome, mp + '.part'); os.replace(mp + '.part', mp)
    s = ort.InferenceSession(mp, providers=['CPUExecutionProvider'])
    t = cv2.resize(rgb, (lado, lado), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    t = ((t - media) / desvio).astype(np.float32).transpose(2, 0, 1)[None]
    al = s.run(None, {s.get_inputs()[0].name: t})[0][0, 0]
    al = np.clip((al - al.min()) / (np.ptp(al) + 1e-6), 0, 1)
    al = cv2.resize(al, rgb.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    return np.clip((al - .2) / .65, 0, 1)
al = np.maximum(silhueta('human'), silhueta('isnet')) if a.modelo == 'ambos' else silhueta(a.modelo)
# mantém só a silhueta ligada ao rosto
_, lab = cv2.connectedComponents((al > .3).astype(np.uint8))
al[(lab != lab[int(fy + fw / 2), int(fx + fw / 2)]) & (al > .3)] = 0

# P&B com contraste, medido só na pessoa
if (al > .8).sum() < fw * fw / 2: sys.exit('Não consegui separar a pessoa do fundo; tente outro --modelo.')
L = rgb @ np.array([.299, .587, .114]); lo, hi = np.percentile(L[al > .8], [1.5, 99])
L = np.clip((L - lo) / (hi - lo + 1e-6), 0, 1) ** (1 / a.brilho); L = (L + .1 * (L * L * (3 - 2 * L) - L)) * 236
cor = np.stack([np.interp(L, TOM[:, 0], TOM[:, i]) for i in (1, 2, 3)], -1)

e = ROSTO * K * a.escala / fw
topo = np.argmax((al[:, max(0, fx):fx + fw] > .5).any(1))
falta = (H - TOPO) * K / (e * (rgb.shape[0] - topo))   # foto curta: aumenta até 35% para encostar na base
if falta > 1: e *= min(falta * 1.01, 1.35)
M = np.float32([[e, 0, (W / 2 + a.x) * K - (fx + fw / 2) * e], [0, e, TOPO * K - topo * e]])
pre = np.dstack([cor * al[..., None], al * 255]).astype(np.float32)
if e < 1: pre = cv2.GaussianBlur(pre, (0, 0), max(.01, .4 * (1 / e - 1)))
o = cv2.warpAffine(pre, M, (W * K, H * K), flags=cv2.INTER_CUBIC, borderValue=0)
A = np.clip(o[..., 3:], 0, 255); C = np.clip(o[..., :3] / np.maximum(A / 255, 1e-3), 0, 255)
if A[-4:].max() < 128: print('Aviso: a foto acaba antes da base da moldura; use uma foto com mais ombro ou aumente --escala.')
Image.fromarray(np.dstack([C, A]).round().astype(np.uint8), 'RGBA').save(a.saida)
print(a.saida)
