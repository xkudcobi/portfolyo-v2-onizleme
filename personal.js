// The original animation modules initialize independently. Personal form is local-only.
const personalForm=document.querySelector('#personal-contact');
if(personalForm) personalForm.addEventListener('submit',event=>{
  event.preventDefault();
  if(!personalForm.reportValidity())return;
  const data=new FormData(personalForm);
  const subject=`Portfolyo iletişim: ${data.get('project_type')||'Yeni proje'}`;
  const body=`Ad soyad: ${data.get('name')}\nE-posta: ${data.get('email')}\nŞirket: ${data.get('company')||'-'}\n\n${data.get('message')}`;
  location.href=`mailto:kudretpolatcoskun@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.querySelector('#personal-form-status').textContent='E-posta uygulamasında açılması istendi. Mesaj henüz gönderilmedi. Uygulama açılmazsa yukarıdaki e-posta adresini kullanabilirsin.';
});
