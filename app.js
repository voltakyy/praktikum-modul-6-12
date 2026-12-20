const $=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>[...p.querySelectorAll(s)]
const dialog=$('dialog')
const num=m=>String(m).padStart(2,'0')
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem('pp-'+k))??fallback}catch{return fallback}}
const write=(k,v)=>{try{localStorage.setItem('pp-'+k,JSON.stringify(v));return true}catch{return false}}
const library=all('dialog details').map(el=>({
 n:el.id.slice(3), title:$('summary',el).textContent.trim().slice(2).trim()
}))
const units=all('article').map(el=>{
 const id=el.id,n=id.slice(1).split('-')[0],mod=library.find(m=>m.n===n)
 const label=$('dialog a[href="#'+id+'"]').textContent.replace(/^\d+\. /,'')
 const type=el.classList.contains('reading')?'Materi':label
 const title=type==='Evaluasi'?mod.title:$('h1',el).textContent
 const content=all('.title p,.step-content p,.step-content h2,.points,.task>p, .cap b,pre,article>h2,article>ol,article>p',el).map(a=>a.textContent.trim()).join(' ')
 return {el,id,n,mod,label,type,title,query:('modul '+num(n)+' modul '+n+' '+mod.title+' '+label+' '+type+' '+title+' '+content).toLowerCase().replace(/\s+/g,' ')}
})
const simulations=units.flatMap(u=>all('.lab',u.el).map(lab=>{
 lab.tabIndex=-1
 return {...u,lab,id:u.id+'/'+lab.dataset.key,label:'Simulasi',title:$('.cap b',lab).textContent+(lab.dataset.key==='while'?' · Penelusuran while':'')}
}))
const icon=k=>'<svg class="ic i-'+k+'" aria-hidden="true"><use href="#i-'+k+'"/></svg>'
const saved=new Set([].concat(read('saved',[])).filter(n=>library.some(m=>m.n===n)))
function results(list){
 return list.map(u=>'<a href="#'+u.id+'"><span><small>Modul '+num(u.n)+' · '+u.label+'</small><strong>'+u.title+'</strong></span><span class="go-pill">Buka</span></a>').join('')
}
function indexOfModules(where,mods){
 where.innerHTML=mods.map(m=>'<section class="catalog c'+m.n+'"><div class="cathead"><div class="art"><img alt="" width="600" height="340" src="'+$('.c'+m.n+' .art img').src+'"></div><div><small>Modul '+num(m.n)+'</small><h2>'+m.title+'</h2></div><button class="save" data-save="'+m.n+'">'+icon('save')+'</button></div><div class="results">'+results(units.filter(u=>u.n===m.n))+'</div></section>').join('')||'<div class="blank">'+icon('save')+'<h2>Belum ada modul tersimpan</h2><p>Gunakan ikon penanda pada kartu modul untuk menyimpannya di perangkat ini.</p><a href="#modul">Pilih modul</a></div>'
}
indexOfModules($('#listing'),library)
function syncSaves(){
 indexOfModules($('#saved'),library.filter(m=>saved.has(m.n)))
 all('[data-save]').forEach(b=>{
  const on=saved.has(b.dataset.save)
  b.setAttribute('aria-pressed',String(on))
  b.title=(on?'Hapus dari simpanan · ':'Simpan ')+'Modul '+num(b.dataset.save)
  b.setAttribute('aria-label',b.title)
 })
}
syncSaves()
let timer
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-save]')
 if(!b)return
 const n=b.dataset.save,wasSaved=saved.has(n),inside=b.closest('#saved')
 wasSaved?saved.delete(n):saved.add(n)
 const stored=write('saved',[...saved])
 syncSaves()
 if(inside)$('#saved button,#saved a')?.focus()
 const note=$('.notice')
 note.hidden=false
 note.textContent='Modul '+num(n)+(wasSaved?' dihapus dari simpanan.':stored?' disimpan.':' disimpan sementara di tab ini.')
 clearTimeout(timer);timer=setTimeout(()=>note.hidden=true,2400)
})
let recent=read('recent','')
function resume(){
 const u=units.find(o=>o.id===recent)
 if(!u)return
 $('.tagline span').textContent='Terakhir dibuka · Modul '+num(u.n)
 $('.banner h1').textContent=u.type==='Materi'?u.label:u.type+' '+num(u.n)
 $('.banner p').textContent=u.type==='Evaluasi'?u.mod.title:u.title
 $('#start').href='#'+u.id
 $('#start span').textContent='Lanjut belajar'
}
const rail=$('.rail'), [back,next]=all('.arrows button')
function arrows(){
 if(!rail||!back||!next)return
 back.disabled=rail.scrollLeft<2
 next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2
}
if(rail){
 rail.addEventListener('scroll',arrows,{passive:true})
 new ResizeObserver(arrows).observe(rail)
 for(const b of [back,next])if(b)b.onclick=()=>rail.scrollBy({left:((rail.children[1]?.offsetLeft||0)-(rail.children[0]?.offsetLeft||0)||300)*(b===next?1:-1),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
function search(){
 const q=$('#q').value.toLowerCase().trim().replace(/\s+/g,' '),kind=$('#kind').value
 const hit=units.filter(u=>(!kind||u.type===kind)&&u.query.includes(q))
 $('#sampler').hidden=!!(q||kind)
 $('#suggest').hidden=!$('#sampler').hidden
 $('.filter').classList.toggle('filtered',!!kind)
 $('#suggest h2').textContent=hit.length+' hasil'+(kind?' · '+kind:'')
 $('#suggest .results').innerHTML=results(hit)||'<p>Materi belum ditemukan. Coba kata lain atau atur ulang filter.</p>'
}
$('#q').oninput=$('#kind').onchange=search
$('#reset').onclick=()=>{$('#q').value=$('#kind').value='';search();$('#q').focus()}
// Halaman latihan mengelompokkan kegiatan menurut jenisnya.
const descriptions={
 type:'Bedakan penulisan bilangan dan teks, lalu periksa tipe nilainya.',
 slice:'Pilih batas indeks dan amati bagian string yang diambil.',
 collection:'Bandingkan hasil penggantian elemen pada tuple dan list.',
 dict:'Pilih kunci dan amati nilai yang dikembalikan dictionary.',
 op:'Pilih operasi hitung dan periksa hasilnya untuk dua bilangan.',
 for:'Ikuti nilai variabel dan hasil perhitungan pada setiap putaran.',
 while:'Amati perubahan nilai j dan tentukan kapan pengulangan berhenti.',
 branch:'Uji sisa pembagian dan ikuti jalur kondisi yang dijalankan.',
 pass:'Coba beberapa urutan jawaban dan periksa kapan program berhenti.',
 params:'Cocokkan argumen yang diberikan dengan nilai tiap parameter.',
 scope:'Bandingkan nilai total di dalam dan di luar fungsi.',
 write:'Ikuti perubahan isi berkas saat setiap baris program dijalankan.',
 mode:'Bandingkan mode penulisan yang mengganti atau menambah isi berkas.',
 shelf:'Ambil kembali data yang disimpan di shelve menggunakan kunci.',
 net:'Cocokkan pesan klien dengan balasan dari server.',
 'm6-5':'Olah data pribadi, bentuk nama pengguna, dan periksa hasil operasi.',
 'm7-4':'Gabungkan pengulangan dengan percabangan untuk memeriksa masukan.',
 'm8-4':'Susun menu dengan fungsi dan uji konversi suhu.',
 'm9-3':'Baca dan ubah data dalam berkas teks, lalu simpan dengan shelve.',
 'm10-3':'Susun pertukaran pesan antara server dan klien.',
 'm6-6':'Jelaskan perubahan tuple dan list, lalu hitung hasil operasi pembagian.',
 'm7-5':'Jelaskan kapan pengulangan berhenti dan uji batas percobaan.',
 'm8-5':'Telusuri cakupan variabel dan uji fungsi konversi suhu.',
 'm9-4':'Bandingkan mode berkas dan tulis data dalam tiga baris.',
 'm10-4':'Telusuri komunikasi klien dan server hingga koneksi ditutup.',
 'm11-2':'Simulator kalkulator Tkinter 4 operasi (+, -, x, :) lengkap dengan komentar.',
 'm11-3':'Simulator GUI luas permukaan Balok (digit akhir NIM 9).',
 'm12-2':'Compiler Python CGI index.py dengan live HTML viewer di port 8456.',
 'm12-3':'Compiler Python CGI prisma.py (calculate_area) dengan live HTML viewer.'
}
const activities={simulasi:simulations,praktikum:units.filter(u=>u.type==='Praktikum'),evaluasi:units.filter(u=>u.type==='Evaluasi')}
$('#latihan h1').textContent='Pusat latihan'
$('#latihan h1').insertAdjacentHTML('afterend','<p>Pilih kegiatan dari Modul 06–12 untuk melatih keterampilan Python, GUI Tkinter, dan Web CGI.</p><div class="counts">'+Object.entries(activities).map(([name,list])=>'<div><strong>'+list.length+'</strong>'+name+'</div>').join('')+'</div>')
function schedule(kind){
 $('#activity').innerHTML=activities[kind].map(u=>'<a href="#'+u.id+'"><span><strong>'+u.title+'</strong><small>Modul '+num(u.n)+' · '+(u.lab?units.find(o=>o.el===u.el).label:u.type)+'</small></span><span>'+descriptions[u.lab?.dataset.key||u.id]+'</span><span class="go-pill">Buka</span></a>').join('')
}
// Daftar unit dan penunjuk lokasi dibangun dari buku yang sama.
$('main').insertAdjacentHTML('beforebegin','<nav class="chapters" aria-label="Unit belajar" hidden></nav>')
$('main').insertAdjacentHTML('afterend','<nav class="outline" aria-label="Bagian bacaan" hidden></nav>')
const chapters=$('.chapters'),outline=$('.outline')
// Gunakan ilustrasi yang sama dengan kartu modul di beranda, termasuk saat luring.
const artOf=n=>$('.rail .c'+n+' img').getAttribute('src')
function moduleMenu(u){
 return '<a class="toc-top" href="#modul">'+icon('layers')+'Modul belajar</a>'+
 library.map(m=>{
  const rows=units.filter(o=>o.n===m.n).map(o=>
    '<a href="#'+o.id+'" '+(o===u?'aria-current="page"':'')+'>'+o.label+'</a>'
  ).join('')
  return '<details class="c'+m.n+'" '+(m.n===u.n?'open':'')+'><summary>'+
    '<span class="thumb"><img alt="" src="'+artOf(m.n)+'"></span>'+
    '<span><small>Modul '+num(m.n)+'</small>'+m.title+'</span>'+
    '</summary><div class="chapter-list">'+rows+'</div></details>'
 }).join('')
}
function moduleActions(u){
 const links=[...simulations.filter(s=>s.el===u.el),...units.filter(o=>o.n===u.n&&o.type!=='Materi')]
 const items=links.map(link=>{
  const kind=link.lab?'Simulasi':link.type
  const label=link.lab&&links.length>3?'Simulasi '+(links.indexOf(link)+1):kind
  const glyph=({Simulasi:'play',Praktikum:'terminal',Evaluasi:'quiz'})[kind]
  return '<a class="jump-'+glyph+'" href="#'+link.id+'"><span class="tile">'+icon(glyph)+'</span><span>'+label+'</span></a>'
 })
 return '<section class="shortcuts"><h2>Akses cepat</h2>'+items.join('')+'</section>'
}
function prepareTitle(u){
 const title=$('.title',u.el)
 const menu=$('.crumb button',u.el)
 menu.innerHTML=icon('book')+'<span>Modul '+num(u.n)+' · '+u.label+' · Pilih unit</span>'
 menu.setAttribute('aria-haspopup','dialog')
 menu.title='Buka daftar unit '+u.mod.title
 $('.eyebrow',title).replaceWith(menu)
 $('.crumb',u.el).remove()
 title.insertAdjacentHTML('beforeend','<img class="unit-graphic" alt="" width="600" height="340" src="'+artOf(u.n)+'">')
 for(const meta of all('.step-meta',u.el)){
  const name=meta.lastChild.textContent.trim()
  const glyph=({'Coba sendiri':'play','Telusuri':'play','Baca kode':'terminal','Hitung':'terminal','Terapkan':'write','Gabungkan':'layers','Bandingkan':'layers'})[name]||'book'
  meta.classList.add('kind-'+glyph)
  $('span',meta).insertAdjacentHTML('afterend',icon(glyph))
 }
}
function docs(u){
 const reading=u?.type==='Materi'
 chapters.hidden=outline.hidden=!reading
 $('.shell').classList.toggle('docpage',reading)
 if(!reading)return
 if(!$('.mini',u.el)){
  prepareTitle(u)
  const toc=all('.step-content h2',u.el).map((title,i)=>
   '<a href="#'+u.id+'/bagian-'+(i+1)+'"><span aria-hidden="true">'+num(i+1)+'</span>'+title.textContent+'</a>'
  ).join('')
  $('.title',u.el).insertAdjacentHTML('afterend','<details class="mini"><summary>'+icon('list')+'Di halaman ini</summary><div class="parts">'+toc+'</div></details>')
 }
 $('.mini',u.el).open=false
 if(chapters.dataset.unit===u.id)return
 chapters.dataset.unit=u.id
 chapters.innerHTML=moduleMenu(u)
 chapters.scrollTop=0
 const here=$('[aria-current]',chapters)
 if(here.getBoundingClientRect().bottom>chapters.getBoundingClientRect().bottom)chapters.scrollTop=here.offsetTop-90
 outline.innerHTML='<section><h2>'+icon('list')+'Di halaman ini</h2>'+$('.parts',u.el).outerHTML+'</section>'+moduleActions(u)
 outline.scrollTop=0
}
function show(){
 const [id,part,extra]=location.hash.slice(1).split('/')
 const main=$('main'),page=all('main > section,main > article').find(a=>a.id===id)||$('#isi')
 for(const s of main.children)s.hidden=s!==page
 const u=units.find(o=>o.id===id)
 docs(u)
 const tab=u?(u.type==='Materi'?'modul':'latihan'):page.id
 all('.tabs a,dialog a').forEach(a=>{
   a.removeAttribute('aria-current')
   if(a.hash==='#'+(a.closest('dialog')?page.id:tab)){a.setAttribute('aria-current','page');a.closest('details')?.setAttribute('open','')}
 })
 if(u){recent=u.id;write('recent',recent)}
 if(page.id==='isi'){resume();arrows()}
 if(page.id==='latihan'){
  const kind=['praktikum','evaluasi'].includes(part)?part:'simulasi'
  all('.labtabs a').forEach(a=>{
   if(a.hash==='#latihan/'+kind)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
  })
  schedule(kind)
 }
 document.title=page.id==='isi'?'Praktikum Python · Modul 06–12':page.id==='h1'?'Siap H-1 Live Coding · Praktikum Python':page.id==='python'?'Lab Python · Praktikum Python':($('h1',page)?.textContent||'Praktikum Python')+' · Praktikum Python'
 const target=simulations.find(o=>o.id===id+'/'+part)?.lab || (part?.startsWith('bagian-')&&all('.lesson-step',page)[Number(part.slice(7))-1])
 if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
 else{main.focus({preventScroll:true});window.scrollTo?.({top:0,behavior:'instant'})}
 window.dispatchEvent(new CustomEvent('pp:route',{detail:{id,part,extra}}))
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a')
 if(link?.classList.contains('skip-link')){e.preventDefault();$('main').focus({preventScroll:true});$('main').scrollIntoView();return}
 if(link&&dialog.open)dialog.close()
 if(link&&link.hash&&link.hash===location.hash){e.preventDefault();show()}
 if(e.target.closest('[data-menu]')){
   const mod=e.target.closest('[data-menu]').dataset.menu
   for(let s of all('details',dialog))s.open=mod?s.id==='nav'+mod:!!$('[aria-current]',s)
   dialog.showModal();dialog.scrollTop=0
 }
 if(e.target.closest('#close')||e.target===dialog)dialog.close()
})
window.addEventListener('hashchange',show)
show()
for(const t of all('.task')){
 const input=$('textarea',t), button=$('button',t), res=$('.response',t)
 res.id='jawaban-'+(all('.task').indexOf(t)+1)
 button.setAttribute('aria-controls',res.id)
 new MutationObserver(()=>button.setAttribute('aria-expanded',String(!!$('h3',res)))).observe(res,{childList:true})
 button.setAttribute('aria-expanded','false')
 button.onclick=()=>{
   if(!input.value.trim()){res.textContent='Tulis jawabanmu dahulu sebelum melihat pembahasan.';input.focus();return}
   if($('h3',res)){res.replaceChildren();button.textContent='Buka pembahasan';return}
   res.replaceChildren($('template',t).content.cloneNode(true))
   button.textContent='Tutup pembahasan'
 }
 input.oninput=()=>{if(!input.value.trim()||!$('h3',res)){res.replaceChildren();button.textContent='Buka pembahasan'}}
}
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const chip=(x,on=false)=>'<span class="chip'+(on?' hit':'')+'">'+safe(x)+'</span>'
const flow=(...xs)=>'<div class="flow">'+xs.map(x=>chip(x)).join('<span class="flow-sep" aria-hidden="true">lalu</span>')+'</div>'
const scopes=(a,b,x,y)=>'<div class="scopes"><div class="scope"><b>'+a+'</b>'+x+'</div><div class="scope"><b>'+b+'</b>'+y+'</div></div>'
const first='Data ini tersimpan dalam file. ',second='Kalimat ini juga tersimpan dalam file.'
const sheet=(text,tag)=>'<div class="sheet"><b>write.txt</b> · '+tag+'<samp>'+safe(text)+'</samp></div>'
for(const root of all('.lab')){
 const key=root.dataset.key,stage=$('.stage',root),status=$('.status',root),buttons=all('button',root),label=buttons.map(b=>b.textContent)
 const set=(markup,text)=>{if(stage)stage.innerHTML=markup;if(text!==undefined)status.textContent=text}
 let t=0,done=false
 const lines=all('pre .ln',root.closest('article'))
 const mark=(...nums)=>lines.forEach((el,n)=>el.classList.toggle('active',nums.includes(n+1)))
 function step(i){
  if(i>=0&&!['scope','pass','write','while','for','collection'].includes(key))buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const s=label[i]
  switch(key){
   case 'type':
    if(i>=0)set('',["7 adalah bilangan bulat. Perhatikan tanda kutip pada pilihan lain.","7.0 memakai titik desimal sehingga bertipe float. Pilih bentuk dengan tanda kutip.","Tepat. Tanda kutip membuat '7' menjadi string meskipun karakternya berupa angka."][i]);break
   case 'op':
    if(i>=0)set('',["7 / 3 menghasilkan sekitar 2,33. Cari operator yang mengambil sisa pembagian.","7 // 3 menghasilkan 2. Dari 7 masih tersisa 1 setelah dua kelompok berisi 3.","Tepat. 7 % 3 menghasilkan 1 karena 7 = 2 × 3 + 1."][i]);break
   case 'slice':{
    const str='Saya biasanya dipanggil Hiroko.',tests=[j=>j>=4&&j<19,j=>j>=21,j=>j<3,j=>j<4||j>=10],hit=j=>i>=0&&tests[i](j)
    mark(i<0?6:i+7)
    const result=[...str].filter((c,j)=>hit(j)).join('')
    set('<div class="cells">'+[...str].map((c,j)=>'<span class="cell '+(hit(j)?'sel':'')+'">'+j+'<b>'+(c===' '?'␣':c)+'</b></span>').join('')+'</div>',i<0?undefined:s+" menghasilkan “"+result+"”. "+['Indeks 4 sampai 18 diambil. Karakter pertama adalah spasi.','Mulai pada indeks 21 sampai karakter terakhir.','Indeks 0, 1, dan 2 diambil. Indeks 3 menjadi batas.','Indeks 0–3 digabung dengan indeks 10 hingga akhir.'][i]);break}
   case 'collection':
    set(scopes('Tuple · B[1]', 'List · N[1]',chip("'yes'"),chip(i===0?"'no'":"'yes'",i===0)),i===0?'B[1] tetap bernilai yes karena penggantian memicu TypeError. N[1] berubah menjadi no. Kedua contoh dijalankan terpisah.':'Prediksi hasil jika elemen yes diganti menjadi no pada kedua koleksi.');break
   case 'dict':{
    const value='Sun Mon Tue Wed Thu Fri'.split(' ')[i]
    set(flow('H['+(s||'?')+']',value||'?'),i<0?undefined:'Kunci '+s+' menunjuk ke '+value+'. Python mencari pasangan dengan kunci ini.');break}
   case 'for':{
    t=i===0?(t+1)%4:0
    const xs=[3,7,11],x=xs[t-1],y=x**2-2*x+1
    set('<table><tr><th>x</th><th>x² − 2x + 1</th><th>Keluaran</th></tr>'+xs.map((v,j)=>'<tr><td>'+v+'</td><td>'+(j<t?v+'² − '+2*v+' + 1':'…')+'</td><td>'+(j<t?v+' '+(v**2-2*v+1):'…')+'</td></tr>').join('')+'</table>',t?'Untuk x = '+x+', y = '+y+'. '+(t===3?'Ketiga elemen sudah dipakai. Pengulangan selesai.':'Baris ini dicetak sebelum beralih ke nilai berikutnya.'):'Perkirakan y untuk x = 3, kemudian buka hasilnya.')
    buttons[0].textContent=t===3?'Mulai lagi':label[0];break}
   case 'while':{
    t=i===0?(t+1)%9:i===1?Math.max(0,t-1):0
    const a=Array.from({length:8},(_,j)=>2**j),n=Math.min(7,t),v=a[n],prev=a[n-1]
    all('.ln',root).forEach((l,j)=>l.classList.toggle('active',j===(t===8?1:t?3:0)))
    set('<b>Jejak nilai j</b><div class="trace">'+a.map((x,k)=>'<span class="'+(k===n?'now':k<n?'past':'')+'">'+(k<=n?x:'')+'</span>').join('')+'</div><b>Keluaran layar</b><samp>'+(a.slice(0,n).join(' ')||'Belum ada keluaran')+'</samp>',
    !t?'Baris 1 · Nilai awal j adalah 1. Menurutmu, angka pertama yang tercetak 1 atau 2?':t===8?'Perulangan berhenti. Kondisi 128 < 100 bernilai False, jadi print dilewati. Nilai terakhir yang dicetak tetap 64.':'Putaran '+t+' · Baris 2 memeriksa '+prev+' < 100. Baris 3 mencetak '+prev+', lalu baris 4 menggandakan j menjadi '+v+'.'+(t===7?' Apakah 128 ikut tercetak?':''))
    buttons[0].textContent=t===8?'Ulangi dari awal':t===7?'Periksa kondisi akhir':t?'Putaran berikutnya':label[0]
    buttons[1].disabled=t===0;break}
   case 'branch':{
    let n=Number(s),r=n%2
    mark([3,5,7][i])
    const state=k=>i<0?'':i===k?'picked':'muted'
    const diamond=(y,n)=>'<g transform="translate(0 '+y+')"><path d="M105 4 205 47 105 90 5 47Z"/><text x="105" y="53">x % 2 == '+n+'</text></g>'
    const exit=(k,y,text)=>'<g class="'+state(k)+'"><path class="route" d="M205 '+y+'h80"/><text x="244" y="'+(y-9)+'">True</text><rect x="286" y="'+(y-19)+'" rx="6" width="85" height="38"/><text x="328" y="'+(y+6)+'">'+text+'</text></g>'
    const down=(k,y)=>'<g class="'+(i<0?'':i<k?'muted':'picked')+'"><path class="route" d="M105 '+y+'v37"/><text x="146" y="'+(y+22)+'">False</text></g>'
    set('<svg class="tree" viewBox="0 0 378 303" role="img" aria-label="Jika sisa nol pilih if. Jika sisa satu pilih elif. Selain itu pilih else.">'+diamond(0,0)+exit(0,47,'if')+down(1,90)+diamond(123,1)+exit(1,170,'elif')+down(2,213)+'<g class="'+state(2)+'"><rect x="62" y="252" width="86" height="40" rx="6"/><text x="105" y="278">else</text></g></svg>', i<0?undefined:['Sisa 0 memenuhi if. Keluaran “Anda memasukkan angka genap”.','Sisa 1 melewati if dan memenuhi elif. Keluaran “Anda memasukkan angka ganjil”.','Sisa 0.5 tidak memenuhi dua kondisi sebelumnya. Keluaran “Anda tidak memasukkan bilangan bulat.”'][i]);break}
   case 'pass':
    if(i===2){t=0;done=false}else if(i>=0){t++;done=i===1||t===3}
    buttons[0].disabled=buttons[1].disabled=done
    set('<div class="trio">'+[1,2,3].map(j=>chip(j+(j<=t?j===t&&i===1?' · benar':' · salah':''),j===t)).join('')+'</div>',!t?'Pilih hasil percobaan pertama. Amati kapan program berhenti.':i===1?'Anda telah berhasil masuk. Program berhenti tanpa meminta masukan lagi.':done?'Anda telah mencoba 3 kali. Akses Anda ditolak.':'Maaf, Anda memasukkan kata sandi yang salah. Tersisa '+(3-t)+' kesempatan.');break
   case 'params':{
    mark(...(i<0?[]:[10,12,13]))
    if(i<0){set(flow('alas','tinggi','luas'));break}
    const [a,b]=[[2,4],[6,4],[3,5]][i],L=0.5*a*b
    set(flow('alas = '+a,'tinggi = '+b,'L = '+L.toFixed(1)),['Urutan argumen mengisi alas dan tinggi.','Nama argumen menentukan parameter tujuan.','Tinggi tidak diberikan sehingga nilai bawaan 5 dipakai.'][i]+' Hasilnya ('+a+', '+b+', '+L.toFixed(1)+').');break}
   case 'scope':
    t=i===0?(t+1)%3:i===1?Math.max(0,t-1):0
    mark(...[[1],[3,4,5],[8]][t])
    set(scopes('Program utama','Di dalam add',chip('total = 0',t!==1),t===1?chip('total = 30',true):'Tidak aktif'),['Baris 1 · Variabel global total bernilai 0. Apa yang berubah ketika add(10, 20) dipanggil?', 'Baris 3–5 · Nilai 10 dan 20 dijumlahkan. Fungsi mencetak “Di dalam fungsi, total = 30” dan mengembalikan 30.', 'Baris 8 · Program mencetak “Di luar fungsi, total = 0”. Pada baris 7, hasil add(10, 20) tidak disimpan ke total global.'][t])
    buttons[0].textContent=[label[0],'Kembali ke program utama (return)','Ulangi dari awal'][t];buttons[1].disabled=!t;break
   case 'write':
    t=i===0?(t+1)%5:i===1?Math.max(0,t-1):0
    mark(t)
    set(sheet((t>=2?first:'')+(t>=3?second:''),['Belum dibuka','Terbuka','Terbuka','Terbuka','Ditutup'][t]),['Jalankan satu baris setiap kali. Perhatikan kapan teks muncul di lembar berkas.','Baris 1 · open membuka write.txt dengan mode w. Berkas siap diisi.','Baris 2 · write menyimpan kalimat pertama, termasuk satu spasi di akhir.','Baris 3 · write melanjutkan kalimat pada baris yang sama. Spasi di akhir kalimat pertama memisahkan keduanya.','Baris 4 · close menutup berkas. Isinya tetap tersimpan.'][t])
    buttons[0].textContent=t===4?'Ulangi dari awal':'Jalankan baris '+(t+1);buttons[1].disabled=!t;break
   case 'mode':
    mark()
    set(sheet(i===0?second:i===1?first+second:first,i<0?'Sebelum':'Sesudah'),i<0?undefined:i===0?'Saat dibuka dengan w, isi awal dihapus. Hanya kalimat kedua yang tertulis.':'Mode a mempertahankan kalimat pertama. Kalimat kedua ditulis di ujungnya.');break
   case 'shelf':
    mark([9,10,11][i])
    set(sheet(["['sepatu', 'tas', 'dompet']","[500000, 250000, 150000]","('Buccheri', 'Gucci', 'Cibaduyut')"][i]||'Pilih kunci',i>=0?'F["'+s+'"]':'Rak').replace('write.txt','lemari.data'),i<0?undefined:'Kunci '+s+' langsung mengambil '+(i===2?'tuple.':'list.')+' Urutan pembacaan bebas.');break
   case 'net':
    done=i===6||i===7
    buttons.forEach((b,j)=>b.disabled=done&&j<8)
    set('<div class="lanes"><b>Server</b><b>Klien</b>'+(i<0||i===8?'<div>Menunggu</div><div>Terhubung</div>':'<div class="msg left">'+s+'</div>'+(done?'<div>Ditutup</div><div>Ditutup</div>':'<div class="msg">'+(i===5?'Pertanyaan Anda tidak relevan.':'[nilai '+s+']')+'</div>'))+'</div>',done?'Pesan '+s+' menghentikan proses. Mulai ulang untuk mencoba lagi.':i===5?'Kunci tidak ditemukan. Server mengirim jawaban untuk pertanyaan yang tidak relevan.':i===8?'Terhubung kembali. Pilih pesan untuk dikirim.':i<0?undefined:'Kunci '+s+' ditemukan. Server mengirim nilai yang sesuai kepada klien.');break
  }
 }
 if(['type','op','slice','branch','params','dict','mode','shelf'].includes(key))buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
 step(-1)
 buttons.forEach((b,i)=>b.onclick=()=>step(i))
}

// Posisi baca hanya mengikuti layar dan tidak menyatakan penguasaan materi.
function markReadingPosition(){
 const list=$('article.reading:not([hidden]) .lesson-path')
 if(!list)return
 const steps=all('.lesson-step',list)
 const limit=Math.min(innerHeight*.34,320)
 const bounds=steps.map(step=>step.getBoundingClientRect())
 const end=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2
 let current=0
 for(let i=0;i<steps.length;i++){
   if(bounds[i].top<=limit||end)current=i
 }
 all('.outline .parts a').forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
 steps.forEach((step,i)=>{
   step.classList.toggle('current',i===current)
   step.classList.toggle('passed',i<=current)
   const value=end?100:Math.min(100,Math.max(0,(limit-bounds[i].top-12)/bounds[i].height*100))
   step.style.setProperty('--read',value+'%')
 })
}
let frame=0
function queueReadingPosition(){
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;markReadingPosition()})
}
for(const event of ['scroll','resize','hashchange'])window.addEventListener(event,queueReadingPosition,{passive:true})
new ResizeObserver(queueReadingPosition).observe($('main'))
queueReadingPosition()
