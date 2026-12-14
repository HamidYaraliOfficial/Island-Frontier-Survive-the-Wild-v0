import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pw_common import *
def start_game(pg,lang='fa'):
    wait_menu(pg);pg.evaluate("__ic.UI.setLang('%s')"%lang);pg.wait_for_timeout(300)
    pg.click('#mn');pg.wait_for_timeout(200);pg.click('.slotc button');pg.wait_for_function("window.__ic.G.mode==='play'",timeout=90000)
    pg.evaluate("window.__ic.manual=true;__ic.step(5,.05)")
def view(pg,x,z,yaw,pitch=.35,clock=9,rain=0,steps=3):
    pg.evaluate("(a)=>{const ic=__ic,G=ic.G;ic.tp(a[0],a[1],a[2]);G.cam.yaw=a[2]+Math.PI+a[6];G.cam.pitch=a[3];G.S.clock=a[4];G.S.rain=a[5];G.S.rainTarget=a[5];ic.step(a[7],.016);ic.render();}",[x,z,yaw,pitch,clock,rain,0,steps])
