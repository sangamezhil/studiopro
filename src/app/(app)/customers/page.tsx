

"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from "next/link";
import { getCustomers, getLoans, deleteCustomer, type Customer, type Loan } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, Eye, Trash2 } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';


export default function CustomersPage() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loans, setLoans] = useState<Loan[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const { user } = useAuth();
    const { toast } = useToast();

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        const [customerData, loansData] = await Promise.all([
            getCustomers(),
            getLoans()
        ]);
        setCustomers(customerData);
        setLoans(loansData);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const activeLoanCustomerIds = useMemo(() => {
        return new Set(
            loans
                .filter(loan => loan.status === 'Active' || loan.status === 'Overdue')
                .flatMap(loan => loan.loanType === 'Group' ? loan.groupMembers || [loan.customerId] : [loan.customerId])
        );
    }, [loans]);

    const handleDeleteCustomer = async (customerId: string) => {
        deleteCustomer(customerId)
            .then(() => {
                toast({
                    title: "Success",
                    description: "Customer has been deleted.",
                });
                fetchData(); // Refresh data
            })
            .catch((error: any) => {
                toast({
                    variant: "destructive",
                    title: "Deletion Failed",
                    description: error.message || "Could not delete customer.",
                });
            });
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
                    <p className="text-muted-foreground">Manage your customer profiles and KYC information.</p>
                </div>
                <Link href="/customers/new" passHref>
                    <Button className="gap-2">
                        <PlusCircle className="h-5 w-5" />
                        Add Customer
                    </Button>
                </Link>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Customer List</CardTitle>
                    <CardDescription>A list of all registered customers.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer ID</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Mobile Number</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {customers.length > 0 ? customers.map((customer) => {
                                    const hasActiveLoan = activeLoanCustomerIds.has(customer.id);
                                    return (
                                    <TableRow key={customer.id}>
                                        <TableCell className="font-medium">{customer.id}</TableCell>
                                        <TableCell>{customer.name}</TableCell>
                                        <TableCell>{customer.mobile1}</TableCell>
                                        <TableCell>
                                            {hasActiveLoan ? (
                                                <Badge variant="success">Active Loan</Badge>
                                            ) : (
                                                <Badge variant="secondary">No Active Loan</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Link href={`/customers/${customer.id}`} passHref>
                                                <Button variant="outline" size="icon" title="View Profile">
                                                    <Eye className="h-4 w-4" />
                                                    <span className="sr-only">View Profile</span>
                                                </Button>
                                            </Link>
                                            {user?.role === 'admin' && (
                                                 <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="icon" disabled={hasActiveLoan} title={hasActiveLoan ? "Customer has an active loan" : "Delete Customer"}>
                                                            <Trash2 className="h-4 w-4" />
                                                            <span className="sr-only">Delete</span>
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This action will permanently delete the customer '{customer.name}' and all associated inactive data. This cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteCustomer(customer.id)}>
                                                                Delete Customer
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                    );
                                }) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center h-24">No customers found.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

    