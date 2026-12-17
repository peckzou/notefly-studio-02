"""Rebuild the two-page test book with the project's own music glyphs."""
from pathlib import Path
import re
from reportlab.pdfgen.canvas import Canvas
from fontTools.svgLib.path import parse_path
from fontTools.pens.basePen import BasePen
import fitz

base=Path(__file__).parent/'fixtures'
paths=dict(re.findall('export const (\\w+) = "([^"]+)"',(base.parent.parent/'src/musicGlyphs.ts').read_text()))
class PDFPen(BasePen):
 def _moveTo(self,a): path.moveTo(*a)
 def _lineTo(self,a): path.lineTo(*a)
 def _curveToOne(self,a,b,c): path.curveTo(*a,*b,*c)
 def _closePath(self): path.close()
def glyph(k,x,y,g):
 global path
 c.saveState()
 c.translate(x,y)
 c.scale(g/250,g/250)
 path=c.beginPath()
 parse_path(paths[k],PDFPen(None))
 c.drawPath(path,stroke=0,fill=1,fillMode=1)
 c.restoreState()
def staff(y,items,bass=False,number=True):
 g=11
 c.setLineWidth(.85)
 for i in range(5): c.line(41,y+i*g,562,y+i*g)
 glyph('bass' if bass else 'treble',48,y+(3 if bass else 1)*g,g)
 if number:
  c.setFont('Times-Bold',26)
  for offset in [0,22]: c.drawCentredString(95,y+offset+2,'4')
 for i,ch in enumerate(items):
  if ch==None:continue
  if type(ch)==int:ch=[ch]
  x=124+i*57
  for step in ch:
   if step<=-2 or step>=10:
    c.setLineWidth(1.2)
    c.line(x-10,y+step*g*.5,x+10,y+step*g*.5)
   glyph('head',x-.59*g,y+step*g*.5,g)
  up=(max(ch)+min(ch))/2<4
  dx=5.8 if up else -5.8
  c.setLineWidth(1.35)
  c.line(x+dx,y+min(ch)*g*.5-(0 if up else 37),x+dx,y+max(ch)*g*.5+(37 if up else 0))
 for x in [323,557,561]:
  c.setLineWidth(2.6 if x==561 else 1)
  c.line(x,y,x,y+4*g)
def title(t,sub,n):
 c.setFillColorRGB(.12,.16,.28)
 c.setFont('Helvetica-Bold',22)
 c.drawString(39,360,t)
 c.setFont('Helvetica',11)
 c.drawString(40,340,sub)
 c.drawRightString(555,360,'NOTEFLY   /   0'+str(n))
 c.setFillColorRGB(.06,.06,.13)
 c.setFont('Helvetica',9)
 c.drawString(41,22,'NoteFly     |     Piano flight series     |     Practice with both hands')
c=Canvas(str(base/'Flight.pdf'),pagesize=(600,405))
c.setTitle('NoteFly - Piano Flight Studies')
title('Cloud Steps','Eight notes at a time. Play from left to right.',1)
staff(243,[-2,-1,0,1,2,3,4,5])
staff(89,[6,5,4,3,2,0,-1,-2],number=False)
c.showPage()
title('Wingmates','Line up the two staves. Play the notes in each column together.',2)
staff(234,[[0,2],[1,3],[2,4],5,[1,3,5],[0,2],[-1,2,4],[-2,0,2]])
staff(104,[3,None,0,None,-1,None,0,3],bass=True)
c.setLineWidth(1.5)
c.line(41,104,41,278)
c.showPage()
c.save()
doc=fitz.open(base/'Flight.pdf')
for i,p in enumerate(doc):
 pix=p.get_pixmap(matrix=fitz.Matrix(3,3),alpha=True)
 pix.save(str(base/f'page{i+1}.png'))
