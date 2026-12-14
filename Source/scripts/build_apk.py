#!/usr/bin/env python3
"""Offline APK packager (no Android SDK needed): writes classes.dex, binary AndroidManifest.xml, resources.arsc,
aligned ZIP, v1 (JAR) + v2 (APK Signature Scheme) signatures by itself. EXPERIMENTAL: not run on a real device.
Usage: build_apk.py <keystore.jks> <storepass> <alias> <outdir>"""
import struct,zlib,hashlib,os,sys,io,zipfile,base64,subprocess,tempfile,json
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12,pkcs7
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.join(HERE,'..');WWW=os.path.join(SRC,'www')
PKG='com.hamidyarali.islandfrontier';VER=json.load(open(os.path.join(SRC,'package.json')))['version'];vp=[int(x) for x in VER.split('.')];VCODE=vp[0]*10000+vp[1]*100+vp[2]
# ------------------------------------------------------------------ DEX
def uleb(n):
    o=bytearray()
    while True:
        b=n&0x7f;n>>=7
        if n:o.append(b|0x80)
        else:o.append(b);return bytes(o)
def build_dex():
    CLS='Lcom/hamidyarali/islandfrontier/MainActivity;';ACT='Landroid/app/Activity;';BUN='Landroid/os/Bundle;';WIN='Landroid/view/Window;';VIEW='Landroid/view/View;';WV='Landroid/webkit/WebView;';WS='Landroid/webkit/WebSettings;'
    CTX='Landroid/content/Context;';STR='Ljava/lang/String;';SYS='Ljava/lang/System;';OBJ='Ljava/lang/Object;';JSI='Landroid/webkit/JavascriptInterface;'
    M={'init':(CLS,'<init>','V',()),'onCreate':(CLS,'onCreate','V',(BUN,)),'onBack':(CLS,'onBackPressed','V',()),'onPause':(CLS,'onPause','V',()),'onResume':(CLS,'onResume','V',()),'exit':(CLS,'exit','V',()),
     'a_init':(ACT,'<init>','V',()),'a_onCreate':(ACT,'onCreate','V',(BUN,)),'a_rwf':(ACT,'requestWindowFeature','Z',('I',)),'a_getWindow':(ACT,'getWindow',WIN,()),'a_setCV':(ACT,'setContentView','V',(VIEW,)),'a_finish':(ACT,'finish','V',()),
     'a_onPause':(ACT,'onPause','V',()),'a_onResume':(ACT,'onResume','V',()),'w_addFlags':(WIN,'addFlags','V',('I',)),'w_decor':(WIN,'getDecorView',VIEW,()),'v_ui':(VIEW,'setSystemUiVisibility','V',('I',)),
     'wv_init':(WV,'<init>','V',(CTX,)),'wv_gs':(WV,'getSettings',WS,()),'ws_js':(WS,'setJavaScriptEnabled','V',('Z',)),'ws_dom':(WS,'setDomStorageEnabled','V',('Z',)),'ws_media':(WS,'setMediaPlaybackRequiresUserGesture','V',('Z',)),
     'wv_bg':(WV,'setBackgroundColor','V',('I',)),'wv_load':(WV,'loadUrl','V',(STR,)),'wv_pause':(WV,'onPause','V',()),'wv_resume':(WV,'onResume','V',()),'wv_addJI':(WV,'addJavascriptInterface','V',(OBJ,STR)),'sys_time':(SYS,'currentTimeMillis','J',())}
    F={'w':(CLS,'w',WV),'t':(CLS,'t','J')}
    URL='file:///android_asset/www/index.html';JSP="javascript:void(function(){try{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('pagehide'))}catch(e){}}())";JSB="javascript:void(window.__ic&&window.__ic.back&&window.__ic.back())";BR='AndroidBridge'
    types=set([CLS,ACT,BUN,WIN,VIEW,WV,WS,CTX,STR,SYS,OBJ,JSI,'V','Z','I','J']);sh=lambda t:'L' if t.startswith('L') else t
    protos=set();shorty={}
    for c,n,r,ps in M.values():protos.add((r,ps));shorty[(r,ps)]=sh(r)+''.join(sh(p) for p in ps)
    strings=set(types)|{URL,JSP,JSB,BR}|set(shorty.values())|{n for c,n,r,p in M.values()}|{f[1] for f in F.values()}
    S=sorted(strings);si={s:i for i,s in enumerate(S)};T=sorted(types,key=lambda t:si[t]);ti={t:i for i,t in enumerate(T)}
    P=sorted(protos,key=lambda p:(ti[p[0]],[ti[x] for x in p[1]]));pi={p:i for i,p in enumerate(P)}
    FL=sorted(F.values(),key=lambda f:(ti[f[0]],si[f[1]],ti[f[2]]));fi={f:i for i,f in enumerate(FL)}
    ML=sorted(M.values(),key=lambda m:(ti[m[0]],si[m[1]],pi[(m[2],m[3])]));mi={m:i for i,m in enumerate(ML)}
    mid=lambda k:mi[M[k]];fid=lambda k:fi[F[k]]
    def i35(op,regs,m):
        n=len(regs);r=list(regs)+[0]*(5-n);return[(n<<12)|(r[4]<<8)|op,m,(r[3]<<12)|(r[2]<<8)|(r[1]<<4)|r[0]]
    c4=lambda a,v:[((v&15)<<12)|(a<<8)|0x12];c16=lambda a,v:[(a<<8)|0x13,v&0xffff];c32=lambda a,v:[(a<<8)|0x14,v&0xffff,(v>>16)&0xffff];cs=lambda a,s:[(a<<8)|0x1a,si[s]];ni=lambda a,t:[(a<<8)|0x22,ti[t]]
    f22=lambda op,a,b,f:[(b<<12)|(a<<8)|op,f];mr=lambda op,a:[(a<<8)|op];RET=[0x000e]
    iv=lambda regs,k:i35(0x6e,regs,mid(k));isup=lambda regs,k:i35(0x6f,regs,mid(k));idir=lambda regs,k:i35(0x70,regs,mid(k))
    code={}
    code['init']=(1,1,1,idir([0],'a_init')+RET)
    code['exit']=(1,1,1,iv([0],'a_finish')+RET)
    code['onCreate']=(7,2,3,isup([5,6],'a_onCreate')+c4(0,1)+iv([5,0],'a_rwf')+iv([5],'a_getWindow')+mr(0x0c,0)+c16(1,0x480)+iv([0,1],'w_addFlags')+iv([0],'w_decor')+mr(0x0c,0)+c16(1,0x1706)+iv([0,1],'v_ui')
        +ni(0,WV)+idir([0,5],'wv_init')+f22(0x5b,0,5,fid('w'))+iv([0],'wv_gs')+mr(0x0c,1)+c4(2,1)+iv([1,2],'ws_js')+iv([1,2],'ws_dom')+c4(3,0)+iv([1,3],'ws_media')+c32(3,0xFF0B1A24)+iv([0,3],'wv_bg')
        +cs(4,BR)+iv([0,5,4],'wv_addJI')+iv([5,0],'a_setCV')+cs(4,URL)+iv([0,4],'wv_load')+RET)
    pre=i35(0x71,[],mid('sys_time'))+mr(0x0b,0)+f22(0x53,2,8,fid('t'))+[(4<<8)|0x9c,(2<<8)|0]+[(6<<8)|0x16,500]+[(4<<8)|0x31,(6<<8)|4]
    fin=iv([8],'a_finish')+RET;js=f22(0x5a,0,8,fid('t'))+f22(0x54,2,8,fid('w'))+cs(3,JSB)+iv([2,3],'wv_load')+RET
    code['onBack']=(9,1,2,pre+[(4<<8)|0x3b,2+len(fin)]+fin+js)
    code['onPause']=(3,1,2,f22(0x54,0,2,fid('w'))+cs(1,JSP)+iv([0,1],'wv_load')+iv([0],'wv_pause')+isup([2],'a_onPause')+RET)
    code['onResume']=(2,1,1,isup([1],'a_onResume')+f22(0x54,0,1,fid('w'))+iv([0],'wv_resume')+RET)
    # ---- data section
    sd=bytearray();soff=[]
    for s in S:soff.append(len(sd));b=s.encode('ascii');sd+=uleb(len(b))+b+b'\0'
    al=lambda n,a:(n+a-1)//a*a
    hdr=0x70;o_str=hdr;o_type=o_str+4*len(S);o_proto=o_type+4*len(T);o_field=o_proto+12*len(P);o_meth=o_field+8*len(FL);o_cls=o_meth+8*len(ML);data_off=al(o_cls+32,4)
    pos=data_off;p_sd=pos;pos+=len(sd);pos=al(pos,4);p_tl=pos
    tl={};tlb=bytearray()
    for p in P:
        if p[1] and p[1] not in tl:tl[p[1]]=p_tl+len(tlb);tlb+=struct.pack('<I',len(p[1]))+b''.join(struct.pack('<H',ti[x]) for x in p[1]);tlb+=b'\0\0' if len(p[1])%2 else b''
    pos=p_tl+len(tlb);pos=al(pos,4);p_code=pos;cb=bytearray();coff={}
    for k in ['init','exit','onBack','onCreate','onPause','onResume']:
        r,ins,outs,ws=code[k];coff[k]=p_code+len(cb);cb+=struct.pack('<HHHHII',r,ins,outs,0,0,len(ws))+b''.join(struct.pack('<H',w) for w in ws);cb+=b'\0'*((-len(cb))%4)
    pos=p_code+len(cb);p_ann=pos;annb=bytes([1])+uleb(ti[JSI])+uleb(0);pos+=len(annb);pos=al(pos,4);p_set=pos;setb=struct.pack('<II',1,p_ann);pos+=len(setb);p_dir=pos
    dirb=struct.pack('<IIII',0,0,1,0)+struct.pack('<II',mid('exit'),p_set);pos+=len(dirb);p_cd=pos
    cd=bytearray(uleb(0)+uleb(2)+uleb(1)+uleb(5));last=0
    for f in sorted(fi[f] for f in FL):cd+=uleb(f-last)+uleb(2);last=f
    cd+=uleb(mid('init'))+uleb(0x10001)+uleb(coff['init']);last=0
    for k in sorted(['exit','onBack','onCreate','onPause','onResume'],key=mid):cd+=uleb(mid(k)-last)+uleb(1)+uleb(coff[k]);last=mid(k)
    pos+=len(cd);pos=al(pos,4);p_map=pos
    items=[(0,1,0),(1,len(S),o_str),(2,len(T),o_type),(3,len(P),o_proto),(4,len(FL),o_field),(5,len(ML),o_meth),(6,1,o_cls),(0x2002,len(S),p_sd),(0x1001,len(tl),p_tl),(0x2001,6,p_code),(0x2004,1,p_ann),(0x1003,1,p_set),(0x2006,1,p_dir),(0x2000,1,p_cd),(0x1000,1,p_map)]
    mapb=struct.pack('<I',len(items))+b''.join(struct.pack('<HHII',t,0,n,o) for t,n,o in items);size=p_map+len(mapb)
    out=bytearray(size)
    h=b'dex\n035\0'+b'\0'*24+struct.pack('<IIIIIIIIIIIIIIIIII',size,0x70,0x12345678,0,0,p_map,len(S),o_str,len(T),o_type,len(P),o_proto,len(FL),o_field,len(ML),o_meth,1,o_cls)+struct.pack('<II',size-data_off,data_off)
    out[0:len(h)]=h
    for i,s in enumerate(S):struct.pack_into('<I',out,o_str+4*i,p_sd+soff[i])
    for i,t in enumerate(T):struct.pack_into('<I',out,o_type+4*i,si[t])
    for i,p in enumerate(P):struct.pack_into('<III',out,o_proto+12*i,si[shorty[p]],ti[p[0]],tl[p[1]] if p[1] else 0)
    for i,f in enumerate(FL):struct.pack_into('<HHI',out,o_field+8*i,ti[f[0]],ti[f[2]],si[f[1]])
    for i,m in enumerate(ML):struct.pack_into('<HHI',out,o_meth+8*i,ti[m[0]],pi[(m[2],m[3])],si[m[1]])
    struct.pack_into('<IIIIIIII',out,o_cls,ti[CLS],1,ti[ACT],0,0xffffffff,p_dir,p_cd,0)
    out[p_sd:p_sd+len(sd)]=sd;out[p_tl:p_tl+len(tlb)]=tlb;out[p_code:p_code+len(cb)]=cb;out[p_ann:p_ann+len(annb)]=annb;out[p_set:p_set+len(setb)]=setb;out[p_dir:p_dir+len(dirb)]=dirb;out[p_cd:p_cd+len(cd)]=cd;out[p_map:p_map+len(mapb)]=mapb
    out[12:32]=hashlib.sha1(bytes(out[32:])).digest();struct.pack_into('<I',out,8,zlib.adler32(bytes(out[12:]))&0xffffffff)
    return bytes(out)
# ------------------------------------------------------------------ binary XML + resources.arsc
def pool(strings):
    d=bytearray();offs=[]
    for s in strings:offs.append(len(d));assert len(s)<0x7fff;d+=struct.pack('<H',len(s))+s.encode('utf-16-le')+b'\0\0'
    d+=b'\0'*((-len(d))%4);ss=28+4*len(strings)
    return struct.pack('<HHIIIIII',1,28,ss+len(d),len(strings),0,0,ss,0)+b''.join(struct.pack('<I',o) for o in offs)+bytes(d)
AID={'name':0x01010003,'label':0x01010001,'icon':0x01010002,'versionCode':0x0101021b,'versionName':0x0101021c,'minSdkVersion':0x0101020c,'targetSdkVersion':0x01010270,'allowBackup':0x01010280,'hardwareAccelerated':0x010102d3,
 'supportsRtl':0x010103af,'usesCleartextTraffic':0x010104ec,'extractNativeLibs':0x010104ea,'exported':0x01010010,'screenOrientation':0x0101001e,'configChanges':0x0101001f,'windowSoftInputMode':0x0101022b,'launchMode':0x0101001d,'roundIcon':0x0101052c}
NS='http://schemas.android.com/apk/res/android'
def build_axml(with_res):
    cfg=0x80|0x400|0x800|0x100|0x10|0x20|0x200|0x1000|0x2000|0x4
    lab=('ref',0x7f010000) if with_res else ('str','Island Frontier')
    app=[('label',)+lab,('allowBackup','bool',False),('hardwareAccelerated','bool',True),('supportsRtl','bool',True),('usesCleartextTraffic','bool',False),('extractNativeLibs','bool',False)]
    if with_res:app+=[('icon','ref',0x7f020000),('roundIcon','ref',0x7f020000)]
    tree=('manifest',[(None,'package','str',PKG),('versionCode','int',VCODE),('versionName','str',VER)],[
      ('uses-sdk',[('minSdkVersion','int',24),('targetSdkVersion','int',34)],[]),
      ('application',app,[('activity',[('name','str','com.hamidyarali.islandfrontier.MainActivity'),('exported','bool',True),('launchMode','int',2),('screenOrientation','int',6),('configChanges','hex',cfg),('windowSoftInputMode','hex',0x10)],[
        ('intent-filter',[],[('action',[('name','str','android.intent.action.MAIN')],[]),('category',[('name','str','android.intent.category.LAUNCHER')],[])])])])])
    def norm(a):
        if a[0] is None:return(None,a[1],a[2],a[3])
        return('a',)+tuple(a)
    used=set();others=[]
    def walk(n,fn):
        fn(n)
        for c in n[2]:walk(c,fn)
    def collect(n):
        for a in n[1]:
            if a[0] is None:others.append(a[1]);others.append(a[3]) if a[2]=='str' else None
            else:
                used.add(a[0])
                if len(a)>=3 and a[1]=='str' or (len(a)==3 and a[1]=='str'):pass
        others.append(n[0])
    walk(tree,collect)
    names=sorted(used,key=lambda k:AID[k]);pl=list(names)
    def add(s):
        if s not in pl:pl.append(s)
        return pl.index(s)
    add('android');add(NS)
    def parse(n):
        attrs=[]
        for a in n[1]:
            if a[0] is None:attrs.append((0,0xffffffff,add(a[1]),a[2],a[3]));add(a[3]) if a[2]=='str' else None
            else:
                k,t,v=a[0],a[1],a[2]
                if t=='str':add(v)
                attrs.append((AID[k],names.index(k),None,t,v))
        add(n[0]);[parse(c) for c in n[2]]
    parse(tree)
    def el(n,out):
        attrs=[]
        for a in n[1]:
            if a[0] is None:
                attrs.append((0,0xffffffff,pl.index(a[1]),pl.index(a[3]),0x03,pl.index(a[3])))
            else:
                k,t,v=a[0],a[1],a[2];ns=pl.index(NS)
                if t=='str':attrs.append((AID[k],ns,names.index(k),pl.index(v),0x03,pl.index(v)))
                elif t=='ref':attrs.append((AID[k],ns,names.index(k),0xffffffff,0x01,v))
                elif t=='bool':attrs.append((AID[k],ns,names.index(k),0xffffffff,0x12,0xffffffff if v else 0))
                elif t=='int':attrs.append((AID[k],ns,names.index(k),0xffffffff,0x10,v))
                elif t=='hex':attrs.append((AID[k],ns,names.index(k),0xffffffff,0x11,v))
        attrs.sort(key=lambda x:(x[0],x[2]))
        out.append(struct.pack('<HHIIIIIHHHHHH',0x0102,16,36+20*len(attrs),1,0xffffffff,0xffffffff,pl.index(n[0]),20,20,len(attrs),0,0,0))
        for a in attrs:out.append(struct.pack('<IIIHBBI',a[1],a[2],a[3],8,0,a[4],a[5]))
        for c in n[2]:el(c,out)
        out.append(struct.pack('<HHIIIII',0x0103,16,24,1,0xffffffff,0xffffffff,pl.index(n[0])))
    body=[struct.pack('<HHIIIII',0x0100,16,24,1,0xffffffff,pl.index('android'),pl.index(NS))];el(tree,body);body.append(struct.pack('<HHIIIII',0x0101,16,24,1,0xffffffff,pl.index('android'),pl.index(NS)))
    sp=pool(pl);rm=struct.pack('<HHI',0x0180,8,8+4*len(names))+b''.join(struct.pack('<I',AID[k]) for k in names);b=sp+rm+b''.join(body)
    return struct.pack('<HHI',3,8,8+len(b))+b
def build_arsc():
    vals=['Island Frontier','مرز بقا','res/mipmap/ic_launcher.png'];gp=pool(vals);ts=pool(['string','mipmap']);ks=pool(['app_name','ic_launcher'])
    cfg=lambda lang:struct.pack('<IHHccccBBHBBBBHHHH',28,0,0,lang[0:1],lang[1:2],b'\0',b'\0',0,0,0,0,0,0,0,0,0,0,0) if lang else struct.pack('<I24x',28)
    def typ(tid,config,entries):
        hs=20+28;eo=hs+4*len(entries);ent=b'';offs=[]
        for key,vi in entries:offs.append(len(ent));ent+=struct.pack('<HHI',8,0,key)+struct.pack('<HBBI',8,0,3,vi)
        return struct.pack('<HHIBBHII',0x0201,hs,eo+len(ent),tid,0,0,len(entries),eo)+config+b''.join(struct.pack('<I',o) for o in offs)+ent
    spec=lambda tid:struct.pack('<HHIBBHI',0x0202,16,20,tid,0,0,1)+struct.pack('<I',0)
    chunks=spec(1)+typ(1,cfg(None),[(0,0)])+typ(1,cfg(b'fa'),[(0,1)])+spec(2)+typ(2,cfg(None),[(1,2)])
    hdr=288;pk=struct.pack('<HHII',0x0200,hdr,hdr+len(ts)+len(ks)+len(chunks),0x7f)+PKG.ljust(128,'\0').encode('utf-16-le')+struct.pack('<IIIII',hdr,2,hdr+len(ts),2,0)
    pk+=ts+ks+chunks;pk=pk[:4]+struct.pack('<I',len(pk))+pk[8:]
    return struct.pack('<HHII',2,12,12+len(gp)+len(pk),1)+gp+pk
# ------------------------------------------------------------------ zip / signing
def ls(b):return struct.pack('<I',len(b))+b
def sign_all(entries,ks,pw,alias,out):
    p12=tempfile.mktemp(suffix='.p12');subprocess.run(['keytool','-importkeystore','-srckeystore',ks,'-srcstorepass',pw,'-destkeystore',p12,'-deststoretype','PKCS12','-deststorepass',pw,'-srcalias',alias,'-noprompt'],check=True,capture_output=True)
    key,cert,_=pkcs12.load_key_and_certificates(open(p12,'rb').read(),pw.encode());os.remove(p12)
    mf=b'Manifest-Version: 1.0\r\nCreated-By: 1.0 (Android)\r\n\r\n';secs=[]
    for n,(d,_) in entries:
        s=('Name: %s\r\nSHA-256-Digest: %s\r\n\r\n'%(n,base64.b64encode(hashlib.sha256(d).digest()).decode())).encode();secs.append((n,s));mf+=s
    sf=b'Signature-Version: 1.0\r\nCreated-By: 1.0 (Android)\r\nSHA-256-Digest-Manifest: '+base64.b64encode(hashlib.sha256(mf).digest())+b'\r\nX-Android-APK-Signed: 2\r\n\r\n'
    for n,s in secs:sf+=('Name: %s\r\nSHA-256-Digest: %s\r\n\r\n'%(n,base64.b64encode(hashlib.sha256(s).digest()).decode())).encode()
    rsa=pkcs7.PKCS7SignatureBuilder().set_data(sf).add_signer(cert,key,hashes.SHA256()).sign(serialization.Encoding.DER,[pkcs7.PKCS7Options.DetachedSignature,pkcs7.PKCS7Options.NoCapabilities])
    allent=entries+[('META-INF/MANIFEST.MF',(mf,True)),('META-INF/CERT.SF',(sf,True)),('META-INF/CERT.RSA',(rsa,True))]
    # fix alignment properly (rebuild with correct padding)
    bio=io.BytesIO();z=zipfile.ZipFile(bio,'w')
    for n,(d,comp) in allent:
        zi=zipfile.ZipInfo(n,(2026,1,1,0,0,0));zi.create_system=0;zi.external_attr=0;zi.compress_type=zipfile.ZIP_DEFLATED if comp else zipfile.ZIP_STORED
        if not comp:
            need=(-(bio.tell()+30+len(n.encode())))%4
            if need:
                L=need+4;zi.extra=struct.pack('<HH',0xD935,L-4)+b'\0'*(L-4)
                if (bio.tell()+30+len(n.encode())+len(zi.extra))%4:raise SystemExit('align')
        z.writestr(zi,d)
    z.close();apk=bio.getvalue()
    # ---- APK Signature Scheme v2
    eocd=apk.rfind(b'PK\x05\x06');cdoff=struct.unpack('<I',apk[eocd+16:eocd+20])[0]
    s1,s3,s4=apk[:cdoff],apk[cdoff:eocd],apk[eocd:]
    def chunks(b):return [b[i:i+(1<<20)] for i in range(0,len(b),1<<20)] or [b'']
    cds=[];
    for sec in (s1,s3,s4):
        for c in chunks(sec):cds.append(hashlib.sha256(b'\xa5'+struct.pack('<I',len(c))+c).digest())
    top=hashlib.sha256(b'\x5a'+struct.pack('<I',len(cds))+b''.join(cds)).digest()
    der=cert.public_bytes(serialization.Encoding.DER);spki=key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)
    digests=ls(struct.pack('<I',0x0103)+ls(top));signed=ls(digests)+ls(ls(der))+ls(b'')
    sig=key.sign(signed,padding.PKCS1v15(),hashes.SHA256());signer=ls(signed)+ls(ls(struct.pack('<I',0x0103)+ls(sig)))+ls(spki)
    value=ls(ls(signer));pair=struct.pack('<QI',4+len(value),0x7109871a)+value;block=struct.pack('<Q',len(pair)+8+16)+pair+struct.pack('<Q',len(pair)+8+16)+b'APK Sig Block 42'
    e=bytearray(s4);struct.pack_into('<I',e,16,cdoff+len(block))
    open(out,'wb').write(s1+block+s3+bytes(e));return hashlib.sha256(der).hexdigest()
def collect_assets(root):
    ents=[]
    for d,_,fs in os.walk(root):
        for f in sorted(fs):
            p=os.path.join(d,f);rel=os.path.relpath(p,root).replace(os.sep,'/')
            if rel.endswith('.map'):continue
            ents.append(('assets/www/'+rel,(open(p,'rb').read(),not rel.endswith(('.png','.jpg')))))
    return sorted(ents)
def main():
    ks,pw,alias,outdir=sys.argv[1:5];os.makedirs(outdir,exist_ok=True)
    icon=open(os.path.join(SRC,'..','Logo','logo_icon_1024.png'),'rb').read()
    from PIL import Image
    im=Image.open(io.BytesIO(icon)).convert('RGBA').resize((192,192),Image.LANCZOS);b=io.BytesIO();im.save(b,'PNG',optimize=True);ic=b.getvalue()
    assets=collect_assets(WWW);dex=build_dex()
    full=[('AndroidManifest.xml',(build_axml(True),True)),('classes.dex',(dex,True)),('resources.arsc',(build_arsc(),False)),('res/mipmap/ic_launcher.png',(ic,False))]+assets
    plain=[('AndroidManifest.xml',(build_axml(False),True)),('classes.dex',(dex,True))]+assets
    fp=sign_all(full,ks,pw,alias,os.path.join(outdir,'IslandFrontier-%s-release.apk'%VER))
    sign_all(plain,ks,pw,alias,os.path.join(outdir,'IslandFrontier-%s-release-plain.apk'%VER))
    print('cert sha256',fp)
if __name__=='__main__':main()
