import{r as n,j as e,H as V,L as M,a as Y}from"./app-DaWd9pzY.js";import{B as c,L as m,I as o}from"./index-CQtgOc_c.js";import{C as G,a as Z,b as J,d as Q,c as X}from"./card-Jx-hF7hc.js";import{S as ee,a as te,b as se,c as ae,d as re}from"./select-DpBxQafU.js";import{u as le,A as ne,l as ie,k as oe}from"./app-layout-CJvNnhbX.js";import{t as y}from"./app-logo-icon-DRxSbXJH.js";import{A as de}from"./arrow-left-Bgokrust.js";import{S as ce}from"./save-biVS-zZX.js";import{D as me}from"./download-D7-_FVwt.js";import{P as k}from"./plus-D5c0by1O.js";import{T as xe}from"./trash-2-CU2zmyYQ.js";/* empty css            */import"./index-D3GXBGMp.js";import"./createLucideIcon-DYzkKkSf.js";import"./index-BLHZ0nwV.js";import"./chevron-up-C7xb1Hp5.js";import"./check-D1wDC5-V.js";import"./x-rx3e-4c5.js";import"./send-BN_fep5u.js";function d(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function I(r){const l=r.branch_name?.trim()||r.establishment_no;return l.toUpperCase().startsWith("KALDIS")?l:`KALDIS COFFEE ${l}`}function Re({establishments:r=[],selectedEstablishmentId:l=null,certificateDefaults:x}){const{can:S}=le(),R=S("einvoice.create")||S("einvoice.edit"),[u,q]=n.useState(x.full_name||"Tihitena Ayele"),[f,z]=n.useState(x.address||"Addis Ababa"),[g,O]=n.useState(x.telephone||"0911177440"),[N,T]=n.useState(x.email||"Tihitena@kaldisbunna.et"),[j,_]=n.useState(x.organization_name||"KALDIS COFFEE PRIVATE LIMITED COMPANY"),[v,L]=n.useState(x.tin||"0004346744"),[C,F]=n.useState(!1),[p,b]=n.useState(()=>{if(l){const t=r.find(s=>s.id===l);if(t)return[{branchName:I(t),systemId:t.source_no||""}]}return[{branchName:"KALDIS COFFEE Lancha",systemId:"00BF4737A3"}]}),[E,P]=n.useState(l?String(l):""),B=()=>{const t=r.find(a=>String(a.id)===E);if(!t){y.error("Select a branch / establishment first.");return}const s={branchName:I(t),systemId:t.source_no||""};b(a=>a.length===1&&a[0].branchName==="KALDIS COFFEE Lancha"&&a[0].systemId==="00BF4737A3"&&!l?[s]:[...a,s])},$=t=>{P(t);const s=r.find(a=>String(a.id)===t);s&&b(a=>a.length<=1?[{branchName:I(s),systemId:s.source_no||""}]:a)},A=(t,s,a)=>{b(h=>h.map((i,w)=>w===t?{...i,[s]:s==="systemId"?a.toUpperCase():a}:i))},K=t=>{if(p.length<=1){y.error("At least one System ID row is required.");return}b(s=>s.filter((a,h)=>h!==t))},U=()=>{F(!0),Y.post(route("einvoice.certificate-request.defaults"),{full_name:u,address:f,telephone:g,email:N,organization_name:j,tin:v},{preserveScroll:!0,onSuccess:()=>y.success("Contact & Organization defaults saved."),onError:()=>y.error("Please fill all required fields cleanly."),onFinish:()=>F(!1)})},H=()=>{const t=p.map((D,W)=>`
            <tr>
                <td style="border:1px solid #333; padding:8px 10px; text-align:center; width:55px;">${W+1}</td>
                <td style="border:1px solid #333; padding:8px 12px; text-align:center; font-weight:bold;">${d(D.branchName)}</td>
                <td style="border:1px solid #333; padding:8px 12px; text-align:center; font-weight:bold; color:#c00000;">${d(D.systemId)}</td>
            </tr>`).join(""),s=`<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>E-Invoice Digital Certificate Request Form</title>
<style>
  body { font-family: "Calibri", "Segoe UI", Arial, sans-serif; color: #000000; margin: 36pt 48pt; font-size: 11.5pt; }
  h1 { text-align: center; font-size: 14pt; font-weight: bold; text-decoration: underline; margin-bottom: 22pt; }
  h2 { font-size: 12pt; font-weight: bold; margin: 18pt 0 8pt 14pt; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 14pt; }
  .label-cell { border: 1px solid #333; padding: 7pt 10pt; text-align: right; font-weight: bold; width: 36%; }
  .val-cell { border: 1px solid #333; padding: 7pt 10pt; text-align: left; }
  .req { color: #c00000; font-weight: bold; }
  .sys-head { background-color: #8ea9db; font-weight: bold; text-align: center; border: 1px solid #333; padding: 7pt 10pt; }
  .note-wrap { margin-top: 16pt; font-size: 10.5pt; line-height: 1.45; }
  ul { margin: 4pt 0 0 18pt; padding-left: 12pt; }
</style>
</head>
<body>
  <h1>E-Invoice Digital Certificate Request Form</h1>

  <h2>1. Contact Person Information</h2>
  <table>
    <tr>
      <td class="label-cell"><span class="req">**</span> Full Name:</td>
      <td class="val-cell"><strong>${d(u)}</strong></td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> Address:</td>
      <td class="val-cell">${d(f)}</td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> Telephone No.:</td>
      <td class="val-cell">${d(g)}</td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> e-mail address:</td>
      <td class="val-cell" style="font-family: Consolas, monospace;">${d(N)}</td>
    </tr>
  </table>

  <h2>2. Tax Payer / Organization Information</h2>
  <table>
    <tr>
      <td class="label-cell"><span class="req">**</span> Organization Name:</td>
      <td class="val-cell"><strong>${d(j)}</strong></td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> TIN:</td>
      <td class="val-cell">${d(v)}</td>
    </tr>
  </table>

  <h2>3. Invoice System Information</h2>
  <table>
    <tr>
      <th class="sys-head" style="width:55px;">No.</th>
      <th class="sys-head">Organization/Business/Branch Name</th>
      <th class="sys-head" style="width:32%;">System ID:</th>
    </tr>
    ${t}
  </table>

  <div class="note-wrap">
    <div>Note:</div>
    <ul>
      <li>Fields marked with <span class="req">**</span> are required.</li>
      <li>At least ONE (01) System ID is required in section 3 (Invoice System Information). If you have more System IDs, please add more rows in the table.</li>
      <li>This form with the Certificate Signing Request (CSR) file shall be sent to <a href="mailto:ica@insa.gov.et" style="color:#c00000; text-decoration:underline;">ica@insa.gov.et</a> as attachment.</li>
    </ul>
  </div>
</body>
</html>`,a=new Blob(["\uFEFF",s],{type:"application/msword"}),h=URL.createObjectURL(a),i=document.createElement("a"),w=(p[0]?.branchName||"KALDIS_COFFEE").replace(/[^a-zA-Z0-9_-]+/g,"_");i.href=h,i.download=`E-Invoice_Certificate_Request_${w}.doc`,document.body.appendChild(i),i.click(),i.remove(),URL.revokeObjectURL(h)};return e.jsxs(ne,{breadcrumbs:[{title:"E-Invoice",href:"/e-invoice"},{title:"Certificate Request Form"}],children:[e.jsx(V,{title:"E-Invoice Digital Certificate Request Form"}),e.jsx("style",{children:`
                @page {
                    size: A4 portrait;
                    margin: 14mm 16mm;
                }
                @media print {
                    body {
                        background: #ffffff !important;
                    }
                    [data-slot="sidebar"],
                    [data-slot="sidebar-gap"],
                    [data-slot="sidebar-container"],
                    header {
                        display: none !important;
                    }
                    [data-slot="sidebar-inset"],
                    [data-slot="sidebar-wrapper"] {
                        margin: 0 !important;
                        padding: 0 !important;
                        min-height: 0 !important;
                        display: block !important;
                        background: #ffffff !important;
                    }
                    main {
                        padding: 0 !important;
                        overflow: visible !important;
                    }
                }
            `}),e.jsxs("div",{className:"mx-auto max-w-5xl space-y-6 pb-12 print:max-w-none print:space-y-0 print:pb-0",children:[e.jsxs("div",{className:"space-y-4 print:hidden",children:[e.jsxs("div",{className:"flex flex-col justify-between gap-3 sm:flex-row sm:items-center",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx(c,{asChild:!0,variant:"outline",size:"icon",className:"h-9 w-9",children:e.jsx(M,{href:route("einvoice.index"),children:e.jsx(de,{className:"h-4 w-4"})})}),e.jsxs("div",{children:[e.jsxs("h1",{className:"flex items-center gap-2 text-lg font-bold text-foreground",children:[e.jsx(ie,{className:"h-5 w-5 text-amber-700"}),"E-Invoice Digital Certificate Request Form Generator"]}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Auto-fill branch System IDs from E-Invoice establishments and print to PDF or download Word (.doc) for INSA submission."})]})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[R&&e.jsxs(c,{type:"button",variant:"outline",size:"sm",onClick:U,disabled:C,className:"gap-1.5",children:[e.jsx(ce,{className:"h-4 w-4"}),C?"Saving...":"Save Defaults"]}),e.jsxs(c,{type:"button",variant:"outline",size:"sm",onClick:H,className:"gap-1.5",children:[e.jsx(me,{className:"h-4 w-4"}),"Download Word (.doc)"]}),e.jsxs(c,{type:"button",size:"sm",onClick:()=>window.print(),className:"gap-1.5 bg-amber-900 text-white hover:bg-amber-800",children:[e.jsx(oe,{className:"h-4 w-4"}),"Print / Save PDF"]})]})]}),e.jsxs(G,{className:"border shadow-xs",children:[e.jsxs(Z,{className:"pb-3",children:[e.jsx(J,{className:"text-sm font-semibold",children:"Edit Form Fields"}),e.jsx(Q,{className:"text-xs",children:"Changes update the printable document preview below in real time."})]}),e.jsxs(X,{className:"space-y-5",children:[e.jsxs("div",{className:"grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx(m,{className:"text-xs",children:"Full Name *"}),e.jsx(o,{value:u,onChange:t=>q(t.target.value),className:"h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(m,{className:"text-xs",children:"Address *"}),e.jsx(o,{value:f,onChange:t=>z(t.target.value),className:"h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(m,{className:"text-xs",children:"Telephone No. *"}),e.jsx(o,{value:g,onChange:t=>O(t.target.value),className:"h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(m,{className:"text-xs",children:"e-mail address *"}),e.jsx(o,{value:N,onChange:t=>T(t.target.value),className:"h-9 text-xs font-mono"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(m,{className:"text-xs",children:"Organization Name *"}),e.jsx(o,{value:j,onChange:t=>_(t.target.value),className:"h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(m,{className:"text-xs",children:"TIN *"}),e.jsx(o,{value:v,onChange:t=>L(t.target.value),className:"h-9 text-xs font-mono"})]})]}),e.jsxs("div",{className:"space-y-3 border-t pt-4",children:[e.jsxs("div",{className:"flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",children:[e.jsx(m,{className:"text-xs font-semibold",children:"Section 3: Invoice System Information Rows"}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsx("div",{className:"w-64",children:e.jsxs(ee,{value:E,onValueChange:$,children:[e.jsx(te,{className:"h-8 text-xs",children:e.jsx(se,{placeholder:"Pick Branch from E-Invoice..."})}),e.jsx(ae,{children:r.map(t=>e.jsxs(re,{value:String(t.id),children:[t.branch_name||t.establishment_no,t.source_no?` (${t.source_no})`:""]},t.id))})]})}),e.jsxs(c,{type:"button",size:"sm",variant:"outline",onClick:B,className:"h-8 gap-1 text-xs",children:[e.jsx(k,{className:"h-3.5 w-3.5"})," Add Selected Branch"]}),e.jsxs(c,{type:"button",size:"sm",variant:"secondary",onClick:()=>b(t=>[...t,{branchName:"KALDIS COFFEE ",systemId:""}]),className:"h-8 gap-1 text-xs",children:[e.jsx(k,{className:"h-3.5 w-3.5"})," Blank Row"]})]})]}),e.jsx("div",{className:"space-y-2",children:p.map((t,s)=>e.jsxs("div",{className:"flex flex-col gap-2 sm:flex-row sm:items-center",children:[e.jsxs("span",{className:"w-8 text-center font-mono text-xs font-semibold text-muted-foreground",children:["#",s+1]}),e.jsx(o,{value:t.branchName,onChange:a=>A(s,"branchName",a.target.value),placeholder:"Organization/Business/Branch Name",className:"h-8 flex-1 text-xs"}),e.jsx(o,{value:t.systemId,onChange:a=>A(s,"systemId",a.target.value),placeholder:"System ID (e.g. 00BF4737A3)",className:"h-8 font-mono text-xs sm:w-52"}),e.jsx(c,{type:"button",size:"icon",variant:"ghost",onClick:()=>K(s),className:"h-8 w-8 text-destructive hover:bg-destructive/10",children:e.jsx(xe,{className:"h-4 w-4"})})]},s))})]})]})]})]}),e.jsx("div",{className:"mx-auto bg-white p-8 text-black shadow-md ring-1 ring-border print:m-0 print:p-2 print:shadow-none print:ring-0 sm:p-14",children:e.jsxs("div",{className:"mx-auto max-w-[680px] font-sans text-[14.5px] leading-snug text-black",children:[e.jsx("h2",{className:"mb-8 text-center text-[19px] font-bold underline underline-offset-4",children:"E-Invoice Digital Certificate Request Form"}),e.jsxs("div",{className:"mb-7",children:[e.jsx("h3",{className:"mb-2.5 pl-4 text-[15.5px] font-bold",children:"1. Contact Person Information"}),e.jsx("table",{className:"w-full border-collapse border border-neutral-600 text-[14.5px]",children:e.jsxs("tbody",{children:[e.jsxs("tr",{children:[e.jsxs("td",{className:"w-[36%] border border-neutral-600 px-3 py-2 text-right font-bold",children:[e.jsx("span",{className:"text-red-600",children:"**"})," Full Name:"]}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2 font-bold",children:u})]}),e.jsxs("tr",{children:[e.jsxs("td",{className:"border border-neutral-600 px-3 py-2 text-right font-bold",children:[e.jsx("span",{className:"text-red-600",children:"**"})," Address:"]}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2",children:f})]}),e.jsxs("tr",{children:[e.jsxs("td",{className:"border border-neutral-600 px-3 py-2 text-right font-bold",children:[e.jsx("span",{className:"text-red-600",children:"**"})," Telephone No.:"]}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2",children:g})]}),e.jsxs("tr",{children:[e.jsxs("td",{className:"border border-neutral-600 px-3 py-2 text-right font-bold",children:[e.jsx("span",{className:"text-red-600",children:"**"})," e-mail address:"]}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2 font-mono text-[14px]",children:N})]})]})})]}),e.jsxs("div",{className:"mb-8",children:[e.jsx("h3",{className:"mb-2.5 pl-4 text-[15.5px] font-bold",children:"2. Tax Payer / Organization Information"}),e.jsx("table",{className:"w-full border-collapse border border-neutral-600 text-[14.5px]",children:e.jsxs("tbody",{children:[e.jsxs("tr",{children:[e.jsxs("td",{className:"w-[36%] border border-neutral-600 px-3 py-2 text-right font-bold",children:[e.jsx("span",{className:"text-red-600",children:"**"})," Organization Name:"]}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2 font-bold",children:j})]}),e.jsxs("tr",{children:[e.jsxs("td",{className:"border border-neutral-600 px-3 py-2 text-right font-bold",children:[e.jsx("span",{className:"text-red-600",children:"**"})," TIN:"]}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2",children:v})]})]})})]}),e.jsxs("div",{className:"mb-7",children:[e.jsx("h3",{className:"mb-2.5 pl-4 text-[15.5px] font-bold",children:"3. Invoice System Information"}),e.jsxs("table",{className:"w-full border-collapse border border-neutral-600 text-[14.5px]",children:[e.jsx("thead",{children:e.jsxs("tr",{style:{backgroundColor:"#8ea9db"},children:[e.jsx("th",{className:"w-[54px] border border-neutral-600 px-2 py-2 text-center font-bold text-black",children:"No."}),e.jsx("th",{className:"border border-neutral-600 px-3 py-2 text-center font-bold text-black",children:"Organization/Business/Branch Name"}),e.jsx("th",{className:"w-[31%] border border-neutral-600 px-3 py-2 text-center font-bold text-black",children:"System ID:"})]})}),e.jsx("tbody",{children:p.map((t,s)=>e.jsxs("tr",{children:[e.jsx("td",{className:"border border-neutral-600 px-2 py-2.5 text-center",children:s+1}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2.5 text-center font-bold",children:t.branchName}),e.jsx("td",{className:"border border-neutral-600 px-3 py-2.5 text-center font-bold text-red-600",children:t.systemId})]},s))})]})]}),e.jsxs("div",{className:"text-[13.5px] leading-relaxed text-neutral-900",children:[e.jsx("p",{className:"mb-1",children:"Note:"}),e.jsxs("ul",{className:"list-disc space-y-1 pl-9",children:[e.jsxs("li",{children:["Fields marked with ",e.jsx("span",{className:"font-semibold text-red-600",children:"**"})," are required."]}),e.jsx("li",{children:"At least ONE (01) System ID is required in section 3 (Invoice System Information). If you have more System IDs, please add more rows in the table."}),e.jsxs("li",{children:["This form with the Certificate Signing Request (CSR) file shall be sent to"," ",e.jsx("a",{href:"mailto:ica@insa.gov.et",className:"text-red-600 underline",children:"ica@insa.gov.et"})," ","as attachment."]})]})]})]})})]})]})}export{Re as default};
