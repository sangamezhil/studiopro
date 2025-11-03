
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import CollectionEntryForm from "@/components/forms/collection-entry-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoans, getCustomers, type Loan, type Customer } from "@/lib/data";
import { Skeleton } from '@/components/ui/skeleton';

export type LoanWithCustomer = Loan & { customerName?: string; customerMobile?: string };

export default function CreateCollectionPage() {
    const [loans, setLoans] = useState<LoanWithCustomer[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchLoans = async () => {
            setIsLoading(true);
            const [allLoans, allCustomers] = await Promise.all([getLoans(), getCustomers()]);
            
            const customerMap = allCustomers.reduce((acc, customer) => {
                acc[customer.id] = customer;
                return acc;
            }, {} as Record<string, Customer>);

            const activeLoans = allLoans.filter(loan => loan.status === 'Active' || loan.status === 'Overdue');
            
            const loansWithCustomerData: LoanWithCustomer[] = activeLoans.map(loan => ({
                ...loan,
                customerName: loan.loanType === 'Group' ? loan.groupName : customerMap[loan.customerId]?.name,
                customerMobile: loan.loanType === 'Group' ? '' : customerMap[loan.customerId]?.mobile1
            }));

            setLoans(loansWithCustomerData);
            setIsLoading(false);
        };
        fetchLoans();
    }, []);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">New Collection Entry</h1>
                <p className="text-muted-foreground">Record a new payment for an active or overdue loan.</p>
            </div>
            <Card className="max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle>Collection Details</CardTitle>
                    <CardDescription>Select a loan and enter the amount collected.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                         <div className="space-y-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                         </div>
                    ) : (
                        <CollectionEntryForm loans={loans} />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
