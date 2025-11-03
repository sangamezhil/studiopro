
'use client';

import React from 'react';
import type { Loan, Customer } from '@/lib/data';
import type { Settings } from '@/context/settings-context';
import { format } from 'date-fns';
import { formatCurrency, formatDate } from '@/lib/pdf-utils';

interface RepaymentSchedulePDFProps {
  loan: Loan;
  customer: Customer;
  settings: Settings;
}

const RepaymentSchedulePDF: React.FC<RepaymentSchedulePDFProps> = ({ loan, customer, settings }) => {
  const installmentAmount = loan.repaymentAmount / loan.repaymentWeeks;
  let runningBalance = loan.repaymentAmount;
  
  const schedule = Array.from({ length: loan.repaymentWeeks }, (_, i) => {
    const dueDate = new Date(loan.startDate);
    dueDate.setDate(dueDate.getDate() + (i + 1) * 7);
    const isPaid = i < loan.collections.length;
    
    const balanceBefore = runningBalance;
    runningBalance -= installmentAmount;

    return {
      instlNo: i + 1,
      dueDate: dueDate,
      amount: installmentAmount,
      status: isPaid ? 'Paid' : 'Unpaid',
      balance: balanceBefore - installmentAmount,
    };
  });
  
  // Reset running balance for the display table
  let displayRunningBalance = loan.repaymentAmount;

  return (
    <div style={{ width: '210mm', minHeight: '297mm', padding: '20mm', fontFamily: 'sans-serif', backgroundColor: 'white', color: '#333' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #ccc', paddingBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {settings.companyLogo && (
            <img src={settings.companyLogo} alt="Company Logo" style={{ width: '50px', height: '50px', marginRight: '15px' }} />
          )}
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{settings.companyName}</h1>
            <p style={{ margin: 0, fontSize: '12px' }}>{settings.companyAddress}</p>
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '12px' }}>
          <p style={{ margin: 0 }}>Date: {format(new Date(), 'dd/MM/yyyy')}</p>
        </div>
      </div>

      {/* Title */}
      <h2 style={{ textAlign: 'center', margin: '30px 0', fontSize: '20px' }}>Repayment Schedule</h2>

      {/* Details */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', fontSize: '12px', marginBottom: '30px' }}>
        <div><strong>Customer:</strong> {customer.name}</div>
        <div><strong>Phone Number:</strong> {customer.mobile1}</div>
        <div><strong>Loan Agreement Number:</strong> {loan.id}</div>
        <div><strong>Loan Type:</strong> {loan.loanType}</div>
        <div><strong>Tenure:</strong> {loan.repaymentWeeks} Weekly</div>
        <div><strong>Amount Financed:</strong> {formatCurrency(loan.loanAmount)}</div>
        <div><strong>Total Repayable:</strong> {formatCurrency(loan.repaymentAmount)}</div>
        <div><strong>Installment Amount:</strong> {formatCurrency(installmentAmount)}</div>
        <div><strong>Loan Status:</strong> {loan.status}</div>
      </div>

      {/* Repayment Schedule Table */}
      <h3 style={{ fontSize: '16px', marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>Repayment Plan</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '30px' }}>
        <thead>
          <tr style={{ backgroundColor: '#004A99', color: 'white' }}>
            <th style={{ padding: '8px', textAlign: 'left' }}>Instl No</th>
            <th style={{ padding: '8px', textAlign: 'left' }}>Due Date</th>
            <th style={{ padding: '8px', textAlign: 'right' }}>Installment</th>
            <th style={{ padding: '8px', textAlign: 'right' }}>Balance</th>
            <th style={{ padding: '8px', textAlign: 'center' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((item, index) => {
             displayRunningBalance -= installmentAmount;
             const isInstallmentPaid = index < (loan.collections?.length || 0);

             return (
              <tr key={item.instlNo} style={{ backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white', borderBottom: '1px solid #dee2e6' }}>
                <td style={{ padding: '8px' }}>{item.instlNo}</td>
                <td style={{ padding: '8px' }}>{formatDate(item.dueDate, 'dd/MM/yyyy')}</td>
                <td style={{ padding: '8px', textAlign: 'right' }}>{formatCurrency(item.amount)}</td>
                <td style={{ padding: '8px', textAlign: 'right' }}>{formatCurrency(displayRunningBalance > 0 ? displayRunningBalance : 0)}</td>
                <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: isInstallmentPaid ? 'green' : 'orange' }}>{isInstallmentPaid ? 'Paid' : 'Unpaid'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Collection History Table */}
       {loan.collections && loan.collections.length > 0 && (
         <>
          <h3 style={{ fontSize: '16px', marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>Collection History</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
              <tr style={{ backgroundColor: '#444', color: 'white' }}>
                  <th style={{ padding: '8px', textAlign: 'left' }}>#</th>
                  <th style={{ padding: '8px', textAlign: 'left' }}>Collection Date</th>
                  <th style={{ padding: '8px', textAlign: 'right' }}>Amount Paid</th>
              </tr>
              </thead>
              <tbody>
              {loan.collections.map((collection, index) => (
                  <tr key={index} style={{ backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white', borderBottom: '1px solid #dee2e6' }}>
                  <td style={{ padding: '8px' }}>{index + 1}</td>
                  <td style={{ padding: '8px' }}>{formatDate(collection.date, 'dd/MM/yyyy, p')}</td>
                  <td style={{ padding: '8px', textAlign: 'right' }}>{formatCurrency(collection.amount)}</td>
                  </tr>
              ))}
              </tbody>
          </table>
         </>
       )}


      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px', fontSize: '14px', borderTop: '2px solid #ccc', paddingTop: '15px' }}>
        <div style={{ width: '300px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <strong>Total Paid:</strong>
            <span style={{fontWeight: 'bold'}}>{formatCurrency(loan.totalCollected)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'red' }}>
            <strong>Balance Due:</strong>
            <span style={{fontWeight: 'bold'}}>{formatCurrency(loan.outstanding)}</span>
          </div>
        </div>
      </div>

       <div style={{ textAlign: 'center', fontSize: '10px', color: '#999', marginTop: '40px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
            <p>This is a computer-generated document and does not require a signature.</p>
        </div>
    </div>
  );
};

export default RepaymentSchedulePDF;
