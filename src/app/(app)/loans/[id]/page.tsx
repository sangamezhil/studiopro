

"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useParams, notFound, useRouter } from 'next/navigation';
import { getLoanById, getCustomerById, type Loan, type Customer, approveLoan, rejectLoan } from '@/lib/data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { FileText, User, Calendar, CircleDollarSign, Hash, Landmark, Users, PiggyBank, CheckCircle, XCircle, Download } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import RepaymentSchedulePDF from '@/components/pdf/repayment-schedule-pdf';
import { useSettings } from '@/context/settings-context';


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

export default function LoanDetailsPage() {
    const params = useParams();
    const id = params.id as string;
    const router = useRouter();
    const { user } = useAuth();
    const { toast } = useToast();
    const { settings } = useSettings();

    const [loan, setLoan] = useState<Loan | null | undefined>(undefined);
    const [customer, setCustomer] = useState<Customer | null | undefined>(undefined);
    const [groupMembersDetails, setGroupMembersDetails] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isDownloading, setIsDownloading] = useState(false);

    const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
    const [newLoanId, setNewLoanId] = useState("");
    
    const pdfContainerRef = useRef<HTMLDivElement>(null);


    const fetchData = React.useCallback(async () => {
        if (!id) return;
        setIsLoading(true);
        const loanData = await getLoanById(id);
        
        if (loanData) {
            setLoan(loanData);
            const customerIdToFetch = loanData.loanType === 'Group' ? loanData.groupLeader : loanData.customerId;
            if (customerIdToFetch) {
                const customerData = await getCustomerById(customerIdToFetch);
                setCustomer(customerData);
            } else {
                 setCustomer(null);
            }

            if (loanData.loanType === 'Group' && loanData.groupMembers) {
                const memberPromises = loanData.groupMembers.map(memberId => getCustomerById(memberId));
                const members = (await Promise.all(memberPromises)).filter(m => m) as Customer[];
                setGroupMembersDetails(members);
            }

        } else {
            setLoan(null);
        }
        setIsLoading(false);
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleConfirmApproval = async () => {
        if (!loan || !loan.tempId || !newLoanId) {
            toast({ variant: 'destructive', title: 'Approval Failed', description: 'Loan details or New Loan ID are missing.' });
            return;
        }

        approveLoan(loan.tempId, newLoanId)
            .then(() => {
                toast({ title: 'Loan Approved', description: `Loan ${newLoanId} has been activated.` });
                setIsApproveDialogOpen(false);
                router.push('/loans');
                router.refresh();
            })
            .catch((error: any) => {
                toast({ variant: 'destructive', title: 'Approval Failed', description: error.message || 'Could not approve the loan.' });
            });
    };

    const handleRejectLoan = async () => {
        if (!loan || !loan.tempId) return;
        rejectLoan(loan.tempId)
            .then(() => {
                toast({ title: 'Loan Rejected', description: `Loan ${loan.tempId} has been rejected.` });
                router.push('/loans');
                router.refresh();
            })
            .catch(error => {
                toast({ variant: 'destructive', title: 'Rejection Failed', description: error.message || 'Could not reject the loan.' });
            });
    };

    const handleDownload = async () => {
      if (!pdfContainerRef.current || !loan) return;
      setIsDownloading(true);

      const canvas = await html2canvas(pdfContainerRef.current, {
          scale: 2,
          useCORS: true,
      });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({
          orientation: 'p',
          unit: 'mm',
          format: 'a4',
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = imgWidth / imgHeight;
      const pdfHeight = (pdfWidth - 20) / ratio; // A4 page with 10mm margins

      pdf.addImage(imgData, 'PNG', 10, 10, pdfWidth - 20, pdfHeight);
      pdf.save(`Repayment_Schedule_${loan.id}.pdf`);

      setIsDownloading(false);
  };
    
    if (isLoading) {
        return (
             <div className="space-y-8">
                <Skeleton className="h-10 w-3/4" />
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    <Card className="lg:col-span-1 space-y-4 p-6">
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-5 w-2/3" />
                    </Card>
                    <Card className="lg:col-span-2 space-y-4 p-6">
                        <Skeleton className="h-6 w-1/2" />
                         <Skeleton className="h-32 w-full" />
                    </Card>
                </div>
             </div>
        );
    }

    if (loan === null) {
        notFound();
    }
    
    if (!loan) return null;

    
    const loanDetails = [
        { label: "Loan ID", value: loan.status === 'Pending' ? loan.tempId : loan.id, icon: Hash },
        { label: "Loan Status", value: <Badge variant={getBadgeVariant(loan.status)} className="capitalize">{loan.status}</Badge>, icon: FileText},
        { label: "Start Date", value: format(loan.startDate, 'PPP'), icon: Calendar },
        { label: "Loan Type", value: loan.loanType, icon: loan.loanType === 'Individual' ? User : Users },
    ];

    const financialDetails = [
        { label: "Loan Amount", value: formatCurrency(loan.loanAmount), icon: PiggyBank },
        { label: "Total Repayment", value: formatCurrency(loan.repaymentAmount), icon: CircleDollarSign },
        { label: "Repayment Term", value: `${loan.repaymentWeeks} weeks`, icon: Calendar },
        { label: "Disbursal Amount", value: formatCurrency(loan.disbursalAmount), icon: Landmark },
        { label: "Total Collected", value: formatCurrency(loan.totalCollected), icon: CircleDollarSign },
        { label: "Outstanding", value: formatCurrency(loan.outstanding), icon: CircleDollarSign, highlight: true },
        { label: "Overdue Amount", value: formatCurrency(loan.overdueAmount), icon: CircleDollarSign, highlight: loan.overdueAmount > 0, destructive: true },
    ];


    return (
        <div className="space-y-8">
            <div className='flex items-center justify-between no-print'>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Loan Details</h1>
                    <p className="text-muted-foreground">Comprehensive view of loan {loan.status === 'Pending' ? loan.tempId : loan.id}.</p>
                </div>
                 <div className="flex items-center gap-2">
                    {user?.role === 'admin' && loan.status === 'Pending' ? (
                        <>
                            <Button variant="outline" onClick={() => setIsApproveDialogOpen(true)}>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Approve Loan
                            </Button>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive">
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Reject Loan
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
                                        <AlertDialogAction onClick={handleRejectLoan}>Reject</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    ) : (
                         <Button onClick={handleDownload} disabled={isDownloading || loan.status === 'Pending'}>
                            <Download className="mr-2 h-4 w-4" />
                            {isDownloading ? 'Downloading...' : 'Download PDF'}
                        </Button>
                    )}
                 </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-1 space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Key Information</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <dl className="space-y-4">
                                {loanDetails.map(detail => (
                                    <div key={detail.label} className="flex items-start">
                                        <detail.icon className="h-5 w-5 text-muted-foreground mr-3 mt-1" />
                                        <div>
                                            <dt className="text-sm font-medium text-muted-foreground">{detail.label}</dt>
                                            <dd className="text-md font-semibold">{detail.value}</dd>
                                        </div>
                                    </div>
                                ))}
                            </dl>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>{loan.loanType === 'Group' ? 'Group Details' : 'Customer'}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loan.loanType === 'Group' ? (
                                <Link href={`/customers/${loan.groupName}`} className="block hover:bg-accent rounded-lg p-4 -m-4">
                                    <div className="space-y-2">
                                        <p className="font-semibold">{loan.groupName}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Group Size: {loan.groupSize}
                                        </p>
                                        {customer && (
                                            <p className="text-sm text-muted-foreground">
                                                Leader: {customer.name}
                                            </p>
                                        )}
                                    </div>
                                </Link>
                            ) : customer ? (
                                <Link href={`/customers/${customer.id}`} className="block hover:bg-accent rounded-lg p-4 -m-4">
                                    <div className="flex items-center">
                                        <User className="h-8 w-8 text-muted-foreground mr-4"/>
                                        <div>
                                            <p className="font-semibold">{customer.name}</p>
                                            <p className="text-sm text-muted-foreground">{customer.id}</p>
                                        </div>
                                    </div>
                                </Link>
                           ) : (
                                <p className="text-sm text-muted-foreground">Customer not found.</p>
                           )}
                        </CardContent>
                    </Card>
                </div>
                 <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader><CardTitle>Financial Summary</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4">
                            {financialDetails.map(item => (
                                <div key={item.label} className={`flex items-center justify-between p-3 rounded-lg ${item.highlight ? 'bg-accent/50' : ''}`}>
                                    <div className="flex items-center">
                                        <item.icon className="h-5 w-5 text-muted-foreground mr-3" />
                                        <span className="text-sm font-medium text-muted-foreground">{item.label}</span>
                                    </div>
                                    <span className={`font-semibold ${item.destructive ? 'text-destructive' : ''}`}>{item.value}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    {loan.loanType === 'Group' && groupMembersDetails.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Group Members</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Member Name</TableHead>
                                            <TableHead>Customer ID</TableHead>
                                            <TableHead>Role</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {groupMembersDetails.map(member => (
                                            <TableRow key={member.id}>
                                                <TableCell className="font-medium">{member.name}</TableCell>
                                                <TableCell>{member.id}</TableCell>
                                                <TableCell>
                                                    {member.id === loan.groupLeader ? (
                                                        <Badge variant="default">Leader</Badge>
                                                    ) : (
                                                        <Badge variant="secondary">Member</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Collection History</CardTitle>
                            <CardDescription>All payments received for this loan.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Collection Date</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loan.collections.length > 0 ? loan.collections.map((collection, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{format(collection.date, 'PPP p')}</TableCell>
                                            <TableCell className="text-right font-medium">{formatCurrency(collection.amount)}</TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow>
                                            <TableCell colSpan={2} className="text-center h-24">No collections recorded yet.</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                 </div>
            </div>
            
            <div style={{ position: 'fixed', left: '-2000px', top: 0, zIndex: -1 }}>
                {loan && customer && (
                     <div ref={pdfContainerRef}>
                        <RepaymentSchedulePDF loan={loan} customer={customer} settings={settings} />
                     </div>
                )}
            </div>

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
                            Temp ID: {loan.tempId}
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
