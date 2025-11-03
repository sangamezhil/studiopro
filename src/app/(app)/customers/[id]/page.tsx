
"use client";

import { getCustomerById, getLoansByCustomerId, type Customer, type Loan, getLoans } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { notFound, useParams } from "next/navigation";
import { format } from "date-fns";
import React, { useEffect, useState, useRef } from 'react';
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { User, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";


const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
};

const getBadgeVariant = (status: Loan['status']) => {
    switch (status) {
        case 'Active': return 'success';
        case 'Overdue': return 'destructive';
        case 'Closed': return 'secondary';
        case 'Pending': return 'outline';
        case 'Rejected': return 'destructive';
        default: return 'secondary';
    }
};

export default function CustomerProfilePage() {
    const params = useParams();
    const id = params.id as string;
    
    const [customer, setCustomer] = useState<Customer | null | undefined>(undefined);
    const [loans, setLoans] = useState<Loan[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isGroup, setIsGroup] = useState(false);
    const [groupName, setGroupName] = useState('');
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!id) return;
        
        const fetchData = async () => {
            setIsLoading(true);
            // First, try to fetch as a normal customer
            const customerData = await getCustomerById(id);
            
            if (customerData) { // It's an individual customer
                const loansData = await getLoansByCustomerId(id);
                setCustomer(customerData);
                setLoans(loansData);
                setIsGroup(false);
            } else { // It might be a group, check for loans with this group name
                 const allLoans = await getLoans();
                 const groupLoans = allLoans.filter(l => l.loanType === 'Group' && l.groupName === id);
                
                if (groupLoans.length > 0) {
                     const groupDisplayName = groupLoans[0].groupName || id;
                     // Create a dummy customer object for the group profile view
                     setCustomer({ 
                        id: id,
                        name: groupDisplayName,
                        dob: new Date(),
                        mobile1: '',
                        idType: 'Aadhaar',
                        idNumber: '',
                        address: 'Group Loan',
                    });
                    setLoans(groupLoans);
                    setIsGroup(true);
                    setGroupName(groupDisplayName);
                } else {
                    setCustomer(null); // Neither a customer nor a group found
                }
            }
            setIsLoading(false);
        };
        
        fetchData();
    }, [id]);

    const handleDownload = async () => {
        if (!printRef.current) return;
        setIsDownloading(true);

        const canvas = await html2canvas(printRef.current, {
            scale: 2, // Higher scale for better quality
            useCORS: true, 
            logging: false, 
        });

        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4',
        });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasWidth / canvasHeight;
        
        const width = pdfWidth - 20; // with some margin
        const height = width / ratio;

        let finalHeight = height;
        if (height > pdfHeight - 20) {
            finalHeight = pdfHeight - 20;
        }

        const x = 10;
        const y = 10;

        pdf.addImage(imgData, 'PNG', x, y, width, finalHeight);
        pdf.save(`${customer?.id}-${customer?.name.replace(/ /g, '_')}.pdf`);
        setIsDownloading(false);
    };

    if (isLoading) {
        return (
            <div className="space-y-8">
                <div>
                    <Skeleton className="h-10 w-1/2" />
                    <Skeleton className="h-4 w-1/4 mt-2" />
                </div>
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    <Card className="lg:col-span-1">
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent className="space-y-6">
                            {[...Array(5)].map((_, i) => (
                                <div key={i}><Skeleton className="h-4 w-1/3 mb-2" /><Skeleton className="h-5 w-2/3" /></div>
                            ))}
                        </CardContent>
                    </Card>
                    <Card className="lg:col-span-2">
                         <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                         <CardContent><Skeleton className="h-32 w-full" /></CardContent>
                    </Card>
                </div>
            </div>
        );
    }
    
    if (customer === null) {
        notFound();
    }
    
    if (!customer) return null;


    const customerDetails = [
        { label: 'Customer ID', value: customer.id },
        { label: 'Date of Birth', value: format(customer.dob, 'PPP') },
        { label: 'Primary Mobile', value: customer.mobile1 },
        { label: 'Secondary Mobile', value: customer.mobile2 || 'N/A' },
        { label: 'ID Type', value: customer.idType },
        { label: 'ID Number', value: customer.idNumber },
        { label: 'Address', value: customer.address },
    ];
    
    return (
        <div ref={printRef} className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{isGroup ? groupName : customer.name}</h1>
                    <p className="text-muted-foreground">{isGroup ? "Group profile" : "Customer profile"} and loan history.</p>
                </div>
                 <Button onClick={handleDownload} disabled={isDownloading} variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    {isDownloading ? 'Downloading...' : 'Download PDF'}
                </Button>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                
                {!isGroup && (
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle>KYC Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="space-y-4">
                                {customerDetails.map(detail => (
                                    <div key={detail.label}>
                                        <dt className="text-sm font-medium text-muted-foreground">{detail.label}</dt>
                                        <dd className="text-md font-semibold">{detail.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </CardContent>
                    </Card>
                )}

                <Card className={isGroup ? "lg:col-span-3" : "lg:col-span-2"}>
                    <CardHeader>
                        <CardTitle>Loan History</CardTitle>
                        <CardDescription>All loans associated with {isGroup ? groupName : customer.name}.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Loan ID</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Total Collected</TableHead>
                                    <TableHead>Outstanding</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loans.length > 0 ? loans.map(loan => (
                                    <TableRow key={loan.id}>
                                        <TableCell className="font-medium">
                                             <Link href={`/loans/${loan.status === 'Pending' ? loan.tempId : loan.id}`} className="hover:underline text-primary">
                                                {loan.status === 'Pending' ? loan.tempId : loan.id}
                                            </Link>
                                        </TableCell>
                                        <TableCell>{formatCurrency(loan.loanAmount)}</TableCell>
                                        <TableCell>{formatCurrency(loan.totalCollected)}</TableCell>
                                        <TableCell className="font-semibold">{formatCurrency(loan.outstanding)}</TableCell>
                                        <TableCell>
                                            <Badge variant={getBadgeVariant(loan.status)} className="capitalize">{loan.status}</Badge>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center">No loans found for this customer.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
