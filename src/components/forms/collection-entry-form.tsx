
"use client";

import React, { useState, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { addCollection } from "@/lib/data";
import type { LoanWithCustomer } from "@/app/(app)/collections/new/page";
import { format } from "date-fns";
import { Separator } from "../ui/separator";
import { CheckCircle, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command";
import { cn } from "@/lib/utils";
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

const formSchema = z.object({
  loanId: z.string().min(1, "Please select a loan."),
  amountCollected: z.coerce.number().min(1, "Amount must be greater than 0."),
});

export default function CollectionEntryForm({ loans }: { loans: LoanWithCustomer[] }) {
  const { toast } = useToast();
  const router = useRouter();
  const [selectedLoan, setSelectedLoan] = useState<LoanWithCustomer | null>(null);
  const [open, setOpen] = React.useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        loanId: "",
        amountCollected: 0,
    }
  });

  const handleLoanChange = (loanId: string) => {
    const loan = loans.find(l => l.id === loanId);
    setSelectedLoan(loan || null);
    form.setValue("loanId", loanId);
    if(loan){
      const installment = loan.repaymentAmount / loan.repaymentWeeks;
      const dueAmount = loan.overdueAmount > 0 ? loan.overdueAmount + installment : installment;
      form.setValue("amountCollected", parseFloat(dueAmount.toFixed(2)));
    } else {
      form.setValue("amountCollected", 0);
    }
    setOpen(false)
  };
  
  async function onSubmit(values: z.infer<typeof formSchema>) {
    addCollection(values.loanId, values.amountCollected)
      .then(() => {
        toast({
          title: "Success!",
          description: `Collection of ${formatCurrency(values.amountCollected)} recorded for loan ${values.loanId}.`,
        });
        router.push("/collections");
        router.refresh();
      })
      .catch((error: any) => {
        toast({
          variant: "destructive",
          title: "Error Recording Collection",
          description: error.message || "An unexpected error occurred.",
        });
      })
      .finally(() => {
        setIsConfirming(false);
      });
  }

  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

  const weeklyInstallment = selectedLoan ? selectedLoan.repaymentAmount / selectedLoan.repaymentWeeks : 0;
  const totalDue = selectedLoan ? (selectedLoan.overdueAmount > 0 ? selectedLoan.overdueAmount + weeklyInstallment : weeklyInstallment) : 0;

  const handleTriggerClick = () => {
    form.trigger().then(isValid => {
      if (isValid) {
        setIsConfirming(true);
      }
    });
  };

  return (
    <div className="space-y-6">
        <Form {...form}>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
            <FormField
              control={form.control}
              name="loanId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Search Loan</FormLabel>
                   <Popover open={open} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                    "w-full justify-between",
                                    !field.value && "text-muted-foreground"
                                )}
                                >
                                {field.value
                                    ? loans.find(
                                        (loan) => loan.id === field.value
                                    )?.id
                                    : "Select a loan"}
                                <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] max-h-[--radix-popover-content-available-height] p-0">
                            <Command>
                                <CommandInput placeholder="Search by Loan ID, Name, Mobile..." />
                                <CommandList>
                                <CommandEmpty>No loan found.</CommandEmpty>
                                <CommandGroup>
                                    {loans.map((loan) => (
                                    <CommandItem
                                        value={`${loan.id} ${loan.customerName} ${loan.customerMobile}`}
                                        key={loan.id}
                                        onSelect={() => handleLoanChange(loan.id)}
                                    >
                                        <CheckCircle
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            loan.id === field.value
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                        />
                                        <div>
                                            <p className="font-semibold">{loan.customerName} <span className="text-xs text-muted-foreground font-normal">({loan.id})</span></p>
                                            {loan.loanType !== 'Group' && loan.customerMobile && (
                                              <p className="text-xs text-muted-foreground">{loan.customerMobile}</p>
                                            )}
                                        </div>
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedLoan && (
                <Card className="bg-accent/20">
                    <CardHeader>
                        <CardTitle className="text-lg">Loan Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-3">
                        <div className="flex justify-between"><span>Next Due Date:</span> <strong>{format(selectedLoan.nextDueDate, 'PPP')}</strong></div>
                        <div className="flex justify-between"><span>Outstanding Balance:</span> <strong>{formatCurrency(selectedLoan.outstanding)}</strong></div>
                        
                        <Separator />
                        
                        <div className="flex justify-between"><span>Weekly Installment:</span> <span>{formatCurrency(weeklyInstallment)}</span></div>

                        {selectedLoan.overdueAmount > 0 && (
                            <div className="flex justify-between text-destructive">
                                <span>Overdue Amount:</span>
                                <strong>{formatCurrency(selectedLoan.overdueAmount)}</strong>
                            </div>
                        )}
                        
                        <Separator />

                        <div className="flex justify-between font-bold text-base">
                            <span>Total Amount Due:</span>
                            <span>{formatCurrency(totalDue)}</span>
                        </div>
                    </CardContent>
                </Card>
            )}

            <FormField
                control={form.control}
                name="amountCollected"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Amount Collected</FormLabel>
                        <FormControl><Input type="number" placeholder="Enter amount" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            
            <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
                <AlertDialogTrigger asChild>
                    <Button type="button" onClick={handleTriggerClick} className="w-full" disabled={!selectedLoan}>Record Collection</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm Collection</AlertDialogTitle>
                        <AlertDialogDescription>
                           Are you sure you want to record a collection of <span className="font-semibold">{formatCurrency(form.getValues('amountCollected'))}</span> for loan <span className="font-semibold">{form.getValues('loanId')}</span>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => form.handleSubmit(onSubmit)()}>Confirm</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </form>
        </Form>
    </div>
  );
}
