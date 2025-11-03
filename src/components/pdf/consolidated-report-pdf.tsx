

'use client';

import React from 'react';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { formatCurrency, formatDate } from '@/lib/pdf-utils';
import type { Customer, Loan, Investment, Expense } from '@/lib/data';
import type { Settings } from '@/context/settings-context';

type ReportData = {
  customers: Customer[];
  loans: Loan[];
  collections: { date: Date; amount: number; loanId: string }[];
  investments: Investment[];
  expenses: Expense[];
  dateRange: DateRange;
};

interface ConsolidatedReportPDFProps {
  data: ReportData;
  settings: Settings;
}

const ConsolidatedReportPDF: React.FC<ConsolidatedReportPDFProps> = ({ data, settings }) => {
  const { from, to } = data.dateRange;
  if (!from || !to) return null;

  const filterByDate = <T extends { date: Date }>(items: T[]): T[] => {
    return items.filter(item => {
      const itemDate = new Date(item.date); // Ensure it's a date object
      return itemDate >= from && itemDate <= to;
    });
  };
  
  const filterLoansByDate = (items: Loan[]): Loan[] => {
     return items.filter(item => {
      const itemDate = new Date(item.startDate); // Ensure it's a date object
      return itemDate >= from && itemDate <= to;
    });
  }

  const filteredInvestments = filterByDate(data.investments);
  const filteredExpenses = filterByDate(data.expenses);
  const filteredCollections = filterByDate(data.collections);
  const filteredLoansDisbursed = filterLoansByDate(data.loans);
  
  const totalInvestment = filteredInvestments.reduce((sum, item) => sum + item.amount, 0);
  const totalExpenses = filteredExpenses.reduce((sum, item) => sum + item.amount, 0);
  const totalCollected = filteredCollections.reduce((sum, item) => sum + item.amount, 0);
  const totalDisbursed = filteredLoansDisbursed.reduce((sum, item) => sum + item.disbursalAmount, 0);


  const styles = {
    page: { width: '210mm', minHeight: '297mm', padding: '20mm', fontFamily: 'sans-serif', backgroundColor: 'white', color: '#333' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #ccc', paddingBottom: '10px' },
    companyInfo: { display: 'flex', alignItems: 'center' },
    logo: { width: '50px', height: '50px', marginRight: '15px', objectFit: 'contain' as const },
    companyName: { margin: 0, fontSize: '24px', fontWeight: 'bold' },
    companyAddress: { margin: 0, fontSize: '12px' },
    dateInfo: { textAlign: 'right' as const, fontSize: '12px' },
    title: { textAlign: 'center' as const, margin: '20px 0', fontSize: '20px' },
    sectionTitle: { fontSize: '16px', marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '5px', marginTop: '20px', fontWeight: 'bold' as const },
    table: { width: '100%', borderCollapse: 'collapse' as const, fontSize: '10px', marginBottom: '20px' },
    th: { padding: '8px', textAlign: 'left' as const, backgroundColor: '#f2f2f2' },
    td: { padding: '8px', borderBottom: '1px solid #ddd' },
    summaryContainer: { marginTop: '30px', border: '1px solid #ccc', padding: '15px', borderRadius: '5px' },
    summaryRow: { display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: '12px' },
    summaryTotal: { fontWeight: 'bold' as const, borderTop: '1px solid #ccc', paddingTop: '10px' },
    footer: { textAlign: 'center' as const, fontSize: '10px', color: '#999', marginTop: '40px', borderTop: '1px solid #eee', paddingTop: '10px' },
  };

  const renderTable = (title: string, headers: string[], items: any[], renderRow: (item: any, index: number) => React.ReactNode) => (
    <>
      <h3 style={styles.sectionTitle}>{title}</h3>
      {items.length > 0 ? (
        <table style={styles.table}>
          <thead>
            <tr>
              {headers.map(h => <th key={h} style={styles.th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => renderRow(item, index))}
          </tbody>
        </table>
      ) : (
        <p style={{ fontSize: '12px', color: '#666' }}>No data available for the selected period.</p>
      )}
    </>
  );

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.companyInfo}>
          {settings.companyLogo && (
            <img src={settings.companyLogo} alt="Company Logo" style={styles.logo} />
          )}
          <div>
            <h1 style={styles.companyName}>{settings.companyName}</h1>
            <p style={styles.companyAddress}>{settings.companyAddress}</p>
          </div>
        </div>
        <div style={styles.dateInfo}>
          <p style={{ margin: 0 }}><strong>Report Date:</strong> {format(new Date(), 'dd/MM/yyyy')}</p>
          <p style={{ margin: 0 }}><strong>Period:</strong> {formatDate(from, 'dd/MM/yyyy')} to {formatDate(to, 'dd/MM/yyyy')}</p>
        </div>
      </div>

      <h2 style={styles.title}>Consolidated Financial Report</h2>
      
      {/* Summary Section */}
      <div style={styles.summaryContainer}>
         <h3 style={{...styles.sectionTitle, marginTop: 0 }}>Financial Summary</h3>
         <div style={styles.summaryRow}><span>Total Investment:</span> <span>{formatCurrency(totalInvestment)}</span></div>
         <div style={styles.summaryRow}><span>Total Expenses:</span> <span style={{color: 'red'}}>- {formatCurrency(totalExpenses)}</span></div>
         <div style={styles.summaryRow}><span>Total Loan Collections:</span> <span>{formatCurrency(totalCollected)}</span></div>
         <div style={styles.summaryRow}><span>Total Loans Disbursed:</span> <span style={{color: 'red'}}>- {formatCurrency(totalDisbursed)}</span></div>
         <div style={{...styles.summaryRow, ...styles.summaryTotal}}>
            <span>Net Cash Flow:</span> 
            <span>{formatCurrency(totalInvestment - totalExpenses + totalCollected - totalDisbursed)}</span>
        </div>
      </div>

      {/* Loans Disbursed */}
      {renderTable(
        'Loans Disbursed',
        ['Date', 'Loan ID', 'Customer/Group', 'Amount', 'Term'],
        filteredLoansDisbursed,
        (loan, index) => (
          <tr key={index}>
            <td style={styles.td}>{formatDate(loan.startDate, 'dd-MM-yy')}</td>
            <td style={styles.td}>{loan.id}</td>
            <td style={styles.td}>{loan.loanType === 'Group' ? loan.groupName : data.customers.find(c => c.id === loan.customerId)?.name}</td>
            <td style={styles.td}>{formatCurrency(loan.loanAmount)}</td>
            <td style={styles.td}>{loan.repaymentWeeks} weeks</td>
          </tr>
        )
      )}

      {/* Collections */}
      {renderTable(
        'Collections Received',
        ['Date', 'Loan ID', 'Amount'],
        filteredCollections,
        (collection, index) => (
          <tr key={index}>
            <td style={styles.td}>{formatDate(collection.date, 'dd-MM-yy p')}</td>
            <td style={styles.td}>{collection.loanId}</td>
            <td style={styles.td}>{formatCurrency(collection.amount)}</td>
          </tr>
        )
      )}

      {/* Investments */}
      {renderTable(
        'Investments',
        ['Date', 'Description', 'Amount'],
        filteredInvestments,
        (item, index) => (
          <tr key={index}>
            <td style={styles.td}>{formatDate(item.date, 'dd-MM-yy')}</td>
            <td style={styles.td}>{item.description}</td>
            <td style={styles.td}>{formatCurrency(item.amount)}</td>
          </tr>
        )
      )}
      
      {/* Expenses */}
      {renderTable(
        'Expenses',
        ['Date', 'Description', 'Amount'],
        filteredExpenses,
        (item, index) => (
          <tr key={index}>
            <td style={styles.td}>{formatDate(item.date, 'dd-MM-yy')}</td>
            <td style={styles.td}>{item.description}</td>
            <td style={styles.td}>{formatCurrency(item.amount)}</td>
          </tr>
        )
      )}

      <div style={styles.footer}>
        <p>This is a computer-generated document.</p>
      </div>
    </div>
  );
};

export default ConsolidatedReportPDF;
