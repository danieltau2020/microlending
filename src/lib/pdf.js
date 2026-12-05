import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { kina, shortDate } from './format.js';

export function loanStatementPdf({ org, loan, customer, repayments = [] }) {
  const doc = new jsPDF();
  doc.setFontSize(20); doc.setTextColor(29, 85, 245);
  doc.text(org.business_name || 'Micro Lending', 14, 20);
  doc.setFontSize(10); doc.setTextColor(80);
  doc.text(org.business_phone || '', 14, 27);
  doc.text(org.business_address || '', 14, 32);

  doc.setFontSize(14); doc.setTextColor(0);
  doc.text('Loan Statement', 14, 48);

  autoTable(doc, {
    startY: 55,
    head: [['Field', 'Value']],
    body: [
      ['Loan #', loan.loan_number],
      ['Borrower', customer.full_name],
      ['Phone', customer.phone || '—'],
      ['Employer', customer.employer || '—'],
      ['Principal', kina(loan.principal)],
      ['Interest Rate', loan.interest_rate + '%'],
      ['Total Due', kina(loan.total_due)],
      ['Total Paid', kina(loan.total_paid)],
      ['Balance', kina(loan.balance)],
      ['Disbursed', shortDate(loan.disbursement_date)],
      ['Due Date', shortDate(loan.due_date)],
      ['Status', loan.status.toUpperCase()]
    ],
    theme: 'striped',
    headStyles: { fillColor: [29, 85, 245] }
  });

  if (repayments.length) {
    autoTable(doc, {
      head: [['Date', 'Method', 'Reference', 'Amount']],
      body: repayments.map(r => [shortDate(r.recorded_at), r.method, r.reference || '—', kina(r.amount)]),
      headStyles: { fillColor: [29, 85, 245] }
    });
  }
  doc.save(`loan-${loan.loan_number}.pdf`);
  return doc;
}

export function agingReportPdf({ org, rows }) {
  const doc = new jsPDF();
  doc.setFontSize(18); doc.setTextColor(29, 85, 245);
  doc.text(`${org.business_name || 'Micro Lending'} — Aging Report`, 14, 20);
  autoTable(doc, {
    startY: 30,
    head: [['Customer', 'Loan #', 'Due', 'Days Late', 'Balance']],
    body: rows.map(r => [r.customer_name, r.loan_number, shortDate(r.due_date), r.days_late, kina(r.balance)]),
    headStyles: { fillColor: [29, 85, 245] }
  });
  doc.save('aging-report.pdf');
}

export function profitLossPdf({ org, rows }) {
  const doc = new jsPDF();
  doc.setFontSize(18); doc.setTextColor(29, 85, 245);
  doc.text(`${org.business_name || 'Micro Lending'} — Profit & Loss`, 14, 20);
  autoTable(doc, {
    startY: 30,
    head: [['Line', 'Amount (PGK)']],
    body: rows,
    headStyles: { fillColor: [29, 85, 245] }
  });
  doc.save('profit-loss.pdf');
}