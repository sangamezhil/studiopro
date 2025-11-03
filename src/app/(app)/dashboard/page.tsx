
"use client";

import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Users, Landmark, PiggyBank, Briefcase, FileText, FileX, FileCheck, Banknote, CircleDollarSign } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, type DocumentData } from 'firebase/firestore';
import type { Customer, Loan, Investment, Expense } from '@/lib/data';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';


const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
};

export default function DashboardPage() {
    const firestore = useFirestore();
    const { user } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (user?.role === 'agent') {
            router.replace('/customers');
        }
    }, [user, router]);

    const customersRef = useMemoFirebase(() => firestore ? collection(firestore, 'customers') : null, [firestore]);
    const loansRef = useMemoFirebase(() => firestore ? collection(firestore, 'loans') : null, [firestore]);
    const investmentsRef = useMemoFirebase(() => firestore ? collection(firestore, 'investments') : null, [firestore]);
    const expensesRef = useMemoFirebase(() => firestore ? collection(firestore, 'expenses') : null, [firestore]);

    const { data: customers, isLoading: customersLoading } = useCollection<Customer>(customersRef);
    const { data: loans, isLoading: loansLoading } = useCollection<Loan>(loansRef);
    const { data: investments, isLoading: investmentsLoading } = useCollection<Investment>(investmentsRef);
    const { data: expenses, isLoading: expensesLoading } = useCollection<Expense>(expensesRef);
    
    const isLoading = customersLoading || loansLoading || investmentsLoading || expensesLoading;

    const totalCustomers = customers?.length || 0;
    const totalGroups = new Set(loans?.filter(l => l.loanType === 'Group' && l.groupName).map(l => l.groupName)).size;
    const activeLoans = loans?.filter(l => l.status === 'Active').length || 0;
    const overdueLoans = loans?.filter(l => l.status === 'Overdue').length || 0;
    const closedLoans = loans?.filter(l => l.status === 'Closed').length || 0;

    const totalInvestment = investments?.reduce((sum, i) => sum + i.amount, 0) || 0;
    const totalExpenses = expenses?.reduce((sum, e) => sum + e.amount, 0) || 0;
    const totalDisbursed = loans?.reduce((sum, l) => sum + l.disbursalAmount, 0) || 0;
    const totalOutstanding = loans?.reduce((sum, l) => l.status !== 'Closed' ? sum + l.outstanding : sum, 0) || 0;
    const totalCollections = loans?.reduce((sum, l) => sum + l.totalCollected, 0) || 0;
    const availableCash = totalInvestment - totalDisbursed - totalExpenses + totalCollections;
    
    const stats = [
        { title: "Total Customers", value: totalCustomers, icon: User },
        { title: "Total Groups", value: totalGroups, icon: Users },
        { title: "Active Loans", value: activeLoans, icon: FileText },
        { title: "Overdue Loans", value: overdueLoans, icon: FileX, color: "text-destructive" },
        { title: "Closed Loans", value: closedLoans, icon: FileCheck },
    ];

    const financialSummary = [
        { title: "Total Investment", value: formatCurrency(totalInvestment), icon: PiggyBank },
        { title: "Total Expenses", value: formatCurrency(totalExpenses), icon: Briefcase },
        { title: "Total Disbursed", value: formatCurrency(totalDisbursed), icon: Landmark },
        { title: "Total Outstanding", value: formatCurrency(totalOutstanding), icon: Banknote },
        { title: "Total Collections", value: formatCurrency(totalCollections), icon: CircleDollarSign },
        { title: "Available Cash", value: formatCurrency(availableCash), icon: Banknote, special: true },
    ];

    if (isLoading || user?.role === 'agent') {
        return (
            <div className="space-y-8 animate-fade-in">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-muted-foreground">An overview of your financial activities.</p>
                </div>
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                    {[...Array(5)].map((_, i) => (
                         <Card key={i}>
                             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                 <Skeleton className="h-4 w-[100px]" />
                                 <Skeleton className="h-4 w-4" />
                             </CardHeader>
                             <CardContent>
                                 <Skeleton className="h-8 w-[50px]" />
                             </CardContent>
                         </Card>
                    ))}
                 </div>
                 <div>
                    <h2 className="text-2xl font-bold tracking-tight">Financial Summary</h2>
                     <div className="grid gap-4 mt-4 md:grid-cols-2 lg:grid-cols-3">
                         {[...Array(6)].map((_, i) => (
                             <Card key={i}>
                                 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                     <Skeleton className="h-4 w-[120px]" />
                                     <Skeleton className="h-5 w-5" />
                                 </CardHeader>
                                 <CardContent>
                                     <Skeleton className="h-8 w-[100px]" />
                                 </CardContent>
                             </Card>
                         ))}
                     </div>
                 </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">An overview of your financial activities.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                {stats.map(stat => (
                    <Card key={stat.title}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                            <stat.icon className={`h-4 w-4 text-muted-foreground ${stat.color ?? ''}`} />
                        </CardHeader>
                        <CardContent>
                            <div className={`text-2xl font-bold ${stat.color ?? ''}`}>{stat.value}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div>
                <h2 className="text-2xl font-bold tracking-tight">Financial Summary</h2>
                <div className="grid gap-4 mt-4 md:grid-cols-2 lg:grid-cols-3">
                    {financialSummary.map(item => (
                        <Card key={item.title} className={item.special ? "border-primary bg-accent/50" : ""}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
                                <item.icon className="h-5 w-5 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{item.value}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}
