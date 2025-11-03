# **App Name**: FinTrack Pro

## Core Features:

- Dashboard Overview: Display key metrics: total customers, active/overdue/closed loans, and a financial summary with total investment, expenses, disbursed amounts, outstanding amounts, collections, and available cash.
- Customer KYC Form: Capture customer details, including name, date of birth, mobile numbers, primary/secondary IDs (Aadhaar default, PAN, Ration, Voter, Bank, Gas), and address.
- New Loan Form: Enable KYC-verified customers to submit loan applications, with options for individual and group loans. Loan summary should be displayed below the new loan form.
- Loan Application Validation: Verify that each KYC customer has no more than one active loan. Generate relevant notifications if validation fails.
- Loan Details Input: Manual input fields for personal and group loans, covering repayment terms, interest rates, documentation charges, and insurance charges. Repayment amount should be the loan amount for both loans. Disbursal amount after deducting interest, documentation, and insurance charges.
- Group Loan Distribution: Calculate the disbursement amount after deducting all charges. Determines the disbursement to group members. Also handles storage and lookup of Group Name and Leader for collection
- Collection Entry Form: Manage collection entries with tracking for next due date, overdue amounts, and missed dues. Enable single collection entry for the entire group.
- Role-Based Login: Enable role-based login with 1 admin (admin/admin) and 2 collection agents.
- Investment and Expense Page: Dedicated page for managing investments and expenses, with a reset functionality.
- Settings Page: In settings page company name address and logo can be changed and saved. Should be reflect every where across the application
- Data Download: Add data download button to download entire data in pdf
- Customer Profile: Customer profile should contain customer details as well as the customer loan details

## Style Guidelines:

- Primary color: Light blue (#ADD8E6) for a calm, readable interface.
- Background color: Very light grey (#F5F5F5) to minimize contrast and eye strain.
- Accent color: Soft grey (#A9A9A9) to highlight interactive elements without being intrusive.
- Body and headline font: 'Inter', a grotesque-style sans-serif for its modern, neutral look, suitable for readability in forms and tables.
- Use simple, outline-style icons for navigation and data representation to maintain a lightweight feel.
- Maximize whitespace and padding to create a spacious, uncluttered layout, improving readability.
- Use subtle transitions for form inputs and data updates, providing feedback without distracting from the content.