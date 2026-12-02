"""Build the personal version from the preserved WACZ source; never edits v1."""
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urlsplit, unquote
import json, re, shutil, copy, html

ROOT=Path(__file__).resolve().parent
SOURCE=ROOT/'.reference/original'
DATA=json.loads((ROOT/'content.js').read_text(encoding='utf-8').removeprefix('window.PORTFOLIO = ').removesuffix(';'))
projects=DATA['projects'];profile=DATA['profile']
for folder in ['src','assets','vendor']:
    shutil.copytree(SOURCE/folder,ROOT/folder,dirs_exist_ok=True)
(ROOT/'assets/personal').mkdir(exist_ok=True)
shutil.copy2(ROOT.parent/'kudret portfolyo logo.jpg',ROOT/'assets/personal/mark.jpg')
shutil.copytree(ROOT.parent/'public/projeler',ROOT/'assets/personal/projeler',dirs_exist_ok=True)

def svg_text(text,color='#ee2c3d',background='none',size=95):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1001 592"><rect width="1001" height="592" fill="{background}"/><text x="500" y="315" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="{size}" letter-spacing="-4" fill="{color}">{html.escape(text)}</text></svg>'
colors=[('#d9e8c1','#243b2d'),('#382559','#c3bdec'),('#fff3d6','#ff6337'),('#fff','#253bd3'),('#242424','#ffe265')]
for i,p in enumerate(projects):
    fg,bg=colors[i%len(colors)]
    (ROOT/f'assets/personal/{p["slug"]}.svg').write_text(svg_text(p['title'],fg,bg,75 if len(p['title'])>12 else 100),encoding='utf-8')
    (ROOT/f'assets/personal/{p["slug"]}-logo.svg').write_text(svg_text(p['title'],'#fff'),encoding='utf-8')
for name,color in [('signature','#ee2c3d'),('signature-white','#fff')]:
    (ROOT/f'assets/personal/{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 180"><text x="12" y="128" fill="{color}" font-family="Georgia,serif" font-style="italic" font-size="105" letter-spacing="-7">Kudret Coşkun</text></svg>',encoding='utf-8')

def cover(p):return 'assets/personal/projeler/bizz/hero.png' if p['slug']=='bizz' else f'assets/personal/{p["slug"]}.svg'
def put(s,selector,value):
    el=s.select_one(selector)
    if el:el.clear();el.append(value)
def paragraphs(s,selector,values):
    el=s.select_one(selector)
    if el:
        el.clear()
        for text in values:
            p=s.new_tag('p');p.string=text;el.append(p)

WORDS={
 'Home':'Ana sayfa','Work':'Projeler','About':'Hakkımda','Contact':'İletişim','Articles':'Deneyler','Shop':'GitHub',
 'Art Direction':'Ürün geliştirme','Brand Identity':'Web tasarım','Campaign Design':'Yönetim panelleri','Graphic Design':'Otomasyon','Generative AI Production':'Yapay zekâ entegrasyonu',
 'Creative Consulting':'Teknik danışmanlık','Concept & Storytelling':'Fikir & ürün planlama','Storyboarding':'Arayüz tasarımı','Web Design':'Web geliştirme','Motion Design':'Etkileşim tasarımı','Videomaker':'Dijital araçlar',
 'Selected Work':'Seçilmiş projeler','Services':'Hizmetler',"Let's work together":'Birlikte üretelim','Write to me':'Bana yaz','For agencies':'Ajanslar için','For brands and businesses':'Markalar ve işletmeler için','For businesses':'İşletmeler için',
 'News':'Deneyler','Other articles':'Diğer projeler','All articles':'Tüm projeler','Read the case study':'Projeyi incele','View project':'Projeyi incele','All work':'Tüm projeler','Based in':'Konum','Contact:':'İletişim:',
 'Fabio Pinna':'Kudret Polat Coşkun','Effepinna':'Kudret Coşkun','effepinna':'kudret',
 'GRAB · DRAG · THROW ·':'TUT · SÜRÜKLE · BIRAK ·','AVAILABLE FOR FREELANCE COLLABORATIONS.':'YENİ FİKİRLER İÇİN BİRLİKTE ÜRETELİM.',
 'Gran Canaria - Gáldar':'Ankara, Türkiye','Italy - Milan':'Efendi Creative','Fabio Pinna · Gran Canaria / Milan':'Kudret Polat Coşkun · Ankara',
 'Agencies &':'Ajanslar &','brands':'markalar','Bio':'Hakkımda','Manifesto':'Yaklaşımım','What I do':'Ne yapıyorum',
 'Full name':'Ad soyad','Email':'E-posta','Company / studio':'Şirket / stüdyo','What is it about?':'Konusu nedir?','Select':'Seçin','Message':'Mesaj','Send message':'E-posta uygulamasında aç','Required fields':'Zorunlu alanlar','Social':'Bağlantılar',
 'Identity and campaign':'Web sitesi','Art Direction and Graphic Design':'Yönetim paneli','Images, video and motion':'Dijital ürün','AI and generative workflows':'Otomasyon ve yapay zekâ','Agency collaboration':'Ajans iş birliği','Other':'Diğer',
}

def page(name):
    s=BeautifulSoup((SOURCE/f'en/{name}').read_text(encoding='utf-8'),'html.parser')
    s.html['lang']='tr';s.find('base')['href']='/'
    for tag in list(s.select('script')):
        src=tag.get('src','');text=tag.string or ''
        if any(x in src for x in ['translation-','analytics-','language-routing','contact-page-tracked']) or 'EffepinnaTranslation' in text or tag.get('type')=='application/ld+json':tag.decompose()
    for tag in list(s.select('link')):
        if any(x in tag.get('rel',[]) for x in ['canonical','alternate','prefetch']) or tag.get('as')=='image':tag.decompose()
    for meta in list(s.select('meta[property^="og:"],meta[name^="twitter:"]')):meta.decompose()
    s.title.string='Kudret Polat Coşkun — '+{'index.html':'Portfolyo','about/index.html':'Hakkımda','work/index.html':'Projeler','contact/index.html':'İletişim'}.get(name,'Portfolyo')
    desc=s.select_one('meta[name=description]')
    if desc:desc['content']=profile['about']['statement']
    for el in s.find_all(True):
        for attr in ['src','href','poster','data-work-video','data-work-video-mobile','data-work-video-poster','data-original-media']:
            if attr not in el.attrs:continue
            u=el[attr]
            if any(v in u for v in ['cdn.jsdelivr.net','cdnjs.cloudflare.com']):el[attr]='vendor/'+urlsplit(u).path.rsplit('/',1)[-1];continue
            if u.startswith('mailto:'):el[attr]='mailto:'+profile['email'];continue
            if u.startswith(('https://www.instagram','https://www.linkedin','https://www.behance')):el[attr]=profile['github']['url'];continue
            if u.startswith(('https:','http:','data:','#')):continue
            while u.startswith('../'):u=u[3:]
            u=u.lstrip('/')
            if u.startswith('en/'):u=u[3:]
            if el.name.lower()=='textpath' and '#' in u:u='#'+u.split('#')[-1]
            if 'collaborazioni/' in u:u='index.html#collaborations-title'
            if 'shop/' in u and attr=='href':u=profile['github']['url']
            if 'blog/' in u and attr=='href':u='work/index.html'
            if 'favicon' in u or 'apple-touch-icon' in u:u='assets/personal/mark.jpg'
            el[attr]=u
        if el.get('srcset'):
            el['srcset']=re.sub(r'(^|,\s*)(?:\.\./|/)+',r'\1',el['srcset'])
        if el.get('alt'):
            el['alt']=el['alt'].replace('Fabio Pinna','Kudret Polat Coşkun').replace('Effepinna','Kudret Coşkun')
    for txt in list(s.find_all(string=True)):
        if txt.parent.name in ['script','style']:continue
        stripped=txt.strip()
        if stripped in WORDS:txt.replace_with(str(txt).replace(stripped,WORDS[stripped]))
        elif 'effe.pinnastudio@gmail.com' in str(txt):txt.replace_with(str(txt).replace('effe.pinnastudio@gmail.com',profile['email']))
    for el in s.select('.menu-languages'):
        el.clear();t=s.new_tag('span',lang='tr');t['aria-current']='true';t.string='TR';el.append(t)
    for el in s.select('.footer-social'):
        el.clear();a=s.new_tag('a',href=profile['github']['url'],target='_blank',rel='noopener noreferrer');a.string='GitHub';el.append(a)
    for el in s.select('img'):
        src=el.get('src','')
        if 'firma' in src or 'frimalogo' in src:el['src']='assets/personal/signature.svg'
        elif 'logo-bianco-fp' in src:el['src']='assets/personal/signature-white.svg'
        elif 'logo-rosso-fp' in src:el['src']='assets/personal/signature.svg'
        elif '/about/fabio-' in src:el['src']='assets/personal/mark.jpg';el.attrs.pop('srcset',None)
    for el in s.select('.footer-map'):el.decompose()
    for el in s.select('.footer-based-copy p'):
        if el.get_text(strip=True)=='Konum':continue
    link=s.new_tag('link',rel='stylesheet',href='personal.css');s.head.append(link)
    script=s.new_tag('script',src='personal.js',defer=True);s.body.append(script)
    return s

def news(s):
    block=s.select_one('.home-blog')
    if not block:return
    p=projects[4]
    put(block,'.home-blog__featured-copy h3',p['title']);put(block,'.home-blog__featured-copy p',p['summary'])
    for a in block.select('.home-blog__featured-media,.home-blog__featured-copy a'):a['href']=f'work/{p["slug"]}.html';a['aria-label']=p['title']
    img=block.select_one('.home-blog__featured-media img')
    if img:img['src']=cover(p);img.attrs.pop('srcset',None);img.attrs.pop('data-original-media',None);img['alt']=p['title']
    for a,p in zip(block.select('.home-blog__thumbnail'),projects[5:]+projects[:1]):
        a['href']=f'work/{p["slug"]}.html';a['aria-label']=p['title'];img=a.img
        if img:img['src']=cover(p);img.attrs.pop('srcset',None);img.attrs.pop('data-original-media',None);img['alt']=p['title']
    for a,p in zip(block.select('.home-blog__article'),projects[5:8]):
        a['href']=f'work/{p["slug"]}.html';spans=a.find_all('span');spans[0].string=p['title'];spans[1].string=p['kind']

s=page('index.html')
put(s,'h1','Kudret Polat Coşkun — Web, dijital ürünler ve otomasyon')
put(s,'.hero-roles span:last-child','Geliştirici & kurucu ortak')
put(s,'.manifesto-copy__intro','Web siteleri ve dijital ürünler geliştiriyorum.')
put(s,'.manifesto-copy__body','Fikirden tasarıma, tasarımdan çalışan ürüne: web siteleri, yönetim panelleri ve hayatı kolaylaştıran otomasyonlar kuruyorum.')
put(s,'.manifesto-copy__note','Efendi Creative’in kurucu ortağıyım. Ankara’dan, her yere.')
for row,p in zip(s.select('.work-row'),projects[:5]):
    put(row,'h3',p['title']);put(row,'.work-year',p['year']);put(row,'.work-role',p['kind'])
    a=row.select_one('.work-media-link');a['href']=f'work/{p["slug"]}.html';a['aria-label']=p['title']+' projesini incele'
    # Preserve the original media box/hover choreography. Personal videos can be added later.
    for v in a.select('video'):v.decompose()
    for img in a.select('img'):
        img['src']=f'assets/personal/{p["slug"]}-logo.svg' if 'work-hover-logo' in img.get('class',[]) else cover(p)
        img['alt']=p['title'];img.attrs.pop('srcset',None)
for el in s.select('[data-work-video-toggle]'):el.decompose()
put(s,'.services-copy','Fikirden yayına: işletmenin ihtiyacını anlayıp web siteleri, paneller ve dijital araçlar geliştiriyorum. Tasarımı ve yazılımı aynı hedef etrafında birleştiriyorum.')
put(s,'.collaborations-intro p','Aklında bir fikir, çözmek istediğin bir sorun veya geliştirmeyi düşündüğün bir ürün varsa oradan başlayabiliriz.')
put(s,'.collaboration-agencies p','Ajanslara web geliştirme, yönetim panelleri ve teknik uygulama süreçlerinde dışarıdan destek veriyorum.')
put(s,'.collaboration-brands p','İşletmelerin günlük işlerini sadeleştiren web siteleri, otomasyonlar ve yönetim araçları geliştiriyorum.')
news(s)
(ROOT/'index.html').write_text(str(s),encoding='utf-8')

s=page('work/index.html');archive=s.select_one('.project-archive');template=copy.deepcopy(s.select_one('.project-tile'));archive.clear()
for i,p in enumerate(projects):
    if i%2==0:pair=s.new_tag('div',attrs={'class':'project-pair'});archive.append(pair)
    card=copy.deepcopy(template)
    put(card,'h2',p['title']);put(card,'.project-label',p['kind']);put(card,'.project-description',p['summary'])
    for a in card.select('a'):a['href']=f'work/{p["slug"]}.html';a['aria-label']=p['title']
    for img in card.select('img'):img['src']=cover(p);img['alt']=p['title'];img.attrs.pop('srcset',None);img.attrs.pop('data-original-media',None)
    pair.append(card)
put(s,'.work-page-intro','Web siteleri, yönetim sistemleri ve dijital deneyler. Her projenin çıkış noktası, yaklaşımı ve teknik detayları.')
news(s)
for el in s.select('.work-outro-copy p'):
    el.string='Bir fikri birlikte geliştirmek veya projelerim hakkında konuşmak için bana yazabilirsin.'
for el in s.select('.work-outro-copy h2,.work-outro-copy h3'):el.string='Birlikte üretelim'
(ROOT/'work').mkdir(exist_ok=True);(ROOT/'work/index.html').write_text(str(s),encoding='utf-8')

s=page('about/index.html')
paragraphs(s,'.about-locations',['Ankara','Türkiye'])
job=s.select_one('.about-job')
if job:
    for el in job.select('p'):el.string='Geliştirici · Efendi Creative kurucu ortağı'
bio=s.select_one('.about-bio')
if bio:
    ps=bio.select('p')
    values=[profile['about']['statement']]+profile['about']['body']
    for i,p in enumerate(ps):
        if i<len(values):p.string=values[i]
        else:p.decompose()
for el in s.select('.about-profile-copy p,.about-description p'):el.string=profile['about']['statement']
manifesto=s.select_one('.about-manifesto-copy')
if manifesto:paragraphs(s,'.about-manifesto-copy',[profile['about']['statement']]+profile['about']['body'])
# Replace all remaining reference biography paragraphs with known personal material.
for el in s.select('main p'):
    text=el.get_text(' ',strip=True)
    if any(x in text for x in ['I work','I can','My training','Graphic Design','Milan','Gran Canaria','Art Director','My professional','Today I','These two','Alongside']):el.string=profile['about']['statement']
(ROOT/'about').mkdir(exist_ok=True);(ROOT/'about/index.html').write_text(str(s),encoding='utf-8')

s=page('contact/index.html')
put(s,'.contact-overview h2','Ankara’da ve uzaktan birlikte çalışabiliriz.')
overview=s.select_one('.contact-overview')
if overview:
    for p,text in zip(overview.select('p'),['Efendi Creative’in kurucu ortağıyım. İşletmeler ve ekipler için web siteleri, paneller ve dijital ürünler geliştiriyorum.','Projenin ihtiyacını, hedefini ve zamanlamasını konuşarak başlayabiliriz.']):p.string=text
for p in s.select('.contact-location'):p.string='Ankara, Türkiye'
form=s.select_one('form')
if form:
    for key in list(form.attrs):
        if key.startswith('data-contact') or key in ['novalidate','method']:del form[key]
    form['id']='personal-contact';form['action']='mailto:'+profile['email']
    for el in form.select('.contact-form-legal'):el.decompose()
    status=form.select_one('[data-form-status]')
    if status:status['id']='personal-form-status'
for p in s.select('main p'):
    t=p.get_text(' ',strip=True)
    if 'Your message' in t:p.string='Form, mesajını e-posta uygulamanda taslak olarak açar. Göndermeden önce gözden geçirebilirsin.'
    elif 'Tell me about' in t:p.string='Aklındaki işi, hedeflerini ve zamanlamayı kısaca anlatman yeterli.'
    elif 'Art Director' in t:p.string='Geliştirici & kurucu ortak'
for a in s.select('main a'):
    if a.get('href')==profile['github']['url']:a.string='GitHub'
(ROOT/'contact').mkdir(exist_ok=True);(ROOT/'contact/index.html').write_text(str(s),encoding='utf-8')

# The archive has no project-detail captures: use its existing work-detail classes.
for p in projects:
    s=page('work/index.html')
    for el in s.select('.work-page-header,.project-archive,.home-blog,.work-outro-copy'):el.decompose()
    s.body['class']=['editorial-2026','work-page','site-unified']
    main=s.select_one('main')
    if not main:main=s.new_tag('main');s.body.insert(2,main)
    main.clear();main['class']='personal-project'
    section=s.new_tag('section',attrs={'class':'work-detail-intro'})
    section.append(BeautifulSoup(f'<a href="work/index.html">← Tüm projeler</a><p>{html.escape(p["kind"])} · {html.escape(p["year"])}</p><h1>{html.escape(p["title"])}</h1><p>{html.escape(p["lede"])}</p><p class="personal-stack">{html.escape(" / ".join(p["stack"]))}</p>','html.parser'))
    for link in p['links']:
        a=s.new_tag('a',href=link['href'],target='_blank',rel='noopener noreferrer');a['class']='editorial-link';a.string=link['label']+' ↗';section.append(a)
    main.append(section)
    img=s.new_tag('img',src=cover(p),alt=p['title']);img['class']='work-detail-media';main.append(img)
    for part in p['sections']:
        section=s.new_tag('section',attrs={'class':'personal-project-section'});h=s.new_tag('h2');h.string=part['heading'];section.append(h)
        for text in part['body']:el=s.new_tag('p');el.string=text;section.append(el)
        main.append(section)
    s.title.string=p['title']+' — Kudret Polat Coşkun'
    (ROOT/f'work/{p["slug"]}.html').write_text(str(s),encoding='utf-8')

# Content adjustments only: retain original layout, physics and transition engines.
for f in (ROOT/'src').glob('*.js'):
    text=f.read_text(encoding='utf-8')
    text=text.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','/vendor/three.min.js')
    if f.name=='main.js':text=text.replace('const text="effepinna";','const text="kudret";')
    if f.name=='site-experience.js':
        marker=text.find("  ribbon.innerHTML =")
        if marker!=-1:
            start=text.rfind('(() => {',0,marker)
            if start!=-1:text=text[:start]+'// Reference author award ribbon omitted from personal portfolio.\n'
    if f.name=='language-switcher.js':
        text=text.replace('  initLanguageRouting();','')
        text=text.replace("new URL('../shop/index.html',import.meta.url).href",json.dumps(profile['github']['url']))
        text=text.replace('Shop effepinna','GitHub projeleri')
    f.write_text(text,encoding='utf-8')
print('Built home, work archive, about, contact and',len(projects),'project details from archived source.')
