

"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { getInvestments, getExpenses, deleteInvestment, deleteExpense, resetAllData, type Investment, type Expense, getLoans, getCustomers, type Loan, type Customer } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PlusCircle, RotateCcw, Trash2, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import InvestmentForm from '@/components/forms/investment-form';
import ExpenseForm from '@/components/forms/expense-form';
import { useRouter } from 'next/navigation';
import { useSettings } from '@/context/settings-context';
import { useAuth } from '@/context/auth-context';
import { Skeleton } from '@/components/ui/skeleton';
import { DateRange } from 'react-day-picker';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import ConsolidatedReportPDF from '@/components/pdf/consolidated-report-pdf';

const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

export default function InvestmentsExpensesPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { user } = useAuth();
    const { settings } = useSettings();
    const [investments, setInvestments] = useState<Investment[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [isInvestmentDialogOpen, setIsInvestmentDialogOpen] = useState(false);
    const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
    const [reportDateRange, setReportDateRange] = useState<DateRange | undefined>({
      from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      to: new Date(),
    });
    const [isDownloading, setIsDownloading] = useState(false);
    const [reportData, setReportData] = useState<any>(null);
    const pdfRef = React.useRef<HTMLDivElement>(null);


    const fetchData = useCallback(() => {
        setIsLoading(true);
        Promise.all([
            getInvestments(),
            getExpenses()
        ]).then(([investmentsData, expensesData]) => {
            setInvestments(investmentsData);
            setExpenses(expensesData);
            setIsLoading(false);
        }).catch(() => setIsLoading(false));
    }, []);

    useEffect(() => {
        if (user?.role === 'agent') {
            router.replace('/customers');
            return;
        }
        if (user?.role === 'admin') {
            fetchData();
        }
    }, [user, router, fetchData]);


    const handleReset = () => {
        resetAllData()
            .then(() => {
                 localStorage.removeItem('fintrack.dataUploaded');
                 toast({ title: "Data Reset", description: "All application data has been reset." });
                 router.push('/dashboard');
                 setTimeout(() => router.refresh(), 100);
            })
            .catch((error: any) => {
                 toast({
                    variant: "destructive",
                    title: "Reset Failed",
                    description: error.message || "Could not reset application data.",
                });
            })
    };
    
    const prepareReportData = async () => {
      if (!reportDateRange?.from || !reportDateRange?.to) {
        toast({ variant: 'destructive', title: 'Please select a date range.' });
        return;
      }
      setIsDownloading(true);

      const [customers, loans, investments, expenses] = await Promise.all([
          getCustomers(),
          getLoans(),
          getInvestments(),
          getExpenses(),
      ]);

      const collections = loans.flatMap(l => l.collections.map(c => ({...c, loanId: l.id})));

      setReportData({
        customers,
        loans,
        collections,
        investments,
        expenses,
        dateRange: reportDateRange,
      });

      // Allow state to update and component to render before generating PDF
      setTimeout(handleDownloadReport, 100); 
    };

    const handleDownloadReport = async () => {
        if (!pdfRef.current) {
            setIsDownloading(false);
            toast({ variant: 'destructive', title: 'PDF generation failed.'});
            return;
        }

        const canvas = await html2canvas(pdfRef.current, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = imgWidth / imgHeight;
        
        let canvasOnPdfHeight = pdfWidth / ratio;
        let totalPages = Math.ceil(canvasOnPdfHeight / pdfHeight);

        for (let i = 0; i < totalPages; i++) {
            if (i > 0) pdf.addPage();
            const y = -pdfHeight * i;
            pdf.addImage(imgData, 'PNG', 0, y, pdfWidth, canvasOnPdfHeight);
        }

        const from = reportDateRange?.from ? format(reportDateRange.from, 'dd-MM-yy') : '';
        const to = reportDateRange?.to ? format(reportDateRange.to, 'dd-MM-yy') : '';
        pdf.save(`Consolidated_Report_${from}_to_${to}.pdf`);
        
        setIsDownloading(false);
        setIsReportDialogOpen(false);
        setReportData(null);
    };

    const onFormSuccess = () => {
        fetchData();
        setIsInvestmentDialogOpen(false);
        setIsExpenseDialogOpen(false);
    }
    
    const handleDeleteInvestment = async (id: string) => {
        deleteInvestment(id)
            .then(() => {
                toast({ title: "Success", description: "Investment record has been deleted." });
                fetchData();
            })
            .catch((error: any) => {
                toast({ variant: 'destructive', title: "Error", description: error.message });
            });
    };

    const handleDeleteExpense = async (id: string) => {
        deleteExpense(id)
            .then(() => {
                toast({ title: "Success", description: "Expense record has been deleted." });
                fetchData();
            })
            .catch((error: any) => {
                toast({ variant: 'destructive', title: "Error", description: error.message });
            });
    };

    if (isLoading || user?.role === 'agent') {
        return (
             <div className="space-y-8">
                 <div>
                    <h1 className="text-3xl font-bold tracking-tight">Finance Management</h1>
                    <p className="text-muted-foreground">Track your investments, expenses, and manage application data.</p>
                </div>
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                     <Card>
                         <CardHeader><CardTitle>Investments</CardTitle></CardHeader>
                         <CardContent><Skeleton className="h-24 w-full"/></CardContent>
                     </Card>
                     <Card>
                         <CardHeader><CardTitle>Expenses</CardTitle></CardHeader>
                         <CardContent><Skeleton className="h-24 w-full"/></CardContent>
                     </Card>
                 </div>
            </div>
        )
    }
    
    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between no-print">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Finance Management</h1>
                    <p className="text-muted-foreground">Track your investments, expenses, and manage application data.</p>
                </div>
                 <div className="flex items-center gap-2">
                    <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="secondary" className="gap-2">
                          <Download className="h-4 w-4" /> Download Report
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Download Consolidated Report</DialogTitle>
                          <DialogDescription>Select a date range for the report.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                  "w-full justify-start text-left font-normal",
                                  !reportDateRange && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {reportDateRange?.from ? (
                                  reportDateRange.to ? (
                                    <>
                                      {format(reportDateRange.from, "LLL dd, y")} -{" "}
                                      {format(reportDateRange.to, "LLL dd, y")}
                                    </>
                                  ) : (
                                    format(reportDateRange.from, "LLL dd, y")
                                  )
                                ) : (
                                  <span>Pick a date</span>
                                )}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={reportDateRange?.from}
                                selected={reportDateRange}
                                onSelect={setReportDateRange}
                                numberOfMonths={2}
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                        <DialogFooter>
                          <Button onClick={prepareReportData} disabled={isDownloading}>
                            {isDownloading ? 'Generating...' : 'Download PDF'}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" className="gap-2">
                                <RotateCcw className="h-4 w-4" /> Reset Data
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will permanently delete all customers, loans, collections, investments, and expenses from the database.
                                    This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleReset}>Yes, Reset Data</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                 </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Investments</CardTitle>
                            <CardDescription>Capital invested in the business.</CardDescription>
                        </div>
                        <Dialog open={isInvestmentDialogOpen} onOpenChange={setIsInvestmentDialogOpen}>
                            <DialogTrigger asChild><Button size="sm" className="gap-2 no-print"><PlusCircle size={16} />Add</Button></DialogTrigger>
                            <DialogContent>
                                <DialogHeader><DialogTitle>Add Investment</DialogTitle></DialogHeader>
                                <InvestmentForm onSuccess={onFormSuccess} />
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right no-print">Actions</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {investments.length > 0 ? investments.map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell>{format(item.date, 'dd MMM yyyy')}</TableCell>
                                        <TableCell>{item.description}</TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.amount)}</TableCell>
                                        <TableCell className="text-right no-print">
                                             <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="icon" className="h-8 w-8">
                                                        <Trash2 size={14}/>
                                                        <span className="sr-only">Delete</span>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete the investment record for "{item.description}".
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteInvestment(item.id)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={4} className="text-center h-24">No investments found.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Expenses</CardTitle>
                            <CardDescription>Business operating costs.</CardDescription>
                        </div>
                        <Dialog open={isExpenseDialogOpen} onOpenChange={setIsExpenseDialogOpen}>
                            <DialogTrigger asChild><Button size="sm" className="gap-2 no-print"><PlusCircle size={16} />Add</Button></DialogTrigger>
                            <DialogContent>
                                <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
                                <ExpenseForm onSuccess={onFormSuccess}/>
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent>
                        <Table>
                             <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right no-print">Actions</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {expenses.length > 0 ? expenses.map(item => (
                                     <TableRow key={item.id}>
                                         <TableCell>{format(item.date, 'dd MMM yyyy')}</TableCell>
                                         <TableCell>{item.description}</TableCell>
                                         <TableCell className="text-right font-medium">{formatCurrency(item.amount)}</TableCell>
                                         <TableCell className="text-right no-print">
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="icon" className="h-8 w-8">
                                                        <Trash2 size={14}/>
                                                        <span className="sr-only">Delete</span>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete the expense record for "{item.description}".
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteExpense(item.id)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                     </TableRow>
                                )) : <TableRow><TableCell colSpan={4} className="text-center h-24">No expenses found.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
            
             {/* Hidden component for PDF generation */}
            {reportData && (
                <div style={{ position: 'fixed', left: '-3000px', top: 0, zIndex: -1 }}>
                    <div ref={pdfRef}>
                        <ConsolidatedReportPDF data={reportData} settings={settings} />
                    </div>
                </div>
            )}
        </div>
    );
}

    
