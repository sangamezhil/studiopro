

"use client";

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

export default function LoanSummaryCard({ loanDetails }: { loanDetails: any }) {
  if (!loanDetails || loanDetails.loanAmount <= 0) {
    return (
      <Card className="sticky top-24 shadow-lg">
        <CardHeader><CardTitle>Loan Summary</CardTitle></CardHeader>
        <CardContent>
            <p className="text-sm text-muted-foreground">Fill out the loan details to see the summary.</p>
        </CardContent>
      </Card>
    );
  }

  const {
    loanAmount,
    repaymentAmount,
    repaymentWeeks,
    interestAmount,
    docCharges,
    insuranceCharges,
    disbursalAmount,
    weeklyInstallment,
  } = loanDetails;

  return (
    <Card className="sticky top-24 shadow-lg">
      <CardHeader><CardTitle>Loan Summary</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Loan Amount</span>
          <span className="font-semibold">{formatCurrency(loanAmount)}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Total Interest</span>
            <span>+ {formatCurrency(interestAmount)}</span>
        </div>
        <Separator />
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Total Repayment</span>
          <span className="font-semibold">{formatCurrency(repaymentAmount)}</span>
        </div>
        <Separator />
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Loan Amount (Principal)</span>
            <span className="font-semibold">{formatCurrency(loanAmount)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Documentation</span>
            <span className="text-destructive">- {formatCurrency(docCharges)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Insurance</span>
            <span className="text-destructive">- {formatCurrency(insuranceCharges)}</span>
          </div>
        </div>
        <Separator />
        <div className="flex justify-between items-center text-lg">
          <span className="font-bold">Disbursal Amount</span>
          <span className="font-bold text-primary">{formatCurrency(disbursalAmount)}</span>
        </div>
      </CardContent>
       <CardFooter className="bg-accent/50 p-4 rounded-b-lg">
           <div className="flex justify-between items-center w-full">
                <div className="text-sm">
                    <p className="font-semibold">Weekly Installment</p>
                    <p className="text-muted-foreground">({repaymentWeeks} weeks)</p>
                </div>
                <p className="text-lg font-bold">{formatCurrency(weeklyInstallment)}</p>
            </div>
       </CardFooter>
    </Card>
  );
}
