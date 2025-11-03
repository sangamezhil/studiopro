
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from "next/link";
import { getLoans, getCustomers, approveLoan, rejectLoan, precloseLoan, deleteLoan, type Loan, type Customer } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PlusCircle, CheckCircle, XCircle, FileCheck2, Trash2, Eye } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { format } from "date-fns";
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
};

const getBadgeVariant = (status: Loan['status']): 'success' | 'destructive' | 'secondary' | 'outline' | 'default' => {
    switch (status) {
        case 'Active': return 'success';
        case 'Overdue': return 'destructive';
        case 'Closed': return 'secondary';
        case 'Pending': return 'outline';
        case 'Rejected': return 'destructive';
        default: return 'secondary';
    }
};

const LoanTable = ({ 
    loans, 
    customers, 
    onApprove, 
    onReject, 
    onPreclose, 
    onDelete 
}: { 
    loans: Loan[], 
    customers: Record<string, Customer>,
    onApprove: (loan: Loan) => void,
    onReject: (loanId: string) => void,
    onPreclose: (loanId: string) => void,
    onDelete: (loanId: string) => void
}) => {
    const { user } = useAuth();
    
    return (
         <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Loan ID</TableHead>
                    <TableHead>Customer/Group</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {loans.length > 0 ? loans.map((loan) => (
                    <TableRow key={loan.id}>
                        <TableCell className="font-medium">
                           <Link href={`/loans/${loan.status === 'Pending' ? loan.tempId : loan.id}`} className="hover:underline text-primary">
                             {loan.status === 'Pending' ? loan.tempId : loan.id}
                           </Link>
                        </TableCell>
                        <TableCell>{loan.loanType === 'Group' ? loan.groupName : customers[loan.customerId]?.name || 'N/A'}</TableCell>
                        <TableCell>{formatCurrency(loan.loanAmount)}</TableCell>
                        <TableCell>{format(loan.startDate, 'dd MMM yyyy')}</TableCell>
                        <TableCell>
                            <Badge variant={getBadgeVariant(loan.status)} className="capitalize">{loan.status}</Badge>
                        </TableCell>
                         <TableCell className="text-right space-x-2">
                           {user?.role === 'admin' && loan.status === 'Pending' ? (
                                <>
                                    <Button variant="outline" size="sm" onClick={() => onApprove(loan)}>
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Approve
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" size="sm">
                                                <XCircle className="mr-2 h-4 w-4" />
                                                Reject
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This will reject the loan application '{loan.tempId}'. This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onReject(loan.tempId!)}>Reject</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </>
                           ) : (
                               <Link href={`/loans/${loan.id}`} passHref>
                                    <Button variant="outline" size="icon" title="View Loan">
                                        <Eye className="h-4 w-4" />
                                        <span className="sr-only">View Loan</span>
                                    </Button>
                                </Link>
                           )}
                        </TableCell>
                    </TableRow>
                )) : (
                    <TableRow>
                        <TableCell colSpan={6} className="text-center h-24">
                            No loans found.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
}

export default function LoansPage() {
    const { toast } = useToast();
    const [allLoans, setAllLoans] = useState<Loan[]>([]);
    const [customers, setCustomers] = useState<Record<string, Customer>>({});
    const [isLoading, setIsLoading] = useState(true);

    const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
    const [loanToApprove, setLoanToApprove] = useState<Loan | null>(null);
    const [newLoanId, setNewLoanId] = useState("");

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        const [loansData, customersData] = await Promise.all([
            getLoans(),
            getCustomers(),
        ]);

        const customerMap = customersData.reduce((acc, customer) => {
            acc[customer.id] = customer;
            return acc;
        }, {} as Record<string, Customer>);

        setAllLoans(loansData);
        setCustomers(customerMap);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const openApproveDialog = (loan: Loan) => {
        setLoanToApprove(loan);
        setNewLoanId("");
        setIsApproveDialogOpen(true);
    }

    const handleConfirmApproval = async () => {
        if (!loanToApprove || !loanToApprove.tempId || !newLoanId) {
            toast({ variant: 'destructive', title: 'Approval Failed', description: 'New Loan ID is required.' });
            return;
        }

        approveLoan(loanToApprove.tempId, newLoanId)
            .then(() => {
                toast({ title: 'Loan Approved', description: `Loan ${newLoanId} has been activated.` });
                setNewLoanId("");
                setIsApproveDialogOpen(false);
                setLoanToApprove(null);
                fetchData();
            })
            .catch((error: any) => {
                toast({ variant: 'destructive', title: 'Approval Failed', description: error.message || 'Could not approve the loan.' });
            });
    };

    const handleRejectLoan = async (tempLoanId: string) => {
        rejectLoan(tempLoanId)
            .then(() => {
                toast({ title: 'Loan Rejected', description: `Loan ${tempLoanId} has been rejected.` });
                fetchData();
            })
            .catch(error => {
                toast({ variant: 'destructive', title: 'Rejection Failed', description: error.message || 'Could not reject the loan.' });
            });
    };

    const handlePrecloseLoan = async (loanId: string) => {
        precloseLoan(loanId)
            .then(() => {
                toast({ title: 'Loan Closed', description: `Loan ${loanId} has been pre-closed.` });
                fetchData();
            })
            .catch(error => {
                toast({ variant: 'destructive', title: 'Action Failed', description: error.message || 'Could not close the loan.' });
            });
    };
    
    const handleDeleteLoan = async (loanId: string) => {
        deleteLoan(loanId)
            .then(() => {
                toast({ title: 'Loan Deleted', description: `Loan ${loanId} has been removed.` });
                fetchData();
            })
            .catch(error => {
                toast({ variant: 'destructive', title: 'Deletion Failed', description: error.message || 'Could not delete the loan.' });
            });
    };

    const individualLoans = useMemo(() => allLoans.filter(l => l.loanType === 'Individual'), [allLoans]);
    const groupLoans = useMemo(() => allLoans.filter(l => l.loanType === 'Group'), [allLoans]);

    const tableProps = {
        customers,
        onApprove: openApproveDialog,
        onReject: handleRejectLoan,
        onPreclose: handlePrecloseLoan,
        onDelete: handleDeleteLoan
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Loans</h1>
                    <p className="text-muted-foreground">Manage all your active, overdue, and closed loans.</p>
                </div>
                <Link href="/loans/new" passHref>
                    <Button className="gap-2">
                        <PlusCircle className="h-5 w-5" />
                        New Loan
                    </Button>
                </Link>
            </div>
            
            <Tabs defaultValue="individual" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="individual">Individual Loans</TabsTrigger>
                    <TabsTrigger value="group">Group Loans</TabsTrigger>
                </TabsList>
                <TabsContent value="individual">
                    <Card>
                        <CardHeader>
                            <CardTitle>Individual Loans</CardTitle>
                            <CardDescription>All loans disbursed to individual customers.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoading ? (
                                <div className="space-y-4 p-4">
                                    <Skeleton className="h-10 w-full" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : (
                                <LoanTable loans={individualLoans} {...tableProps} />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="group">
                    <Card>
                        <CardHeader>
                            <CardTitle>Group Loans</CardTitle>
                            <CardDescription>All loans disbursed to self-help groups.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? (
                                <div className="space-y-4 p-4">
                                    <Skeleton className="h-10 w-full" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : (
                                <LoanTable loans={groupLoans} {...tableProps} />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Approve Loan &amp; Assign ID</DialogTitle>
                        <DialogDescription>
                            Please assign a permanent Loan ID for this application before approving.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="new-loan-id" className="text-right">
                                New Loan ID
                            </Label>
                            <Input
                                id="new-loan-id"
                                value={newLoanId}
                                onChange={(e) => setNewLoanId(e.target.value.toUpperCase())}
                                className="col-span-3"
                                placeholder="e.g. LN00123"
                            />
                        </div>
                        <div className='text-sm text-muted-foreground col-span-4 text-center'>
                            Temp ID: {loanToApprove?.tempId}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsApproveDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleConfirmApproval}>Approve Loan</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    );
}
