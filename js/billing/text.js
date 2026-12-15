/* Billing desk – text */
import { backup, exportCsv } from './backup.js';
import { S } from './state.js';

/* ---------- text in both languages ---------- */
export const I = {
  en: {
    tabProducts:'Products', tabNew:'New bill', tabBills:'Bills', tabSales:'Sales', shopBtn:'Shop details',
    keepNote:'Bills are saved in this browser only. Download a backup from the Sales tab often.',
    shopName:'Shop name', shopAddr:'Address', shopPhone:'Phone', gstin:'GSTIN (optional)', shopSaved:'Shop details saved',
    save:'Save', cancel:'Cancel', close:'Close',
    customer:'Customer and delivery', custName:'Customer name', phone:'Mobile number', billDate:'Bill date',
    delType:'Pickup or delivery', pickup:'Pickup from shop', delivery:'Delivery to site', site:'Site / delivery address', vehicle:'Vehicle number', due:'Delivery date',
    items:'Materials', pickItem:'Tap a product to add it. Rates come from your product list and can be changed on the bill.',
    searchProd:'Search products', all:'All', other:'Other item', custom:'Custom item', itemName:'Item name', details:'Grade / size / note',
    qty:'Quantity', unit:'Unit', rate:'Rate (₹)', amount:'Amount', remove:'Remove', enterRate:'Enter rate', outStock:'Out of stock', noMatch:'No product matches.',
    noLines:'No materials added yet.',
    payment:'Charges and payment', discountIn:'Discount (₹)', transportIn:'Transport / loading (₹)', gstIn:'GST (%)', advanceIn:'Paid now (₹)', payMode:'Payment mode', payment2:'Payment',
    cash:'Cash', upi:'UPI', bank:'Bank', cheque:'Cheque',
    status:'Order status', st_booked:'Booked', st_dispatched:'Dispatched', st_delivered:'Delivered', notes:'Notes',
    subtotal:'Subtotal', discount:'Discount', transport:'Transport / loading', gst:'GST {r}%', total:'Total', received:'Received', balance:'Balance due',
    saveBill:'Save bill', clear:'Clear form', preview:'Bill preview',
    billNo:'Bill no.', billWord:'Bill', customerL:'Customer', siteL:'Site', vehicleL:'Vehicle', itemCol:'Material', dueL:'Delivery', modeL:'Paid by', gstinL:'GSTIN',
    walkin:'Walk-in customer', thanks:'Thank you. Visit again.',
    savePdf:'Save PDF', saveImg:'Save image', sendWa:'Send on WhatsApp', view:'View', receivePay:'Receive payment', amtReceived:'Amount received',
    duplicate:'Copy as new bill', del:'Delete bill', delSure:'Sure? Tap again',
    searchPh:'Search name, phone or bill no.', fStatusAll:'All statuses', fPayAll:'All payments', fDue:'Balance due', fPaid:'Fully paid',
    nBills:'{n} bills', openSaved:'Open saved PDF', loading:'Loading bills…', loadFail:'Could not load bills. Check your internet.', pdfCloudFail:'Bill saved, but its PDF could not be stored online.', emptyTitle:'No bills yet', emptyBody:'Make your first bill from the New bill tab.',
      
    kToday:'Today’s sales', kMonth:'This month’s sales', kReceived:'Received this month', kPending:'Total balance due',
    daily:'Daily', monthly:'Monthly', chart:'Chart', table:'Table', exportCsv:'Save Excel (CSV)',
    byCat:'Sales by category', byMode:'Money received by payment mode', dues:'Pending from customers', noDues:'Nothing pending.',
    colDay:'Day', colMonth:'Month', colBills:'Bills', colSales:'Sales', colReceived:'Received', totalRow:'Total',
    noSales:'No bills in this period.', prev:'Previous', next:'Next', sSales:'Sales', sBills:'Bills', sReceived:'Received',
    savedBill:'Bill {no} saved', saveFail:'Could not save. Browser storage may be full or blocked.',
    needItem:'Add at least one material.', fixLine:'Enter quantity and rate for {n}.', needName:'Enter the customer name for a bill with balance due.',
    paySaved:'Payment recorded', dlSaved:'File downloaded', dlFail:'Could not create the file.',
     
    chartAria:'Bar chart of sales: {t}', billsWord:'bills', csvHead:'Bill no,Date,Customer,Phone,Materials,Total,Discount,Received,Balance,Status',
    backup:'Backup and restore', backupHint:'Bills live only in this browser. Clearing browser data or switching phones loses them. Download a backup file regularly and keep it somewhere safe.',
    backupBtn:'Download backup', restoreBtn:'Restore from backup', restored:'{n} bills restored', restoreNone:'No new bills in that file.', restoreBad:'That file is not a Chamunda billing backup.'
  },
  gu: {
    tabProducts:'ઉત્પાદનો', tabNew:'નવું બિલ', tabBills:'બિલ યાદી', tabSales:'વેચાણ', shopBtn:'દુકાનની વિગત',
    keepNote:'બિલ ફક્ત આ બ્રાઉઝરમાં સચવાય છે. વેચાણ ટેબમાંથી બેકઅપ વારંવાર ડાઉનલોડ કરો.',
    shopName:'દુકાનનું નામ', shopAddr:'સરનામું', shopPhone:'ફોન', gstin:'GSTIN (વૈકલ્પિક)', shopSaved:'દુકાનની વિગત સચવાઈ',
    save:'સાચવો', cancel:'રદ કરો', close:'બંધ કરો',
    customer:'ગ્રાહક અને ડિલિવરી', custName:'ગ્રાહકનું નામ', phone:'મોબાઇલ નંબર', billDate:'બિલની તારીખ',
    delType:'લઈ જશે કે ડિલિવરી', pickup:'દુકાનેથી લઈ જશે', delivery:'સાઇટ પર ડિલિવરી', site:'સાઇટ / ડિલિવરી સરનામું', vehicle:'વાહન નંબર', due:'ડિલિવરી તારીખ',
    items:'સામગ્રી', pickItem:'ઉમેરવા માટે ઉત્પાદન પર ટેપ કરો. ભાવ તમારી ઉત્પાદન યાદીમાંથી આવે છે અને બિલમાં બદલી શકાય છે.',
    searchProd:'ઉત્પાદન શોધો', all:'બધા', other:'અન્ય વસ્તુ', custom:'કસ્ટમ વસ્તુ', itemName:'વસ્તુનું નામ', details:'ગ્રેડ / સાઇઝ / નોંધ',
    qty:'જથ્થો', unit:'એકમ', rate:'ભાવ (₹)', amount:'રકમ', remove:'કાઢી નાખો', enterRate:'ભાવ લખો', outStock:'સ્ટોકમાં નથી', noMatch:'કોઈ ઉત્પાદન મળ્યું નથી.',
    noLines:'હજી કોઈ સામગ્રી ઉમેરી નથી.',
    payment:'ચાર્જ અને ચુકવણી', discountIn:'છૂટ (₹)', transportIn:'ભાડું / લોડિંગ (₹)', gstIn:'GST (%)', advanceIn:'હમણાં જમા (₹)', payMode:'ચુકવણી રીત', payment2:'ચુકવણી',
    cash:'રોકડ', upi:'UPI', bank:'બેંક', cheque:'ચેક',
    status:'ઓર્ડરની સ્થિતિ', st_booked:'બુક થયું', st_dispatched:'રવાના થયું', st_delivered:'ડિલિવર થયું', notes:'નોંધ',
    subtotal:'સરવાળો', discount:'છૂટ', transport:'ભાડું / લોડિંગ', gst:'GST {r}%', total:'કુલ રકમ', received:'જમા', balance:'બાકી રકમ',
    saveBill:'બિલ સાચવો', clear:'ફોર્મ સાફ કરો', preview:'બિલ પ્રીવ્યૂ',
    billNo:'બિલ નં.', billWord:'બિલ', customerL:'ગ્રાહક', siteL:'સાઇટ', vehicleL:'વાહન', itemCol:'સામગ્રી', dueL:'ડિલિવરી', modeL:'ચુકવણી', gstinL:'GSTIN',
    walkin:'રૂબરૂ ગ્રાહક', thanks:'આભાર. ફરી પધારજો.',
    savePdf:'PDF સાચવો', saveImg:'ઇમેજ સાચવો', sendWa:'WhatsApp પર મોકલો', view:'જુઓ', receivePay:'રકમ જમા કરો', amtReceived:'મળેલ રકમ',
    duplicate:'નવા બિલમાં કોપી કરો', del:'બિલ કાઢી નાખો', delSure:'ખાતરી? ફરી ટેપ કરો',
    searchPh:'નામ, ફોન કે બિલ નંબર શોધો', fStatusAll:'બધી સ્થિતિ', fPayAll:'બધી ચુકવણી', fDue:'બાકી રકમવાળા', fPaid:'પૂરું ચૂકવેલ',
    nBills:'{n} બિલ', openSaved:'સેવ કરેલ PDF ખોલો', loading:'બિલ લોડ થઈ રહ્યા છે…', loadFail:'બિલ લોડ થયા નહીં. ઇન્ટરનેટ ચેક કરો.', pdfCloudFail:'બિલ સેવ થયું, પણ PDF ઓનલાઇન સેવ ન થયું.', emptyTitle:'હજી કોઈ બિલ નથી', emptyBody:'નવું બિલ ટૅબમાંથી પહેલું બિલ બનાવો.',
      
    kToday:'આજનું વેચાણ', kMonth:'આ મહિનાનું વેચાણ', kReceived:'આ મહિને જમા', kPending:'કુલ બાકી રકમ',
    daily:'રોજનું', monthly:'મહિનાનું', chart:'ચાર્ટ', table:'ટેબલ', exportCsv:'Excel (CSV) સાચવો',
    byCat:'શ્રેણી પ્રમાણે વેચાણ', byMode:'ચુકવણી રીત પ્રમાણે જમા રકમ', dues:'ગ્રાહકો પાસે બાકી', noDues:'કોઈ બાકી નથી.',
    colDay:'દિવસ', colMonth:'મહિનો', colBills:'બિલ', colSales:'વેચાણ', colReceived:'જમા', totalRow:'કુલ',
    noSales:'આ સમયગાળામાં કોઈ બિલ નથી.', prev:'પાછળ', next:'આગળ', sSales:'વેચાણ', sBills:'બિલ', sReceived:'જમા',
    savedBill:'બિલ {no} સચવાયું', saveFail:'સાચવી શકાયું નહીં. બ્રાઉઝર સ્ટોરેજ ભરાયેલું કે બંધ હોઈ શકે.',
    needItem:'ઓછામાં ઓછી એક સામગ્રી ઉમેરો.', fixLine:'{n} માટે જથ્થો અને ભાવ લખો.', needName:'બાકી રકમવાળા બિલમાં ગ્રાહકનું નામ લખો.',
    paySaved:'રકમ જમા થઈ', dlSaved:'ફાઇલ ડાઉનલોડ થઈ', dlFail:'ફાઇલ બનાવી શકાઈ નહીં.',
     
    chartAria:'વેચાણનો સ્તંભ ચાર્ટ: {t}', billsWord:'બિલ', csvHead:'બિલ નં,તારીખ,ગ્રાહક,ફોન,સામગ્રી,કુલ,છૂટ,જમા,બાકી,સ્થિતિ',
    backup:'બેકઅપ અને રીસ્ટોર', backupHint:'બિલ ફક્ત આ બ્રાઉઝરમાં રહે છે. બ્રાઉઝર ડેટા સાફ કરો કે ફોન બદલો તો બિલ જતા રહે. બેકઅપ ફાઇલ નિયમિત ડાઉનલોડ કરી સુરક્ષિત જગ્યાએ રાખો.',
    backupBtn:'બેકઅપ ડાઉનલોડ કરો', restoreBtn:'બેકઅપમાંથી પાછું લાવો', restored:'{n} બિલ પાછા આવ્યા', restoreNone:'આ ફાઇલમાં કોઈ નવું બિલ નથી.', restoreBad:'આ ફાઇલ ચામુંડા બિલિંગ બેકઅપ નથી.'
  }
};
export function bt(k, v){
  var s = (I[S.lang] && I[S.lang][k] != null) ? I[S.lang][k] : (I.en[k] != null ? I.en[k] : k);
  if (v) Object.keys(v).forEach(function(x){ s = s.split('{' + x + '}').join(v[x]); });
  return s;
}
