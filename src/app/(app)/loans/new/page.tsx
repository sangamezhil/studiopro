
"use client";

import NewLoanForm from "@/components/forms/new-loan-form";
import LoanSummaryCard from "@/components/loan-summary-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCustomers, getLoans, type Customer, type Loan } from "@/lib/data";
import { useEffect, useMemo, useState } from "react";

export default function NewLoanPage() {
    const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
    const [loans, setLoans] = useState<Loan[]>([]);
    const [loanDetails, setLoanDetails] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            const customerData = await getCustomers();
            const loansData = await getLoans();
            setAllCustomers(customerData);
            setLoans(loansData);
        }
        fetchData();
    }, []);

    const eligibleCustomers = useMemo(() => {
        if (!allCustomers.length) {
            return [];
        }
        if (!loans.length) {
            return allCustomers;
        }
        const activeLoanCustomerIds = new Set(loans.filter(loan => loan.status === 'Active').map(loan => loan.customerId));
        return allCustomers.filter(customer => !activeLoanCustomerIds.has(customer.id));
    }, [allCustomers, loans]);


    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">New Loan Application</h1>
                <p className="text-muted-foreground">Create a new loan for a KYC-verified customer.</p>
            </div>
            <div className="grid gap-8 lg:grid-cols-5">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Loan Details</CardTitle>
                        <CardDescription>Fill in the details to calculate disbursal amount.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <NewLoanForm 
                            customers={eligibleCustomers} 
                            allCustomers={allCustomers}
                            allLoans={loans}
                            onLoanDetailsChange={setLoanDetails}
                        />
                    </CardContent>
                </Card>
                <div className="lg:col-span-2">
                    <LoanSummaryCard loanDetails={loanDetails} />
                </div>
            </div>
        </div>
    );
}
