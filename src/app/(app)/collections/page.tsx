
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from "next/link";
import { getLoans, getCustomers, deleteCollection, type Loan, type Customer } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, Search, Trash2 } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { format } from "date-fns";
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


type CollectionRecord = {
    id: string; // A unique ID for the collection, e.g., `${loanId}-${timestamp}`
    collectionDate: Date;
    collectionAmount: number;
    loanId: string;
    customerId: string;
    customerName: string;
};

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
};

export default function CollectionsPage() {
    const [allCollections, setAllCollections] = useState<CollectionRecord[]>([]);
    const [filteredCollections, setFilteredCollections] = useState<CollectionRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const { user } = useAuth();
    const { toast } = useToast();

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

        const collections: CollectionRecord[] = [];
        loansData.forEach(loan => {
            loan.collections.forEach(collection => {
                const collectionDate = new Date(collection.date);
                collections.push({
                    id: `${loan.id}-${collectionDate.getTime()}`,
                    collectionDate: collectionDate,
                    collectionAmount: collection.amount,
                    loanId: loan.id,
                    customerId: loan.customerId,
                    customerName: loan.loanType === 'Group' ? loan.groupName || 'Group' : customerMap[loan.customerId]?.name || 'N/A',
                });
            });
        });
        
        // Sort collections by date, most recent first
        collections.sort((a, b) => b.collectionDate.getTime() - a.collectionDate.getTime());

        setAllCollections(collections);
        setFilteredCollections(collections);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);


    useEffect(() => {
        const lowerCaseQuery = searchQuery.toLowerCase();
        if (!lowerCaseQuery) {
            setFilteredCollections(allCollections);
        } else {
            const results = allCollections.filter(c => 
                c.loanId.toLowerCase().includes(lowerCaseQuery) ||
                c.customerId.toLowerCase().includes(lowerCaseQuery) ||
                c.customerName.toLowerCase().includes(lowerCaseQuery)
            );
            setFilteredCollections(results);
        }
    }, [searchQuery, allCollections]);

    const handleDelete = async (loanId: string, collectionId: string, collectionAmount: number) => {
        const collectionDate = new Date(parseInt(collectionId.split('-')[1]));
        deleteCollection(loanId, collectionDate.toISOString())
            .then(() => {
                toast({
                    title: "Success",
                    description: `Collection of ${formatCurrency(collectionAmount)} has been deleted.`
                });
                fetchData(); // Refresh the list
            })
            .catch((error: any) => {
                toast({
                    variant: "destructive",
                    title: "Deletion Failed",
                    description: error.message || "Could not delete collection record."
                });
            });
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Collections</h1>
                    <p className="text-muted-foreground">View all recorded loan payments.</p>
                </div>
                <Link href="/collections/new" passHref>
                    <Button className="gap-2">
                        <PlusCircle className="h-5 w-5" />
                        New Collection
                    </Button>
                </Link>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Collection History</CardTitle>
                    <CardDescription>A complete log of all payments received.</CardDescription>
                     <div className="flex w-full max-w-sm items-center space-x-2 pt-2">
                        <Input 
                            type="text" 
                            placeholder="Search by Loan ID, Customer..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Button variant="outline" className="gap-2">
                            <Search className="h-4 w-4"/> Search
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Collection Date</TableHead>
                                    <TableHead>Loan ID</TableHead>
                                    <TableHead>Customer/Group</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    {user?.role === 'admin' && <TableHead className="text-right">Actions</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredCollections.length > 0 ? filteredCollections.map((collection) => (
                                    <TableRow key={collection.id}>
                                        <TableCell>{format(collection.collectionDate, 'dd MMM yyyy, p')}</TableCell>
                                        <TableCell className="font-medium">
                                            <Link href={`/loans/${collection.loanId}`} className="hover:underline text-primary">
                                                {collection.loanId}
                                            </Link>
                                        </TableCell>
                                        <TableCell>{collection.customerName}</TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(collection.collectionAmount)}</TableCell>
                                        {user?.role === 'admin' && (
                                            <TableCell className="text-right">
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="icon" className="h-8 w-8">
                                                            <Trash2 className="h-4 w-4" />
                                                            <span className="sr-only">Delete</span>
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This action will permanently delete this collection record of <span className="font-semibold">{formatCurrency(collection.collectionAmount)}</span> for loan <span className="font-semibold">{collection.loanId}</span>. This cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDelete(collection.loanId, collection.id, collection.collectionAmount)}>
                                                                Confirm Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={user?.role === 'admin' ? 5 : 4} className="text-center h-24">No collections found.</TableCell>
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
