const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/jspdf.es.min.Ba0QyAHy.js","_astro/preload-helper.CVfkMyKi.js","_astro/typeof.QjJsDpFa.js","_astro/browser.BzBbrBKd.js"])))=>i.map(i=>d[i]);
import{_ as R}from"./preload-helper.CVfkMyKi.js";const f=window.__CG_STRINGS__,t=e=>document.getElementById(e),E=t("cg-doctype"),L=t("cg-fields-freelance"),$=t("cg-fields-nda"),F=t("cg-preview"),y=t("cg-generate"),z=t("cg-required-note"),i={client:t("cg-client"),freelancer:t("cg-freelancer"),services:t("cg-services"),startDate:t("cg-start-date"),effDate:t("cg-eff-date"),paymentAmount:t("cg-payment-amount"),paymentTerms:t("cg-payment-terms"),law:t("cg-law-freelance")},s={partyA:t("cg-party-a"),partyB:t("cg-party-b"),purpose:t("cg-nda-purpose"),effDate:t("cg-nda-eff-date"),term:t("cg-nda-term"),law:t("cg-law-nda")},I=()=>f.fillIn,r=e=>e.value.trim()===""?I():e.value.trim(),b=e=>e.value===""?I():e.value;function G(){const e=r(i.client),n=r(i.freelancer),u=r(i.services),p=b(i.startDate),o=b(i.effDate),c=r(i.paymentAmount),_=r(i.paymentTerms),a=r(i.law);return`${f.freelanceTitle}

Effective Date: ${o}

This Freelance Service Agreement ("Agreement") is entered into between ${e} ("Client") and ${n} ("Contractor").

1. SCOPE OF WORK
Contractor agrees to perform the following services for Client, beginning on ${p}:
${u}

2. PAYMENT TERMS
Client agrees to pay Contractor ${c} for the services described above. ${_}. Late payments may accrue interest or additional fees as agreed separately by the parties.

3. OWNERSHIP AND INTELLECTUAL PROPERTY
Upon full and final payment, all deliverables created by Contractor under this Agreement become the exclusive property of Client. Until payment is received in full, Contractor retains all rights to the work product. Contractor may retain copies of the work for portfolio purposes unless otherwise agreed in writing.

4. INDEPENDENT CONTRACTOR STATUS
Contractor is an independent contractor, not an employee, partner, or agent of Client. Contractor is responsible for their own taxes, insurance, and benefits, and is free to provide services to other clients.

5. TERMINATION
Either party may terminate this Agreement with written notice if the other party fails to meet its obligations and does not correct the failure within a reasonable time after being notified. Client agrees to pay Contractor for all work completed up to the date of termination.

6. LIMITATION OF LIABILITY
Neither party will be liable to the other for indirect, incidental, or consequential damages arising from this Agreement. Each party's total liability under this Agreement is limited to the amount paid or payable under it.

7. GOVERNING LAW
This Agreement is governed by the laws of ${a}, without regard to conflict-of-law principles.

8. ENTIRE AGREEMENT
This Agreement represents the entire understanding between the parties regarding its subject matter and supersedes any prior discussions or agreements. Any changes must be made in writing and signed by both parties.

SIGNATURES

Client: ${e}
Signature: _______________________  Date: _______________

Contractor: ${n}
Signature: _______________________  Date: _______________`}function M(){const e=r(s.partyA),n=r(s.partyB),u=r(s.purpose),p=b(s.effDate),o=r(s.term),c=r(s.law);return`${f.ndaTitle}

Effective Date: ${p}

This Mutual Non-Disclosure Agreement ("Agreement") is entered into between ${e} and ${n} (each a "Party," together the "Parties") for the purpose of ${u}.

1. DEFINITION OF CONFIDENTIAL INFORMATION
"Confidential Information" means any non-public business, technical, financial, or other information disclosed by either Party, whether in writing, orally, or by any other means, that is designated as confidential or that a reasonable person would understand to be confidential given the nature of the information and the circumstances of disclosure.

2. OBLIGATIONS OF RECEIVING PARTY
Each Party agrees to: (a) keep the other Party's Confidential Information private and secure; (b) use it only for the purpose stated above; (c) not disclose it to any third party without prior written consent; and (d) take reasonable precautions to prevent unauthorized use or disclosure.

3. EXCLUSIONS FROM CONFIDENTIALITY
Confidential Information does not include information that: (a) is or becomes publicly available through no fault of the receiving Party; (b) was already known to the receiving Party before disclosure, without an obligation of confidentiality; (c) is independently developed by the receiving Party without reference to the disclosing Party's Confidential Information; or (d) must be disclosed under applicable law, regulation, or court order, provided reasonable notice is given where legally permitted.

4. TERM
This Agreement's confidentiality obligations remain in effect for ${o} from the Effective Date, or until the Confidential Information no longer qualifies as confidential under Section 3, whichever comes first.

5. REMEDIES
The Parties agree that unauthorized disclosure of Confidential Information may cause harm that cannot be fully remedied by monetary damages alone, and that the disclosing Party may seek injunctive relief in addition to any other remedies available under law.

6. GOVERNING LAW
This Agreement is governed by the laws of ${c}, without regard to conflict-of-law principles.

7. ENTIRE AGREEMENT
This Agreement represents the entire understanding between the Parties regarding confidentiality of the subject matter above and supersedes any prior discussions or agreements on that topic. Any changes must be made in writing and signed by both Parties.

SIGNATURES

${e}
Signature: _______________________  Date: _______________

${n}
Signature: _______________________  Date: _______________`}function g(){return E.value}function A(){return g()==="nda"?M():G()}function k(){return g()==="nda"?s.partyA.value.trim()!==""&&s.partyB.value.trim()!=="":i.client.value.trim()!==""&&i.freelancer.value.trim()!==""}function w(){F.textContent=A();const e=k();y.disabled=!e,z.classList.toggle("hidden",e)}function N(){const e=g()==="nda";$.classList.toggle("hidden",!e),L.classList.toggle("hidden",e),w()}[...Object.values(i),...Object.values(s)].forEach(e=>{e.addEventListener("input",w)});E.addEventListener("change",N);y.addEventListener("click",async()=>{if(y.disabled)return;const{jsPDF:e}=await R(async()=>{const{jsPDF:l}=await import("./jspdf.es.min.Ba0QyAHy.js");return{jsPDF:l}},__vite__mapDeps([0,1,2,3])),n=new e({unit:"pt",format:"letter"}),u=n.internal.pageSize.getWidth(),p=n.internal.pageSize.getHeight(),o=54,c=u-o*2,_=14;let a=o;const v=g(),C=v==="nda"?f.ndaTitle:f.freelanceTitle,D=A();function h(l){a+l*_>p-o&&(n.addPage(),a=o)}function T(l,d){const m=d&&d.font?d.font:"normal",O=d&&d.size?d.size:10;n.setFont("helvetica",m),n.setFontSize(O),n.splitTextToSize(l,c).forEach(P=>{h(1),n.text(P,o,a,{maxWidth:c}),a+=_})}T(C,{font:"bold",size:14}),a+=6,T(f.disclaimer,{font:"italic",size:9}),a+=12;const S=D.split(`
`).slice(1).join(`
`).replace(/^\n+/,"");n.setFont("helvetica","normal"),n.setFontSize(10),S.split(`
`).forEach(l=>{if(l.trim()===""){h(1),a+=_/2;return}n.splitTextToSize(l,c).forEach(m=>{h(1),n.text(m,o,a,{maxWidth:c}),a+=_})}),n.save(`${v}-template.pdf`)});N();w();
