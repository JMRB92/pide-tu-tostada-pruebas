// Exportación local de carteles A4 y rutas de cada centro.
export function managementURL(base,id){const u=new URL(base);u.search='';u.hash='';u.searchParams.set('centro',id);return u.href}
export function selectedCenter(loc){return new URLSearchParams(loc.search).get('centro')||new URLSearchParams(loc.hash.slice(1)).get('centro')}
export function studentURL(base,id){const u=new URL('../alumnado/',base);u.hash=new URLSearchParams({centro:id}).toString();return u.href}
export function qrPDF(canvas,name,url){
 const esc=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&');
 const t=(s,x,y,size)=>'BT /F1 '+size+' Tf '+x+' '+y+' Td ('+esc(s)+') Tj ET\n';
 let stream='1 1 1 rg 0 0 595 842 re f\n0.024 0.231 0.439 rg\n'+t('PIDE TU TOSTADA',48,765,26)+t(name.slice(0,65),48,710,20)+t('Escanea para acceder a la cafeteria de tu centro.',48,670,15);
 const w=canvas.width,h=canvas.height,p=canvas.getContext('2d').getImageData(0,0,w,h).data,scale=360/w;
 stream+='0 0 0 rg\n';
 for(let y=0;y<h;y++){let start=-1;for(let x=0;x<=w;x++){const dark=x<w&&p[(y*w+x)*4]<128;if(dark&&start<0)start=x;if(!dark&&start>=0){stream+=(117.5+start*scale).toFixed(4)+' '+(245+(h-y-1)*scale).toFixed(4)+' '+((x-start)*scale).toFixed(4)+' '+scale.toFixed(4)+' re f\n';start=-1;}}}
 stream+=t('Enlace directo:',48,192,13);for(let i=0;i<url.length;i+=75)stream+=t(url.slice(i,i+75),48,171-i/75*15,11);
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
 let result='%PDF-1.4\n',offsets=[0];objects.forEach((v,i)=>{offsets.push(result.length);result+=(i+1)+' 0 obj\n'+v+'\nendobj\n'});const pos=result.length;result+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n';return new Blob([result],{type:'application/pdf'});
}
