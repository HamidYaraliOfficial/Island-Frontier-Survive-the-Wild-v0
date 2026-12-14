#!/usr/bin/env python3
"""Independent re-parse/verification of an APK made by build_apk.py (structure, v1, v2, DEX, manifest, resources). Not a device test."""
import struct,zlib,hashlib,sys,zipfile,subprocess,io
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding
def rd(b,o,f):return struct.unpack_from(f,b,o)
def check(n,c,d=''):print(('OK   ' if c else 'FAIL ')+n+(('  '+str(d)) if d and not c else ''));return c
def main(apk):
    ok=True;data=open(apk,'rb').read();z=zipfile.ZipFile(apk)
    ok&=check('zip: CRC of all entries',z.testzip() is None)
    names=z.namelist();ok&=check('zip: has manifest, dex, META-INF signature files',all(n in names for n in['AndroidManifest.xml','classes.dex','META-INF/MANIFEST.MF','META-INF/CERT.SF','META-INF/CERT.RSA']))
    bad=[]
    for i in z.infolist():
        if i.compress_type==0:
            ho=i.header_offset;nl,el=rd(data,ho+26,'<HH');off=ho+30+nl+el
            if off%4:bad.append(i.filename)
    ok&=check('zip: stored entries 4-byte aligned',not bad,bad[:3])
    if 'resources.arsc' in names:ok&=check('zip: resources.arsc is stored (uncompressed)',z.getinfo('resources.arsc').compress_type==0)
    r=subprocess.run(['java','-m','jdk.jartool/sun.security.tools.jarsigner.Main','-verify','-certs',apk],capture_output=True,text=True);out=r.stdout+r.stderr
    ok&=check('v1: jarsigner verifies the JAR signature',('jar verified' in out) and 'Android Debug' not in out,out[-300:])
    # ---- v2
    e=data.rfind(b'PK\x05\x06');cdo=rd(data,e+16,'<I')[0];sig_end=cdo
    ok&=check('v2: signing block magic',data[cdo-16:cdo]==b'APK Sig Block 42')
    sz=rd(data,cdo-24,'<Q')[0];start=cdo-sz-8;ok&=check('v2: block size fields match',rd(data,start,'<Q')[0]==sz)
    p=start+8;val=None
    while p<cdo-24:
        l,=rd(data,p,'<Q');i,=rd(data,p+8,'<I')
        if i==0x7109871a:val=data[p+12:p+8+l]
        p+=8+l
    ok&=check('v2: scheme block present',val is not None)
    sl,=rd(val,0,'<I');signers=val[4:4+sl];l1,=rd(signers,0,'<I');signer=signers[4:4+l1]
    def seq(b,o):l,=rd(b,o,'<I');return b[o+4:o+4+l],o+4+l
    signed,o=seq(signer,0);sigs,o=seq(signer,o);spki,o=seq(signer,o)
    dg,o2=seq(signed,0);certs,o2=seq(signed,o2);dgs,_=seq(dg,0);aid=rd(dgs,0,'<I')[0];dl=rd(dgs,4,'<I')[0];dig=dgs[8:8+dl]
    s1,s3,s4=data[:start],data[cdo:e],bytearray(data[e:]);struct.pack_into('<I',s4,16,start);s4=bytes(s4)
    cds=[hashlib.sha256(b'\xa5'+struct.pack('<I',len(c))+c).digest() for s in(s1,s3,s4) for c in[s[i:i+(1<<20)] for i in range(0,len(s),1<<20)]]
    top=hashlib.sha256(b'\x5a'+struct.pack('<I',len(cds))+b''.join(cds)).digest()
    ok&=check('v2: recomputed APK digest equals signed digest (algo 0x%x)'%aid,top==dig and aid==0x103)
    ent=sigs[4:4+rd(sigs,0,'<I')[0]];sa=rd(ent,0,'<I')[0];sig=ent[8:8+rd(ent,4,'<I')[0]]
    cder=certs[4:4+rd(certs,0,'<I')[0]];cert=x509.load_der_x509_certificate(cder)
    try:cert.public_key().verify(sig,signed,padding.PKCS1v15(),hashes.SHA256());good=True
    except Exception as ex:good=False
    ok&=check('v2: RSA-SHA256 signature verifies',good)
    ok&=check('cert: owner is the release key (not Android Debug)','Hamid Yarali' in cert.subject.rfc4514_string() and 'Android Debug' not in cert.subject.rfc4514_string(),cert.subject.rfc4514_string())
    print('     cert subject:',cert.subject.rfc4514_string(),'| key bits:',cert.public_key().key_size,'| valid until',cert.not_valid_after_utc.date(),'| SHA-256',hashlib.sha256(cder).hexdigest())
    # ---- DEX
    d=z.read('classes.dex');ok&=check('dex: magic/size/checksum/sha1',d[:8]==b'dex\n035\0' and rd(d,32,'<I')[0]==len(d) and rd(d,8,'<I')[0]==zlib.adler32(d[12:])&0xffffffff and d[12:32]==hashlib.sha1(d[32:]).digest())
    H=rd(d,32,'<'+'I'*18);fs,hs,en,_,_,mo,ss,so,ts,to,ps,po,fcs,fo,ms,mof,cs,co=H;ok&=check('dex: header size/endian',hs==0x70 and en==0x12345678)
    strs=[];  # decode
    for i in range(ss):
        off,=rd(d,so+4*i,'<I');n=0;sh=0
        while True:
            b=d[off];off+=1;n|=(b&0x7f)<<sh;sh+=7
            if not b&0x80:break
        end=d.index(b'\0',off);strs.append(d[off:end].decode())
    ok&=check('dex: strings sorted & unique',strs==sorted(set(strs)))
    types=[rd(d,to+4*i,'<I')[0] for i in range(ts)];ok&=check('dex: type_ids sorted by string idx',types==sorted(types))
    meths=[rd(d,mof+8*i,'<HHI') for i in range(ms)];ok&=check('dex: method_ids sorted (class,name,proto)',meths==sorted(meths,key=lambda m:(m[0],m[2],m[1])))
    flds=[rd(d,fo+8*i,'<HHI') for i in range(fcs)];ok&=check('dex: field_ids sorted',flds==sorted(flds,key=lambda m:(m[0],m[2],m[1])))
    protos=[rd(d,po+12*i,'<III') for i in range(ps)];ok&=check('dex: proto_ids sorted by return type',[p[1] for p in protos]==sorted(p[1] for p in protos))
    mp,=rd(d,mo,'<I');items=[rd(d,mo+4+12*i,'<HHII') for i in range(mp)];ok&=check('dex: map list offsets ascending & in file',[x[3] for x in items]==sorted(x[3] for x in items) and items[-1][3]+4+12*mp==len(d))
    # class data + code decode
    cdef=rd(d,co,'<IIIIIIII');cd=cdef[6];
    def uleb(o):
        n=0;sh=0
        while True:
            b=d[o];o+=1;n|=(b&0x7f)<<sh;sh+=7
            if not b&0x80:return n,o
    o=cd;cnt=[];
    for _ in range(4):v,o=uleb(o);cnt.append(v)
    ok&=check('dex: class_data counts (0 static, 2 inst fields, 1 direct, 5 virtual methods)',cnt==[0,2,1,5],cnt)
    for _ in range(cnt[1]):_,o=uleb(o);_,o=uleb(o)
    mi=0;lst=[]
    for _ in range(cnt[2]+cnt[3]):
        df,o=uleb(o);fl,o=uleb(o);co_,o=uleb(o);mi+=df;lst.append((mi,fl,co_))
        if _==cnt[2]-1:mi=0
    LEN={0x12:1,0x13:2,0x14:3,0x16:2,0x1a:2,0x22:2,0x53:2,0x54:2,0x5a:2,0x5b:2,0x6e:3,0x6f:3,0x70:3,0x71:3,0x0a:1,0x0b:1,0x0c:1,0x0e:1,0x31:2,0x3b:2,0x9c:2}
    allok=True
    for mi_,fl,coff in lst:
        r,ins,outs,tr,dbg,n=rd(d,coff,'<HHHHII');u=list(struct.unpack_from('<%dH'%n,d,coff+16));i=0;starts=[]
        while i<n:
            op=u[i]&0xff;starts.append(i)
            if op not in LEN:allok=False;break
            i+=LEN[op]
        if i!=n:allok=False
        for s in starts:
            if u[s]&0xff==0x3b:
                if (s+ (u[s+1]-0 if u[s+1]<0x8000 else u[s+1]-0x10000)) not in starts:allok=False
        for s in starts:
            op=u[s]&0xff
            if op in(0x6e,0x6f,0x70,0x71) and u[s+1]>=ms:allok=False
            if op in(0x1a,) and u[s+1]>=ss:allok=False
            if op in(0x53,0x54,0x5a,0x5b) and u[s+1]>=fcs:allok=False
            if op==0x22 and u[s+1]>=ts:allok=False
            # registers used must be < registers_size
            if op in(0x6e,0x6f,0x70,0x71):
                c=(u[s]>>12)&0xf;regs=[u[s+2]&0xf,(u[s+2]>>4)&0xf,(u[s+2]>>8)&0xf,(u[s+2]>>12)&0xf,(u[s]>>8)&0xf][:c]
                if any(x>=r for x in regs):allok=False
    NAMES={0x12:'const/4',0x13:'const/16',0x14:'const',0x16:'const-wide/16',0x1a:'const-string',0x22:'new-instance',0x53:'iget-wide',0x54:'iget-object',0x5a:'iput-wide',0x5b:'iput-object',0x6e:'invoke-virtual',0x6f:'invoke-super',0x70:'invoke-direct',0x71:'invoke-static',0x0a:'move-result',0x0b:'move-result-wide',0x0c:'move-result-object',0x0e:'return-void',0x31:'cmp-long',0x3b:'if-gez',0x9c:'sub-long'}
    def tname(i):return strs[types[i]]
    def mname(i):c,pr,nm=meths[i];return tname(c)+'->'+strs[nm]+'/'+str(len(rd(d,protos[pr][2],'<I')) and rd(d,protos[pr][2],'<I')[0] if protos[pr][2] else 0)
    listing=[]
    for mi_,fl,coff in lst:
        r,ins,outs,tr,dbg,n=rd(d,coff,'<HHHHII');u=list(struct.unpack_from('<%dH'%n,d,coff+16));i=0;listing.append('  method '+mname(mi_)+'  regs=%d ins=%d outs=%d'%(r,ins,outs))
        while i<n:
            op=u[i]&0xff;nm=NAMES.get(op,'?%x'%op);a=(u[i]>>8)&0xf;arg=''
            if op in(0x6e,0x6f,0x70,0x71):c=(u[i]>>12)&0xf;regs=[u[i+2]&0xf,(u[i+2]>>4)&0xf,(u[i+2]>>8)&0xf,(u[i+2]>>12)&0xf,(u[i]>>8)&0xf][:c];arg='{'+','.join('v%d'%x for x in regs)+'} '+mname(u[i+1])
            elif op==0x1a:arg='v%d, "%s"'%((u[i]>>8)&0xff,strs[u[i+1]][:48])
            elif op==0x22:arg='v%d, %s'%((u[i]>>8)&0xff,tname(u[i+1]))
            elif op in(0x53,0x54,0x5a,0x5b):arg='v%d, v%d, field#%d(%s)'%(a,(u[i]>>12)&0xf,u[i+1],strs[flds[u[i+1]][2]])
            elif op in(0x0a,0x0b,0x0c):arg='v%d'%((u[i]>>8)&0xff)
            elif op in(0x13,0x16):arg='v%d, #%d'%((u[i]>>8)&0xff,u[i+1])
            elif op==0x14:arg='v%d, #0x%x'%((u[i]>>8)&0xff,u[i+1]|(u[i+2]<<16))
            elif op==0x12:arg='v%d, #%d'%(a,(u[i]>>12)&0xf)
            elif op in(0x9c,0x31):arg='v%d, v%d, v%d'%((u[i]>>8)&0xff,u[i+1]&0xff,u[i+1]>>8)
            elif op==0x3b:arg='v%d, +%d'%((u[i]>>8)&0xff,u[i+1])
            listing.append('    %04x: %s %s'%(i,nm,arg));i+=LEN[op]
    print('     DEX disassembly (for review):');print('\n'.join('     '+l for l in listing))
    ok&=check('dex: all 6 code items decode to exact length, branch targets on instruction boundaries, indices/registers in range',allok)
    # ---- manifest / arsc
    dump_axml(z.read('AndroidManifest.xml'))
    if 'resources.arsc' in names:dump_arsc(z.read('resources.arsc'))
    print('RESULT:','ALL CHECKS PASSED' if ok else 'SOME CHECKS FAILED');return ok
def dump_axml(b):
    t,hs,sz=rd(b,0,'<HHI');assert t==3 and sz==len(b);o=8;pl=None;ids=[]
    def pool(o):
        sc=rd(b,o+8,'<I')[0];fl=rd(b,o+16,'<I')[0];ss=rd(b,o+20,'<I')[0];L=[]
        for i in range(sc):
            so=rd(b,o+28+4*i,'<I')[0]+o+ss;n=rd(b,so,'<H')[0];L.append(b[so+2:so+2+2*n].decode('utf-16-le'))
        return L
    depth=0;lines=[];prev=-1;sortedok=True
    while o<len(b):
        t,hs,sz=rd(b,o,'<HHI')
        if t==1:pl=pool(o)
        elif t==0x180:ids=[rd(b,o+8+4*i,'<I')[0] for i in range((sz-8)//4)]
        elif t==0x102:
            ns,nm,asx,asz,ac=rd(b,o+16,'<IIHHH');pr=-1;at=[]
            for i in range(ac):
                a=o+16+20+i*20;ans,anm,raw,_s,_r,ty,da=rd(b,a,'<IIIHBBI');rid=ids[anm] if anm<len(ids) and ans!=0xffffffff else 0
                if rid<pr:sortedok=False
                pr=rid;v=pl[raw] if raw!=0xffffffff else {0x10:str(da),0x11:hex(da),0x12:str(bool(da)),0x01:'@0x%x'%da}.get(ty,str(da))
                at.append('%s=%s'%(pl[anm],v))
            lines.append('  '*depth+'<%s %s>'%(pl[nm],' '.join(at)));depth+=1
        elif t==0x103:depth-=1
        o+=sz
    print('     AndroidManifest.xml (decoded):');[print('     '+l) for l in lines];check('axml: attributes ordered by resource id (required by Android)',sortedok)
def dump_arsc(b):
    t,hs,sz,pc=rd(b,0,'<HHII');check('arsc: header/size/package count',t==2 and sz==len(b) and pc==1)
    o=12;gt,ghs,gsz=rd(b,o,'<HHI');n=rd(b,o+8,'<I')[0];ss=rd(b,o+20,'<I')[0];vals=[]
    for i in range(n):
        so=rd(b,o+28+4*i,'<I')[0]+o+ss;L=rd(b,so,'<H')[0];vals.append(b[so+2:so+2+2*L].decode('utf-16-le'))
    o+=gsz;pt,phs,psz,pid=rd(b,o,'<HHII');name=b[o+12:o+12+256].decode('utf-16-le').rstrip('\0');print('     arsc package: id=0x%x name=%s'%(pid,name));q=o+phs
    pool_sizes=[];
    for _ in range(2):s=rd(b,q+4,'<I')[0];q+=s
    while q<o+psz:
        t,h,s=rd(b,q,'<HHI')
        if t==0x0201:
            tid,_f,_r,ec,es=rd(b,q+8,'<BBHII');lang=b[q+8+12+8:q+8+12+10];off=rd(b,q+h,'<I')[0];e=q+es+off;key,=rd(b,e+4,'<I');vt,vd=rd(b,e+11,'<BI')
            print('     type %d entry(key %d) config lang=%r -> %s'%(tid,key,lang,vals[vd]))
        q+=s
if __name__=='__main__':sys.exit(0 if main(sys.argv[1]) else 1)
