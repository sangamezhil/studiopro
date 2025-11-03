

"use client";

import React, { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { addLoan, type Customer, type Loan } from "@/lib/data";

const formSchema = z.object({
  customerId: z.string().optional(),
  loanType: z.enum(["Individual", "Group"], { required_error: "Loan type is required." }),
  groupName: z.string().optional(),
  groupLeader: z.string().optional(),
  groupSize: z.coerce.number().optional(),
  groupMembers: z.array(z.string().min(1, "Member cannot be empty.")).optional(),
  loanAmount: z.coerce.number().min(1000, "Loan amount must be at least 1000."),
  repaymentWeeks: z.coerce.number().min(1, "Repayment term must be at least 1 week."),
  docCharges: z.coerce.number().min(0),
  insuranceCharges: z.coerce.number().min(0),
}).refine(data => {
    if (data.loanType === 'Group') {
        return !!data.groupName && !!data.groupLeader && !!data.groupSize && data.groupSize > 1;
    }
    return true;
}, {
    message: "Group Name, Leader, and Size (must be > 1) are required for group loans.",
    path: ["groupName"],
}).refine(data => {
    if (data.loanType === 'Individual') {
        return !!data.customerId && data.customerId.length > 0;
    }
    return true;
}, {
    message: "Customer is required for individual loans.",
    path: ["customerId"],
}).refine(data => {
    if (data.loanType === 'Group' && data.groupSize && data.groupMembers) {
        // We check if the count of selected members (non-empty strings) matches the group size.
        const selectedMembersCount = data.groupMembers.filter(m => m && m.length > 0).length;
        return selectedMembersCount === data.groupSize;
    }
    return true;
}, {
    message: "Please select all members for the group.",
    path: ["groupMembers"],
});


type NewLoanFormProps = {
    customers: Customer[];
    allCustomers: Customer[];
    allLoans: Loan[];
    onLoanDetailsChange: (details: any) => void;
}

export default function NewLoanForm({ customers, allCustomers, allLoans, onLoanDetailsChange }: NewLoanFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const interestRatePerWeek = 750;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        customerId: "",
        loanType: "Individual",
        loanAmount: 0,
        repaymentWeeks: 4,
        docCharges: 500,
        insuranceCharges: 1000,
        groupName: "",
        groupLeader: "",
        groupSize: undefined,
        groupMembers: [],
    },
  });

  const watchedValues = useWatch({ control: form.control });
  const watchedLoanType = useWatch({ control: form.control, name: 'loanType' });
  const watchedGroupSize = useWatch({ control: form.control, name: 'groupSize' });
  const watchedGroupLeader = useWatch({ control: form.control, name: 'groupLeader' });
  const watchedGroupMembers = useWatch({ control: form.control, name: 'groupMembers' });

  useEffect(() => {
    const { loanAmount, docCharges, insuranceCharges, repaymentWeeks } = watchedValues;
    const principal = Number(loanAmount) || 0;
    const weeks = Number(repaymentWeeks) || 1;
    const interest = weeks * interestRatePerWeek;
    const docs = Number(docCharges) || 0;
    const insurance = Number(insuranceCharges) || 0;
    
    const repaymentAmount = principal;
    const totalDeductions = docs + insurance;
    const disbursalAmount = principal - totalDeductions;
    const weeklyInstallment = repaymentAmount > 0 && weeks > 0 ? (repaymentAmount + interest) / weeks : 0;
    
    onLoanDetailsChange({
      ...watchedValues,
      loanAmount: principal,
      repaymentAmount: repaymentAmount + interest,
      repaymentWeeks: weeks,
      interestRate: 0, // No longer a user-defined percentage
      interestAmount: interest,
      docCharges: docs,
      insuranceCharges: insurance,
      totalDeductions,
      disbursalAmount,
      weeklyInstallment
    });
  }, [watchedValues, onLoanDetailsChange]);

  useEffect(() => {
    // When group size changes, reset the members array to the correct size
    form.setValue('groupMembers', new Array(watchedGroupSize || 0).fill(''));
    // The leader should always be the first member, so reset that as well
    form.setValue('groupLeader', '');
  }, [watchedGroupSize, form]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (values.loanType === 'Individual') {
        const customerHasActiveLoan = allLoans.some(loan => loan.customerId === values.customerId && loan.status === 'Active');
        if (customerHasActiveLoan) {
            toast({
                variant: "destructive",
                title: "Validation Failed",
                description: "This customer already has an active loan.",
            });
            return;
        }
    }

    const { loanAmount, docCharges, insuranceCharges, repaymentWeeks } = values;
    const principal = Number(loanAmount);
    const interest = Number(repaymentWeeks) * interestRatePerWeek;
    const repaymentAmount = principal;
    const disbursalAmount = principal - (Number(docCharges) + Number(insuranceCharges));


    addLoan({
        ...values,
        interestRate: 0, // Store 0 as it's not a percentage now
        repaymentAmount: repaymentAmount + interest,
        disbursalAmount
    }).then(() => {
        toast({
          title: "Success!",
          description: `Loan application submitted for approval.`,
        });
        router.push("/loans");
        router.refresh();
    }).catch(e => {
         toast({
            variant: "destructive",
            title: "Error",
            description: e.message || "Failed to create loan. Please try again.",
        });
    })
  }
  
  const memberSlots = watchedLoanType === 'Group' && watchedGroupSize && watchedGroupSize > 1 ? Array.from({ length: watchedGroupSize - 1 }, (_, i) => i + 1) : [];
  
  // Customers eligible to be selected as members (don't have active loans)
  const availableMembers = customers.filter(c => !(watchedGroupMembers || []).includes(c.id));

  return (
    <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
                control={form.control}
                name="loanType"
                render={({ field }) => (
                    <FormItem className="space-y-3">
                    <FormLabel>Loan Type</FormLabel>
                    <FormControl>
                        <RadioGroup onValueChange={(value) => {
                            field.onChange(value);
                             // Reset fields when switching types
                            if (value === 'Group') {
                                form.resetField('customerId');
                            } else {
                                form.resetField('groupLeader');
                                form.resetField('groupName');
                                form.resetField('groupSize');
                                form.resetField('groupMembers');
                            }
                        }} defaultValue={field.value} className="flex items-center space-x-4">
                            <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl><RadioGroupItem value="Individual" /></FormControl>
                                <FormLabel className="font-normal">Individual</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl><RadioGroupItem value="Group" /></FormControl>
                                <FormLabel className="font-normal">Group</FormLabel>
                            </FormItem>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />

            {watchedLoanType === 'Individual' && (
                <FormField
                    control={form.control}
                    name="customerId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Select Customer (KYC Verified)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name} - {c.id}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            )}

            {watchedLoanType === 'Group' && (
                <div className="grid grid-cols-1 gap-6 p-4 border rounded-lg bg-accent/20">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FormField control={form.control} name="groupName" render={({ field }) => (
                            <FormItem><FormLabel>Group Name</FormLabel><FormControl><Input placeholder="e.g. Sunrise SHG" {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem>
                        )}/>
                       <FormField control={form.control} name="groupSize" render={({ field }) => (
                            <FormItem><FormLabel>Group Size</FormLabel><FormControl><Input type="number" placeholder="e.g. 5" {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField
                            control={form.control}
                            name="groupLeader"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Group Leader</FormLabel>
                                    <Select 
                                        onValueChange={(value) => {
                                            field.onChange(value);
                                            // Also set this leader as the first member in the groupMembers array
                                            const currentMembers = form.getValues('groupMembers') || [];
                                            currentMembers[0] = value;
                                            form.setValue('groupMembers', currentMembers);
                                        }} 
                                        value={field.value || ''}
                                    >
                                        <FormControl>
                                            <SelectTrigger><SelectValue placeholder="Select a group leader" /></SelectTrigger>
                                        </FormControl>
                                        <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name} - {c.id}</SelectItem>)}</SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                     </div>
                      {memberSlots.length > 0 && watchedGroupLeader && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            {memberSlots.map(index => {
                                const currentMemberId = (form.getValues('groupMembers') || [])[index];
                                return (
                                    <FormField
                                        key={index}
                                        control={form.control}
                                        name={`groupMembers.${index}` as const}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Member {index + 1}</FormLabel>
                                                <Select
                                                    onValueChange={field.onChange}
                                                    value={field.value || ''}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={`Select member ${index + 1}`} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {/* If a member is already selected, ensure they are in the list so their name is displayed */}
                                                        {currentMemberId && !availableMembers.find(m => m.id === currentMemberId) && (
                                                            <SelectItem value={currentMemberId}>
                                                                {allCustomers.find(c => c.id === currentMemberId)?.name} - {currentMemberId}
                                                            </SelectItem>
                                                        )}
                                                        {/* Show all other available members */}
                                                        {availableMembers.map(c => (
                                                            <SelectItem key={c.id} value={c.id} disabled={c.id === watchedGroupLeader}>
                                                                {c.name} - {c.id}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="loanAmount" render={({ field }) => (
                    <FormItem><FormLabel>Loan Amount</FormLabel><FormControl><Input type="number" placeholder="e.g. 50000" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="repaymentWeeks" render={({ field }) => (
                    <FormItem><FormLabel>Repayment Term (weeks)</FormLabel><FormControl><Input type="number" placeholder="e.g. 10" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="docCharges" render={({ field }) => (
                    <FormItem><FormLabel>Doc Charges</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="insuranceCharges" render={({ field }) => (
                    <FormItem><FormLabel>Insurance</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>
            <Button type="submit" className="w-full">Create Loan Application</Button>
        </form>
    </Form>
  );
}

    

    