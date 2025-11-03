
import type { Customer, Loan, Investment, Expense } from './data';

export const initialCustomers: Customer[] = [
  { id: 'CUST001', name: 'John Doe', dob: new Date('1990-05-15'), mobile1: '9876543210', idType: 'Aadhaar', idNumber: '1234 5678 9012', address: '123 Main St, Anytown' },
  { id: 'CUST002', name: 'Jane Smith', dob: new Date('1985-11-20'), mobile1: '8765432109', idType: 'PAN', idNumber: 'ABCDE1234F', address: '456 Oak Ave, Otherville' },
  { id: 'CUST003', name: 'Sam Wilson', dob: new Date('1992-02-28'), mobile1: '7654321098', idType: 'Voter', idNumber: 'XYZ1234567', address: '789 Pine Ln, Sometown' },
  { id: 'CUST004', name: 'Emily Brown', dob: new Date('1995-08-10'), mobile1: '6543210987', idType: 'Aadhaar', idNumber: '9876 5432 1098', address: '101 Maple Dr, Anycity' },
];

export const initialLoans: Loan[] = [
  {
    id: 'LOAN001',
    customerId: 'CUST001',
    loanType: 'Individual',
    loanAmount: 50000,
    repaymentAmount: 57500, // 50000 loan + (750 * 10 weeks)
    repaymentWeeks: 10,
    interestRate: 0,
    docCharges: 500,
    insuranceCharges: 1000,
    disbursalAmount: 48500,
    status: 'Active',
    startDate: new Date(new Date().setDate(new Date().getDate() - 21)),
    nextDueDate: new Date(new Date().setDate(new Date().getDate() + 4)),
    collections: [
        { date: new Date(new Date().setDate(new Date().getDate() - 14)), amount: 5750 },
        { date: new Date(new Date().setDate(new Date().getDate() - 7)), amount: 5750 },
    ],
    totalCollected: 11500,
    outstanding: 46000,
    overdueAmount: 5750,
  },
  {
    id: 'LOAN002',
    customerId: 'CUST002', // Group name as customerId for group loans
    loanType: 'Group',
    groupName: 'Sunrise',
    groupLeader: 'CUST002',
    groupMembers: ['CUST002', 'CUST003'],
    groupSize: 2,
    loanAmount: 100000,
    repaymentAmount: 115000, // 100000 loan + (750 * 20 weeks)
    repaymentWeeks: 20,
    interestRate: 0,
    docCharges: 1000,
    insuranceCharges: 2000,
    disbursalAmount: 97000,
    status: 'Overdue',
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 2)),
    nextDueDate: new Date(new Date().setDate(new Date().getDate() - 10)),
    collections: [],
    totalCollected: 0,
    outstanding: 115000,
    overdueAmount: 11500,
  },
  {
    id: 'LOAN003',
    customerId: 'CUST001',
    loanType: 'Individual',
    loanAmount: 25000,
    repaymentAmount: 34000, // 25000 loan + (750 * 12 weeks)
    repaymentWeeks: 12,
    interestRate: 0,
    docCharges: 250,
    insuranceCharges: 500,
    disbursalAmount: 24250,
    status: 'Closed',
    startDate: new Date('2022-01-01'),
    nextDueDate: new Date('2022-12-31'),
    collections: [{date: new Date(), amount: 34000}],
    totalCollected: 34000,
    outstanding: 0,
    overdueAmount: 0,
  },
];

export const initialInvestments: Investment[] = [
    { id: 'INV001', date: new Date('2023-01-01'), amount: 500000, description: 'Initial Capital' },
];

export const initialExpenses: Expense[] = [
    { id: 'EXP001', date: new Date('2023-02-15'), amount: 15000, description: 'Office Rent' },
];
